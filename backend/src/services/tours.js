// Tur paketi yaratmaq / dəyişmək (admin və biznes üçün ortaq)
const db = require('../db');
const { invalid, notFound, uid, str, num, optNum, oneOf, tri, list, isDate, todayBaku, addDays } = require('../utils');
const { LASTMINUTE_MAX_DAYS } = require('../rules');
const { tourObject } = require('./catalog');
const { storeImage } = require('./images');

const triList = v => {
  const o = v && typeof v === 'object' ? v : {};
  const clean = a => list(a, 30).map(x => str(x, { max: 200 })).filter(Boolean);
  return { AZ: clean(o.AZ), ENG: clean(o.ENG), RU: clean(o.RU) };
};
const seats = v => { const n = optNum(v, { min: 1, max: 1000, name: 'Yer sayı' }); return n === null ? null : Math.floor(n); };
// Endirimli tur: bu gündən ən çoxu 3 gün sonra. Tarixi keçmiş endirim turu yadda saxlamağa mane olmur, sadəcə silinir
function lastMinute(v) {
  if (!v || !v.percent) return null;
  const percent = Number(v.percent), today = todayBaku();
  if (![20, 30, 40, 50].includes(percent)) invalid('Endirim 20, 30, 40 və ya 50% ola bilər');
  if (!isDate(v.date) || v.date > addDays(today, LASTMINUTE_MAX_DAYS)) invalid(`Endirimli tur tarixi bu gündən ən çoxu ${LASTMINUTE_MAX_DAYS} gün sonra olmalıdır`);
  if (v.date < today) return null;
  const left = seats(v.seats);
  return { date: v.date, percent, ...(left ? { seats: left } : {}) };
}
// Mini-təcrübənin öz sahələri var, turun isə endirimi
function kindFields(t) {
  if (t.kind !== 'experience') return { lastMinute: lastMinute(t.lastMinute) };
  return { kind: 'experience', days: 1, durationH: num(t.durationH, { min: 0.5, max: 24, name: 'Müddət (saat)' }), language: str(t.language, { max: 60 }),
    seats: seats(t.seats), cancel: tri(t.cancel, 300), nature: t.nature === true };
}
function sanitize(t) {
  const title = tri(t.title, 200);
  if (!title.AZ) invalid('AZ adı mütləqdir');
  return {
    active: t.active !== false,
    city: oneOf(t.city, ['susa', 'xankendi', 'both'], 'city'),
    days: Math.floor(num(t.days ?? 1, { min: 1, max: 30, name: 'days' })),
    hours: str(t.hours, { max: 60 }),
    price: num(t.price, { min: 0, max: 100000, name: 'Qiymət' }),
    title, desc: tri(t.desc), schedule: tri(t.schedule, 200), meeting: tri(t.meeting, 300),
    includes: triList(t.includes), excludes: triList(t.excludes),
    program: list(t.program, 60).filter(Array.isArray).map(p => [str(p[0], { max: 40 }), str(p[1], { max: 60 }), str(p[2], { max: 120 })])
      .filter(p => /^[a-z]+_[a-z]+$/.test(p[1]) && /^[\w-]+$/.test(p[2])),
    cover: storeImage(t.cover),
    ...kindFields(t),
    ...(Array.isArray(t.gallery) ? { gallery: list(t.gallery, 12).map(storeImage).filter(Boolean) } : {})
  };
}
async function create(owner, body) {
  const row = { id: uid('t'), owner, created: Date.now(), data: sanitize(body) };
  await db.run(db.from('tours').insert(row));
  return tourObject(row);
}
// owner = null: admin (istənilən turu dəyişə bilər)
async function find(id, owner) {
  const r = await db.one(db.from('tours').select('*').eq('id', id));
  if (!r || (owner && r.owner !== owner)) notFound();
  return r;
}
async function update(id, owner, body) {
  const row = await find(id, owner);
  const old = tourObject(row);
  const data = sanitize({ ...old, ...body });
  if (old.demo) data.demo = true;
  await db.run(db.from('tours').update({ data }).eq('id', id));
  return tourObject({ ...row, data });
}
async function remove(id, owner) {
  await find(id, owner);
  await db.run(db.from('tours').delete().eq('id', id));
  return {};
}

module.exports = { create, update, remove };
