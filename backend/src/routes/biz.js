// Biznes paneli: /biz/*
const router = require('express').Router();
const db = require('../db');
const A = require('../auth');
const U = require('../utils');
const { bizObject, findBusiness, listTours } = require('../services/catalog');
const { storeImage, savePrivate, removePrivate } = require('../services/images');
const rewards = require('../services/rewards');
const tours = require('../services/tours');
const bookings = require('../services/bookings');
const trips = require('../services/trips');
const { notify } = require('../services/notify');

const TYPES = ['hotel', 'guesthouse', 'restaurant', 'tour', 'operator', 'host', 'student', 'transport'];
const limit = A.limiter(20, 15);
// Kep tələbə və sürücü profilinin öz sahələri
function profileFields(type, p) {
  const out = {};
  if (type === 'student') {
    ['university', 'faculty', 'course'].forEach(k => { if (p[k] !== undefined) out[k] = U.str(p[k], { max: 120 }); });
    if (p.languages !== undefined) out.languages = ['AZ', 'ENG', 'RU'].filter(l => U.list(p.languages, 5).includes(l));
  }
  if (type === 'transport') {
    if (p.vehicle !== undefined) out.vehicle = U.str(p.vehicle, { max: 100 });
    if (p.whatsapp !== undefined) out.whatsapp = p.whatsapp ? U.phone(p.whatsapp) : '';
    if (p.route !== undefined) out.route = U.tri(p.route, 300);
    if (p.seats !== undefined) { const n = U.optNum(p.seats, { min: 1, max: 60, name: 'Yer sayı' }); out.seats = n && Math.floor(n); }
  }
  return out;
}
const self = async id => bizObject(await findBusiness(id));

router.post('/register', limit, async (req, res) => {
  const b = req.body || {};
  const type = U.oneOf(b.type, TYPES, 'type');
  const data = {
    name: U.safeName(b.name, { max: 120, required: true, name: 'Biznesin adı' }),
    city: U.oneOf(b.city, ['susa', 'xankendi'], 'city'),
    phone: U.phone(b.phone),
    contactName: U.safeName(b.contactName, { max: 100 }),
    desc: { AZ: '', ENG: '', RU: '' }, services: [], gallery: [], cover: '', address: '', instagram: '', website: '', lat: null, lng: null, ...profileFields(type, b)
  };
  const mail = U.email(b.email), hash = await A.hashPassword(U.password(b.password));
  const id = U.uid('biz-');
  if (type === 'student') {
    if (!data.university) U.invalid('Universitetin adını yazın');
    data.ticketFile = savePrivate(b.ticket);
  }
  try { await db.run(db.from('businesses').insert({ id, email: mail, pass_hash: hash, type, status: 'pending', created: Date.now(), data })); }
  catch (e) {
    removePrivate(data.ticketFile);
    if (db.isDuplicate(e)) U.fail(409, 'EMAIL_EXISTS', 'Bu e-poçtla biznes artıq var');
    // Köhnə bazada yeni növlər (host, student, transport) hələ icazəli deyil
    if (e.dbCode === '23514') U.fail(503, 'MIGRATION_REQUIRED', 'Bu biznes növü üçün supabase_migration_frontend_v2.sql işlədilməlidir');
    throw e;
  }
  await notify('admin', 'business.new', { name: data.name, type });
  res.status(201).json({ token: await A.createSession('biz', id), business: await self(id) });
});

router.post('/login', limit, async (req, res) => {
  const b = req.body || {};
  const r = await db.one(db.from('businesses').select('*').eq('email', U.str(b.email, { max: 200 }).toLowerCase()));
  if (!r) U.fail(404, 'NOT_FOUND', 'Biznes tapılmadı');
  if (r.status === 'blocked') U.fail(403, 'BLOCKED', 'Hesab bloklanıb');
  if (!(await A.checkPassword(b.password, r.pass_hash))) U.fail(401, 'WRONG_PASSWORD', 'Parol yanlışdır');
  res.json({ token: await A.createSession('biz', r.id), business: bizObject(r) });
});

router.use(A.requireBiz);

router.post('/logout', async (req, res) => { await A.destroySession(req); res.json({}); });
router.get('/me', (req, res) => res.json(bizObject(req.biz)));

router.patch('/me', async (req, res) => {
  const p = req.body || {}, data = { ...req.biz.data };
  if (p.name !== undefined) data.name = U.safeName(p.name, { max: 120, required: true, name: 'Ad' });
  if (p.city !== undefined) data.city = U.oneOf(p.city, ['susa', 'xankendi'], 'city');
  if (p.phone !== undefined) data.phone = U.str(p.phone, { max: 30 });
  if (p.contactName !== undefined) data.contactName = U.safeName(p.contactName, { max: 100 });
  if (p.address !== undefined) data.address = U.str(p.address, { max: 300 });
  if (p.instagram !== undefined) data.instagram = U.str(p.instagram, { max: 60 }).replace(/[^\w.]/g, '');
  Object.assign(data, profileFields(req.biz.type, p));
  if (p.hours !== undefined) data.hours = U.hoursRange(p.hours);
  if (p.acceptsCoupons !== undefined) data.acceptsCoupons = p.acceptsCoupons === true;
  if (p.website !== undefined) data.website = U.httpUrl(p.website);
  if (p.desc !== undefined) data.desc = U.tri(p.desc);
  if (p.cover !== undefined) data.cover = storeImage(p.cover);
  if (p.gallery !== undefined) data.gallery = U.list(p.gallery, 20).map(storeImage).filter(Boolean);
  if (p.lat !== undefined) data.lat = U.optNum(p.lat, { min: -90, max: 90, name: 'lat' });
  if (p.lng !== undefined) data.lng = U.optNum(p.lng, { min: -180, max: 180, name: 'lng' });
  if (p.services !== undefined) {
    data.services = U.list(p.services, 50).map(s => ({
      id: String((s && s.id) || '').replace(/[^\w-]/g, '').slice(0, 40) || U.uid('s'),
      name: U.tri(s.name, 200), price: U.num(s.price || 0, { min: 0, max: 100000, name: 'Qiymət' }), unit: U.tri(s.unit, 40), desc: U.tri(s.desc, 300)
    }));
  }
  await db.run(db.from('businesses').update({ data }).eq('id', req.biz.id));
  res.json(await self(req.biz.id));
});

router.get('/bookings', async (req, res) => res.json(await bookings.list({ biz_id: req.biz.id })));
router.post('/bookings/:id/:action', async (req, res) => {
  U.oneOf(req.params.action, ['confirm', 'reject', 'complete'], 'action');
  const row = await bookings.getRow(req.params.id);
  if (row.biz_id !== req.biz.id) U.fail(403, 'FORBIDDEN', 'Bu rezerv sizin deyil');
  res.json(await bookings.act(row, req.params.action, req.body || {}));
});

router.get('/tours', async (req, res) => res.json(await listTours(req.biz.id)));
// Təcrübə ustası yalnız mini-təcrübə, tur şirkəti yalnız tur yarada bilər
function tourBody(req) {
  const kind = { host: 'experience', tour: 'tour', operator: 'tour' }[req.biz.type] || U.fail(403, 'FORBIDDEN', 'Bu biznes növü tur yarada bilməz');
  return { ...req.body, kind };
}
router.post('/tours', async (req, res) => res.status(201).json(await tours.create(req.biz.id, tourBody(req))));
router.put('/tours/:id', async (req, res) => res.json(await tours.update(req.params.id, req.biz.id, tourBody(req))));
router.delete('/tours/:id', async (req, res) => res.json(await tours.remove(req.params.id, req.biz.id)));

// ---- QR check-in və kuponlar ----
router.post('/qr', async (req, res) => res.json(await rewards.qr(req.biz, !!(req.body || {}).regenerate)));
router.post('/coupons/:action', A.limiter(60, 15), async (req, res) => {
  const use = U.oneOf(req.params.action, ['check', 'use'], 'action') === 'use';
  res.json(await rewards.coupon(req.biz, (req.body || {}).code, use));
});

router.get('/trip-requests', async (req, res) => res.json(await trips.forBiz(req.biz.id)));
router.post('/trip-requests/:id/offer', async (req, res) => res.json(await trips.sendOffer(req.biz, req.params.id, req.body || {})));

module.exports = router;
