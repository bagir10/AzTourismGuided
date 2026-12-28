const router = require('express').Router();
const db = require('../db');
const A = require('../auth');
const U = require('../utils');
const { bizObject, listTours, placesByCategory, findBusiness } = require('../services/catalog');
const bookings = require('../services/bookings');
const tours = require('../services/tours');
const trips = require('../services/trips');
const buddies = require('../services/buddies');
const today = require('../services/today');
const { storeImage, readPrivate, removePrivate } = require('../services/images');
const content = require('../services/content');
const groups = require('../services/groups');
const plans = require('../services/plans');
const rewards = require('../services/rewards');
const { notify } = require('../services/notify');
const { removeOAuth } = require('../services/oauth');

router.use(A.requireAdmin);
const newest = (table, column = 'created', cols = '*') => db.all(() => db.from(table).select(cols).order(column, { ascending: false }));
const docs = async (table, column) => (await newest(table, column, 'data')).map(r => r.data);

// ---- Rezervlər ----
router.get('/bookings', async (req, res) => res.json(await bookings.list(req.query.status ? { status: String(req.query.status) } : {})));
router.post('/bookings/:id/:action', async (req, res) => {
  U.oneOf(req.params.action, ['confirm', 'reject', 'complete', 'refund'], 'action');
  res.json(await bookings.act(await bookings.getRow(req.params.id), req.params.action, req.body || {}));
});

// ---- Bizneslər ----
router.get('/businesses', async (req, res) => res.json((await newest('businesses')).map(r => bizObject(r))));
// Tələbə bileti: { image: dataURL }
router.get('/businesses/:id/ticket', async (req, res) => {
  const b = (await findBusiness(req.params.id)) || U.notFound();
  res.json({ image: (b.data.ticketFile && readPrivate(b.data.ticketFile)) || U.notFound() });
});
router.post('/businesses/:id/:action', async (req, res) => {
  const { id, action } = req.params;
  U.oneOf(action, ['approve', 'reject', 'block', 'unblock', 'delete'], 'action');
  const b = (await findBusiness(id)) || U.notFound();
  if (action === 'delete') {
    // Turlar və sessiyalar foreign key ilə birlikdə silinir
    await db.run(db.from('businesses').delete().eq('id', id));
    removePrivate(b.data.ticketFile);
  } else {
    const status = { approve: 'approved', reject: 'rejected', block: 'blocked', unblock: 'approved' }[action];
    await db.run(db.from('businesses').update({ status }).eq('id', id));
    if (status === 'blocked') await A.destroyAll('biz', id);
    await notify(b.email, 'business.' + status, {});
  }
  res.json({});
});

// ---- Turlar ----
router.get('/tours', async (req, res) => res.json(await listTours()));
router.post('/tours', async (req, res) => res.status(201).json(await tours.create('azturizm', req.body || {})));
router.put('/tours/:id', async (req, res) => res.json(await tours.update(req.params.id, null, req.body || {})));
router.delete('/tours/:id', async (req, res) => res.json(await tours.remove(req.params.id, null)));

// ---- Fərdi sorğular ----
router.get('/trip-requests', async (req, res) => res.json(await trips.all()));

// ---- Yol yoldaşı elanları (moderasiya) ----
router.get('/buddies', async (req, res) => res.json(await buddies.adminList()));
router.delete('/buddies/:id', async (req, res) => { await buddies.adminRemove(req.params.id); res.json({}); });

// ---- Məzmun: /admin/news, /admin/blog, /admin/popups, /admin/stories ----
content.kinds.forEach(kind => {
  router.get('/' + kind, async (req, res) => res.json(await content.list(kind)));
  router.post('/' + kind, async (req, res) => res.status(201).json(await content.create(kind, req.body || {})));
  router.put(`/${kind}/:id`, async (req, res) => res.json(await content.update(kind, req.params.id, req.body || {})));
  router.delete(`/${kind}/:id`, async (req, res) => { await content.remove(kind, req.params.id); res.json({}); });
});

// ---- Birgə səyahətlər ----
router.get('/group-trips', async (req, res) => res.json(await groups.adminList()));
router.delete('/group-trips/:id', async (req, res) => { await groups.remove(req.params.id); res.json({}); });

// ---- Coin sistemi ----
router.get('/checkins', async (req, res) => res.json(await rewards.adminCheckins()));
router.post('/checkins/:id/revoke', async (req, res) => res.json(await rewards.revoke(req.params.id)));
router.get('/coupons', async (req, res) => res.json(await rewards.adminCoupons()));

// ---- "Bu gün": tədbirlər (/events) və yol xəbərləri (/road-alerts) ----
today.kinds.forEach(kind => {
  router.get('/' + kind, async (req, res) => res.json(await today.adminList(kind)));
  router.post('/' + kind, async (req, res) => res.status(201).json(await today.create(kind, req.body || {})));
  router.delete(`/${kind}/expired`, async (req, res) => res.json(await today.removeExpired(kind)));
  router.put(`/${kind}/:id`, async (req, res) => res.json(await today.update(kind, req.params.id, req.body || {})));
  router.delete(`/${kind}/:id`, async (req, res) => { await today.remove(kind, req.params.id); res.json({}); });
});

// ---- Dəstək ----
router.get('/support', async (req, res) => res.json(await docs('chats', 'started')));
router.get('/support/tickets', async (req, res) => res.json(await docs('tickets')));
router.post('/support/tickets/:id/reply', async (req, res) => {
  const b = req.body || {};
  const text = U.str(b.text, { max: 3000 });
  if (!text && !b.close) U.invalid('Cavab mətni yazın');
  const t = (await db.mutate('tickets', req.params.id, doc => {
    if (text) doc.replies.push({ text, at: Date.now() });
    doc.status = b.close ? 'closed' : 'answered';
  })) || U.notFound();
  if (text) await notify(t.contact, 'ticket.reply', { code: t.code, text }, t.lang);
  res.json(t);
});
router.delete('/support', async (req, res) => { await db.run(db.from('chats').delete().neq('id', '')); res.json({}); });

// ---- Rəylər ----
router.get('/reviews', async (req, res) => {
  const [reviews, users] = await Promise.all([newest('reviews'), newest('users', 'created', 'id,email')]);
  const mail = new Map(users.map(u => [u.id, u.email]));
  res.json(reviews.map(r => ({ id: r.id, cat: r.cat_key, pid: r.place_id, name: r.name, email: mail.get(r.user_id) || '', rating: r.rating, text: r.text, date: r.created, featured: !!r.featured })));
});
// Ana səhifədə göstər / göstərmə
router.post('/reviews/:id/feature', async (req, res) => {
  const r = (await db.one(db.from('reviews').select('*').eq('id', req.params.id))) || U.notFound();
  await db.run(db.from('reviews').update({ featured: !r.featured }).eq('id', r.id));
  res.json({ id: r.id, featured: !r.featured });
});

// ---- Zonalar (yalnız rəsmi mənbə ilə) ----
function zone(z, id) {
  return {
    id, level: U.oneOf(z.level, ['danger', 'restricted', 'caution'], 'level'),
    cat: U.oneOf(z.cat, ['mine', 'reserve', 'build', 'route', 'drone', 'military'], 'cat'),
    city: U.oneOf(z.city, ['susa', 'xankendi', 'both'], 'city'),
    title: U.tri(z.title, 300), cat_t: U.tri(z.cat_t, 100), desc: U.tri(z.desc),
    area: U.str(z.area, { max: 200 }), source: U.str(z.source, { max: 300, required: true, name: 'Rəsmi mənbə' }),
    lat: U.optNum(z.lat, { min: -90, max: 90, name: 'lat' }), lng: U.optNum(z.lng, { min: -180, max: 180, name: 'lng' })
  };
}
router.post('/zones', async (req, res) => {
  const b = req.body || {};
  const id = /^[\w-]{1,40}$/.test(b.id || '') ? b.id : U.uid('z');
  const z = zone(b, id);
  try { await db.run(db.from('zones').insert({ id, data: z })); }
  catch (e) { if (db.isDuplicate(e)) U.fail(409, 'ID_EXISTS', 'Bu kodla zona var'); throw e; }
  res.status(201).json(z);
});
router.put('/zones/:id', async (req, res) => {
  const row = (await db.one(db.from('zones').select('data').eq('id', req.params.id))) || U.notFound();
  const z = zone({ ...row.data, ...req.body }, req.params.id);
  await db.run(db.from('zones').update({ data: z }).eq('id', z.id));
  res.json(z);
});
router.delete('/zones/:id', async (req, res) => { await db.run(db.from('zones').delete().eq('id', req.params.id)); res.json({}); });

// ---- Məkanlar ----
// İş saatı: hər gün eynidirsə mətn ("09:00-18:00"), yoxsa 7 sətir (B.e. → Bazar), "" = bağlı. Boşdursa null (qeyd olunmayıb)
function hours(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === 'string') return U.hoursRange(v) || null;
  if (!Array.isArray(v) || v.length !== 7) U.invalid('İş saatı: 7 gün olmalıdır');
  const week = v.map(x => U.str(x, { max: 11 }));
  week.filter(Boolean).forEach(x => {
    const m = /^((?:[01]\d|2[0-3]):[0-5]\d)-((?:[01]\d|2[0-3]):[0-5]\d|24:00)$/.exec(x);
    if (!m || m[1] === m[2]) U.invalid('İş saatı düzgün deyil (məs. 09:00-18:00)');
  });
  return week.some(Boolean) ? week : null;
}
function placeData(p) {
  const name = U.tri(p.name, 200);
  if (!name.AZ) U.invalid('AZ adı mütləqdir');
  return {
    img: storeImage(p.img), gallery: U.list(p.gallery, 20).map(storeImage).filter(Boolean),
    name: { AZ: U.safeName(name.AZ), ENG: U.safeName(name.ENG), RU: U.safeName(name.RU) }, short: U.tri(p.short, 500), desc: U.tri(p.desc),
    phones: U.list(p.phones, 5).map(x => U.str(x, { max: 30 })).filter(Boolean),
    instagram: U.str(p.instagram, { max: 60 }).replace(/[^\w.]/g, ''), tiktok: U.str(p.tiktok, { max: 60 }).replace(/[^\w.@]/g, ''),
    lat: U.optNum(p.lat, { min: -90, max: 90, name: 'lat' }), lng: U.optNum(p.lng, { min: -180, max: 180, name: 'lng' }),
    hours: hours(p.hours)
  };
}
const CAT = /^(restaurants|hotels|guesthouses|parks|beauty|landmarks|shops)_(susa|xankendi)$/;
async function placeRow(req) {
  let q = db.from('places').select('*').eq('id', req.params.id).order('seq');
  if (req.query.cat) q = q.eq('cat_key', String(req.query.cat));
  return (await db.one(q)) || U.notFound();
}

router.get('/places', async (req, res) => res.json(await placesByCategory({ includeHidden: true })));
router.post('/places', async (req, res) => {
  const b = req.body || {};
  if (!CAT.test(b.catKey || '')) U.invalid('catKey düzgün deyil (məs. hotels_susa)');
  const id = /^[\w-]{1,120}$/.test(b.id || '') ? b.id : U.uid('p');
  const data = placeData(b);
  try { await db.run(db.from('places').insert({ cat_key: b.catKey, id, hidden: !!b.hidden, data })); }
  catch (e) { if (db.isDuplicate(e)) U.fail(409, 'ID_EXISTS', 'Bu id ilə məkan var'); throw e; }
  res.status(201).json({ ...data, id, catKey: b.catKey, hidden: !!b.hidden });
});
router.put('/places/:id', async (req, res) => {
  const r = await placeRow(req), b = req.body || {};
  const data = placeData({ ...r.data, ...b });
  const hidden = b.hidden === undefined ? r.hidden : !!b.hidden;
  await db.run(db.from('places').update({ data, hidden }).eq('cat_key', r.cat_key).eq('id', r.id));
  res.json({ ...data, id: r.id, catKey: r.cat_key, hidden });
});
router.delete('/places/:id', async (req, res) => {
  const r = await placeRow(req);
  await db.run(db.from('places').delete().eq('cat_key', r.cat_key).eq('id', r.id));
  res.json({});
});

// ---- İstifadəçilər, SOS, abunəçilər ----
router.get('/users', async (req, res) => {
  const [users, active] = await Promise.all([newest('users', 'created', 'id,name,email,phone,role,blocked,created,last_login'), plans.allActive()]);
  res.json(users.map(({ id, last_login, ...u }) => ({ ...u, lastLogin: last_login, plan: 'free', ...active.get(id) })));
});
// :id istifadəçi id-si və ya e-poçtu ola bilər
async function userByKey(key) {
  const find = (column, value) => db.one(db.from('users').select('*').eq(column, value));
  return (await find('id', key)) || (await find('email', key.toLowerCase())) || U.notFound();
}
router.post('/users/:id/block', async (req, res) => {
  const u = await userByKey(req.params.id);
  if (u.role === 'admin') U.fail(403, 'FORBIDDEN', 'Admin bloklana bilməz');
  const blocked = req.body && req.body.blocked !== undefined ? !!req.body.blocked : !u.blocked;
  await db.run(db.from('users').update({ blocked }).eq('id', u.id));
  if (blocked) await A.destroyAll('user', u.id);
  res.json({ email: u.email, blocked });
});
router.delete('/users/:id', async (req, res) => {
  const u = await userByKey(req.params.id);
  if (u.role === 'admin') U.fail(403, 'FORBIDDEN', 'Admin silinə bilməz');
  await removeOAuth(u.id);
  await db.run(db.from('users').delete().eq('id', u.id));
  res.json({});
});
router.get('/sos', async (req, res) => res.json((await newest('sos_reports')).map(r => ({ ...r.data, status: r.status }))));
router.post('/sos/:id/close', async (req, res) => {
  const done = await db.run(db.from('sos_reports').update({ status: 'closed' }).eq('id', req.params.id).select('id'));
  if (!done.length) U.notFound();
  res.json({});
});
router.get('/subscriptions', async (req, res) => res.json(await newest('subscriptions', 'created', 'email,lang,created')));

module.exports = router;
