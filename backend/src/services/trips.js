// Fərdi səyahət sorğusu → 3 tur şirkəti → təklif → seçim → avtomatik rezerv
const db = require('../db');
const U = require('../utils');
const { notify } = require('./notify');
const bookings = require('./bookings');
const { findBusiness } = require('./catalog');
const plans = require('./plans');

async function list(userId) {
  const rows = await db.all(() => {
    const q = db.from('trip_requests').select('data').order('created', { ascending: false }).order('seq', { ascending: false });
    return userId ? q.eq('user_id', userId) : q;
  });
  return rows.map(r => r.data);
}
const all = () => list();
const mine = userId => list(userId);

// Seçim qaydası: əvvəl şəhəri uyğun olanlar, bərabərlikdə ən çoxdan sorğu almayan (növbə)
async function pickCompanies(city) {
  const rows = await db.all(() => db.from('businesses').select('*').eq('status', 'approved').in('type', ['tour', 'operator']).order('id'));
  const match = b => (b.data.city === city ? 0 : 1);
  return rows.sort((a, b) => match(a) - match(b) || a.last_assigned - b.last_assigned).slice(0, 3);
}

async function create(user, d) {
  const today = U.todayBaku();
  if (!U.isDate(d.dateFrom) || !U.isDate(d.dateTo) || d.dateFrom < today || d.dateTo < d.dateFrom) U.invalid('Tarixlər düzgün deyil');
  const limit = await plans.checkQuota(user.id);
  const c = d.contact || {};
  const city = U.oneOf(d.city, ['susa', 'xankendi', 'both'], 'city');
  const companies = await pickCompanies(city);
  const r = {
    id: U.uid('r'), code: U.code('REQ'), userEmail: user.email, status: 'open', createdAt: Date.now(),
    city,
    dateFrom: d.dateFrom, dateTo: d.dateTo,
    days: Math.round((new Date(d.dateTo) - new Date(d.dateFrom)) / 864e5) + 1,
    people: Math.floor(U.num(d.people, { min: 1, max: 100, name: 'people' })),
    budget: U.optNum(d.budget, { min: 0, max: 1e7, name: 'budget' }),
    stay: U.oneOf(d.stay || 'none', ['hotel', 'guesthouse', 'none'], 'stay'),
    transport: !!d.transport,
    interests: U.list(d.interests, 10).filter(x => ['history', 'nature', 'food', 'music', 'photo', 'family'].includes(x)),
    note: U.str(d.note, { max: 2000 }),
    contact: { name: U.safeName(c.name, { max: 100, required: true, name: 'Ad' }), phone: U.str(c.phone, { max: 30, required: true, name: 'Telefon' }), email: U.email(c.email) },
    lang: U.lang(d.lang),
    sentTo: companies.map(b => ({ bizId: b.id, bizName: b.data.name })),
    offers: []
  };
  await db.run(db.from('trip_requests').insert({ id: r.id, user_id: user.id, created: r.createdAt, data: r }));
  await plans.confirmQuota(user.id, r.id, limit);
  for (const [i, b] of companies.entries()) {
    await db.run(db.from('businesses').update({ last_assigned: Date.now() + i }).eq('id', b.id));
    await notify(b.email, 'trip.new', { code: r.code, city: r.city, dateFrom: r.dateFrom, people: r.people });
  }
  return r;
}

// Şirkət yalnız öz təklifini görür; turistin əlaqəsi yalnız təklifi seçilən şirkətə açılır
function viewFor(r, bizId) {
  const offers = r.offers.filter(o => o.bizId === bizId);
  const won = offers.some(o => o.status === 'accepted');
  const { userEmail, contact, bookingId, rev, ...rest } = r;
  return { ...rest, sentTo: r.sentTo.filter(s => s.bizId === bizId), offers, contact: won ? contact : { name: '', phone: '', email: '' } };
}
const forBiz = async bizId => (await all()).filter(r => r.sentTo.some(s => s.bizId === bizId)).map(r => viewFor(r, bizId));

// Sorğunu dəyişir; paralel sorğular bir-birinin təklifini silmir
const change = async (id, fn) => (await db.mutate('trip_requests', id, fn)) || U.notFound();
const stamp = r => { r.updatedAt = Date.now(); };
const mustBeOpen = r => { if (r.status !== 'open') U.fail(409, 'NOT_OPEN', 'Sorğu artıq bağlanıb'); };

async function sendOffer(biz, id, o) {
  if (biz.status !== 'approved') U.fail(403, 'FORBIDDEN', 'Hesab hələ təsdiqlənməyib');
  const data = biz.data;
  const validUntil = U.str(o.validUntil, { max: 10 });
  if (validUntil && !U.isDate(validUntil)) U.invalid('validUntil düzgün deyil');
  const offer = {
    id: U.uid('o'), bizId: biz.id, bizName: data.name, bizPhone: data.phone || '', price: U.num(o.price, { min: 1, max: 1e6, name: 'Qiymət' }), currency: 'AZN',
    desc: U.str(o.desc, { max: 3000 }), includes: U.list(o.includes, 30).map(x => U.str(x, { max: 200 })).filter(Boolean), validUntil, createdAt: Date.now(), status: 'sent'
  };
  const r = await change(id, doc => {
    if (!doc.sentTo.some(s => s.bizId === biz.id)) U.fail(403, 'FORBIDDEN', 'Bu sorğu sizə göndərilməyib');
    mustBeOpen(doc);
    doc.offers = doc.offers.filter(x => x.bizId !== biz.id).concat(offer);
    stamp(doc);
  });
  await notify(r.contact.email, 'trip.offer', { code: r.code, company: data.name }, r.lang);
  return viewFor(r, biz.id);
}

async function ownRequest(user, id) {
  const row = await db.one(db.from('trip_requests').select('user_id').eq('id', id));
  if (!row || row.user_id !== user.id) U.notFound();
}
async function cancel(user, id) {
  await ownRequest(user, id);
  return change(id, r => { mustBeOpen(r); r.status = 'cancelled'; stamp(r); });
}
async function accept(user, id, offerId) {
  await ownRequest(user, id);
  let booking, biz;
  // Əvvəlcə sorğu bağlanır (yalnız bir sorğu uda bilər), sonra rezerv yaradılır
  const r = await change(id, async doc => {
    mustBeOpen(doc);
    const o = doc.offers.find(x => x.id === offerId) || U.notFound();
    if (o.validUntil && o.validUntil < U.todayBaku()) U.fail(409, 'OFFER_EXPIRED', 'Təklifin vaxtı bitib');
    biz = await findBusiness(o.bizId);
    if (!biz || biz.status !== 'approved') U.fail(409, 'NOT_OPEN', 'Şirkət hazırda əlçatan deyil');
    booking = bookings.newBooking(user, {
      tripId: doc.id, status: 'confirmed',
      place: { catKey: 'offer', id: doc.id, name: o.bizName + ': Fərdi tur', type: 'tour', bizId: o.bizId },
      date: doc.dateFrom, dateTo: doc.dateTo, time: '', guests: doc.people, roomType: '', service: '', note: doc.note, contact: doc.contact, lang: doc.lang,
      payment: { method: 'online', amount: o.price, currency: o.currency, status: 'unpaid', paidAt: null, ref: null },
      venueMessage: o.desc
    });
    doc.offers.forEach(x => { x.status = x.id === offerId ? 'accepted' : 'declined'; });
    doc.status = 'accepted'; doc.acceptedOffer = offerId; doc.bookingId = booking.id;
    stamp(doc);
  });
  try { await bookings.insert([booking], user.id); }
  catch (e) {
    await change(id, doc => { doc.status = 'open'; doc.offers.forEach(x => { x.status = 'sent'; }); delete doc.acceptedOffer; delete doc.bookingId; });
    throw e;
  }
  await notify(biz.email, 'trip.accepted', { code: r.code, contact: r.contact });
  await bookings.statusChanged(booking);
  return { request: r, booking };
}

module.exports = { all, mine, create, forBiz, sendOffer, cancel, accept };
