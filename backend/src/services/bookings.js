const db = require('../db');
const { fail, invalid, notFound, uid, code, str, safeName, num, oneOf, isDate, todayBaku, addDays, lang, email } = require('../utils');
const { findPlace, findTour, findBusiness, dealOf } = require('./catalog');
const { notify } = require('./notify');

const BOOK_TYPE = { restaurants: 'restaurant', hotels: 'hotel', guesthouses: 'hotel', beauty: 'beauty' };

const toBooking = row => (row ? row.data : null);
const findRow = id => db.one(db.from('bookings').select('*').eq('id', id));
const getRow = async id => (await findRow(id)) || notFound();
// filter: { user_id } | { biz_id } | { status }
async function list(filter = {}) {
  const rows = await db.all(() => Object.entries(filter).reduce((q, [k, v]) => q.eq(k, v),
    db.from('bookings').select('data').order('created', { ascending: false }).order('seq', { ascending: false })));
  return rows.map(toBooking);
}

const toRow = (b, userId) => ({ id: b.id, user_id: userId, biz_id: b.place.bizId || null, status: b.status, created: b.createdAt, data: b });
// Bir insert sorğusu atomikdir: ya hamısı yazılır, ya heç biri
const insert = (bookings, userId) => db.run(db.from('bookings').insert(bookings.map(b => toRow(b, userId))));

// prevStatus: oxunan andakı status. Arada başqa sorğu dəyişibsə, yazılmır.
async function save(b, prevStatus) {
  b.updatedAt = Date.now();
  const done = await db.run(db.from('bookings').update({ status: b.status, data: b }).eq('id', b.id).eq('status', prevStatus).select('id'));
  if (!done.length) fail(409, 'CONFLICT', 'Rezerv bu arada dəyişdirilib, yenidən cəhd edin');
  return b;
}
function newBooking(user, extra) {
  const now = Date.now();
  return { id: uid('b'), code: code('AZT'), userEmail: user.email, createdAt: now, updatedAt: now, status: 'pending', ...extra };
}

// Klientin göndərdiyi ad, sahib və qiymətə etibar edilmir: hər şey bazadan götürülür
async function resolvePlace(p, date, guests) {
  const catKey = str(p && p.catKey, { max: 60, required: true, name: 'place.catKey' });
  const id = str(p && p.id, { max: 120, required: true, name: 'place.id' });
  if (catKey === 'companions') {
    const b = await findBusiness(id);
    if (!b || b.type !== 'student' || b.status !== 'approved') invalid('Yol yoldaşı tapılmadı');
    return { catKey, id, name: b.data.name, type: 'companion', bizId: b.id };
  }
  if (catKey === 'tours' || catKey === 'experiences') {
    const t = await findTour(id), isExp = catKey === 'experiences';
    if (!t || !t.active || (t.kind === 'experience') !== isExp) invalid(isExp ? 'Təcrübə tapılmadı' : 'Tur tapılmadı');
    const deal = isExp ? null : dealOf(t);
    const place = { catKey, id, name: t.title.AZ, type: isExp ? 'experience' : 'tour', unitPrice: deal && deal.date === date ? deal.price : t.price };
    if (isExp && t.seats && guests > t.seats) invalid(`Ən çox ${t.seats} nəfər`);
    if (t.owner !== 'azturizm') {
      const owner = await findBusiness(t.owner);
      if (!owner || owner.status !== 'approved') invalid('Tur hazırda əlçatan deyil');
      place.bizId = t.owner;
    }
    return place;
  }
  const type = BOOK_TYPE[catKey.split('_')[0]];
  if (!type) invalid('Bu məkan rezerv qəbul etmir');
  const biz = await findBusiness(id);
  if (biz && biz.status === 'approved') return { catKey, id, name: biz.data.name, type, bizId: biz.id };
  const found = await findPlace(catKey, id);
  if (!found) invalid('Məkan tapılmadı: ' + id);
  return { catKey, id, name: found.name.AZ, type };
}

async function createBookings(user, body) {
  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length || items.length > 20) invalid('items: 1–20 element olmalıdır');
  const c = body.contact || {};
  const contact = {
    name: safeName(c.name, { max: 100, required: true, name: 'Ad' }),
    phone: str(c.phone, { max: 30, required: true, name: 'Telefon' }),
    email: email(c.email)
  };
  if (!/^\+?[\d\s()-]{9,}$/.test(contact.phone)) invalid('Telefon nömrəsi düzgün deyil');
  const method = oneOf(body.paymentMethod, ['venue', 'online'], 'paymentMethod');
  const tripId = 'T' + Date.now().toString(36).toUpperCase();
  const today = todayBaku();

  const made = [];
  for (const it of items) {
    if (!it || !isDate(it.date) || it.date < today) invalid('Tarix keçmişdə ola bilməz');
    const guests = Math.floor(num(it.guests, { min: 1, max: 100, name: 'Qonaq sayı' }));
    const place = await resolvePlace(it.place, it.date, guests);
    let dateTo = '', time = '', roomType = '', days = null;
    if (place.unitPrice !== undefined) place.estAmount = place.unitPrice * guests;
    if (place.type === 'hotel') {
      if (!isDate(it.dateTo) || it.dateTo <= it.date) invalid('Çıxış tarixi girişdən sonra olmalıdır');
      dateTo = it.dateTo;
      roomType = oneOf(it.roomType || 'standard', ['standard', 'double', 'family', 'suite'], 'roomType');
    } else if (place.type === 'companion') {
      days = Math.floor(num(it.days || 1, { min: 1, max: 14, name: 'Gün sayı' }));
      if (days > 1) dateTo = addDays(it.date, days - 1);
    } else if (place.type !== 'tour') {
      time = str(it.time, { max: 5 });
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) invalid('Saat seçin');
    }
    made.push(newBooking(user, {
      tripId, place, date: it.date, time, dateTo, days, guests, roomType,
      service: str(it.service, { max: 200 }), note: str(it.note, { max: 1000 }), contact, lang: lang(body.lang),
      // Kep tələbə: sayt ödəniş götürmür, turist özü bəxşiş verir
      payment: { method: place.type === 'companion' ? 'tip' : method, amount: null, currency: 'AZN', status: 'unpaid', paidAt: null, ref: null },
      venueMessage: ''
    }));
  }

  await insert(made, user.id);
  for (const b of made) {
    const biz = b.place.bizId && await findBusiness(b.place.bizId);
    await notify(biz ? biz.email : 'admin', 'booking.new', { code: b.code, place: b.place.name, date: b.date, contact }, 'AZ');
  }
  return made;
}

const statusChanged = b => notify(b.contact.email, 'booking.' + b.status, { code: b.code, place: b.place.name, message: b.venueMessage, amount: b.payment.amount }, b.lang);

// Məkan / admin əməliyyatları
async function act(row, action, data = {}) {
  const b = toBooking(row), prev = b.status;
  const need = states => { if (!states.includes(b.status)) fail(409, 'INVALID_STATUS', `"${b.status}" statusunda bu əməliyyat mümkün deyil`); };
  if (action === 'confirm') {
    need(['pending']);
    const amount = data.amount === '' || data.amount == null ? null : num(data.amount, { min: 0, max: 100000, name: 'Məbləğ' });
    if (b.payment.method === 'online' && !amount) invalid('Onlayn ödəniş üçün məbləğ yazılmalıdır');
    b.status = 'confirmed'; b.payment.amount = b.payment.method === 'tip' ? null : amount || null; b.venueMessage = str(data.message, { max: 1000 });
  } else if (action === 'reject') {
    need(['pending']);
    b.status = 'rejected'; b.venueMessage = str(data.message, { max: 1000 });
  } else if (action === 'complete') {
    need(['confirmed', 'paid']);
    b.status = 'completed';
  } else if (action === 'refund') {
    if (b.payment.status !== 'paid') fail(409, 'NOT_REFUNDABLE', 'Ödəniş yoxdur');
    require('./payments').refund(b);
    b.payment.status = 'refunded'; b.status = 'cancelled';
  } else notFound();
  await save(b, prev);
  await statusChanged(b);
  return b;
}

module.exports = { toBooking, findRow, getRow, list, insert, save, newBooking, createBookings, act, statusChanged };
