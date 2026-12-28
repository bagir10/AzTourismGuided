// Birgə səyahət: 2–3 nəfərlik qruplar. Telefon və e-poçt yalnız qrup üzvlərinə göstərilir.
const db = require('../db');
const U = require('../utils');
const { GROUP_MAX } = require('../rules');
const { notify } = require('./notify');

// Sətirləri üzvlər və istifadəçilərlə birləşdirir
async function load(trips) {
  if (!trips.length) return [];
  const members = await db.byIds('group_trip_members', 'trip_id', trips.map(t => t.id));
  const users = new Map((await db.byIds('users', 'id', [...members.map(m => m.user_id), ...trips.map(t => t.owner_id)], 'id,name,email,blocked')).map(u => [u.id, u]));
  return trips.map(t => ({
    ...t, owner: users.get(t.owner_id),
    members: members.filter(m => m.trip_id === t.id).sort((a, b) => a.slot - b.slot).map(m => ({ ...m, user: users.get(m.user_id) || {} }))
  }));
}
const status = t => (t.cancelled ? 'cancelled' : t.members.length >= t.max ? 'full' : 'open');
const base = t => ({ id: t.id, city: t.city, dateFrom: t.date_from, dateTo: t.date_to, max: t.max, estCost: t.est_cost === null ? null : Number(t.est_cost), note: t.note, status: status(t), createdAt: t.created });
const firstName = n => String(n || '').split(' ')[0];

function view(t, user) {
  const inside = !!user && t.members.some(m => m.user_id === user.id);
  return {
    ...base(t), isMember: inside, isOwner: !!user && t.owner_id === user.id, ownerName: inside ? t.owner.name : firstName(t.owner.name),
    members: t.members.map(m => (inside ? { name: m.user.name, email: m.user.email, phone: m.phone } : { name: firstName(m.user.name), email: null, phone: null }))
  };
}
const adminView = t => ({ ...base(t), ownerName: t.owner.name, ownerEmail: t.owner.email, members: t.members.map(m => ({ name: m.user.name, email: m.user.email, phone: m.phone, agreedAt: m.agreed_at })) });

async function find(id) {
  const [t] = await load([(await db.one(db.from('group_trips').select('*').eq('id', id))) || U.notFound()]);
  return t;
}
async function list(user) {
  const rows = await db.optional(db.all(() => db.from('group_trips').select('*').eq('cancelled', false).gte('date_to', U.todayBaku()).order('date_from').order('id')), []);
  return (await load(rows)).filter(t => t.owner && !t.owner.blocked).map(t => view(t, user));
}
async function adminList() {
  const rows = await db.optional(db.all(() => db.from('group_trips').select('*').order('created', { ascending: false }).order('id')), []);
  return (await load(rows)).map(adminView);
}

async function create(user, b) {
  if (!U.isDate(b.dateFrom) || !U.isDate(b.dateTo) || b.dateFrom < U.todayBaku() || b.dateTo < b.dateFrom) U.invalid('Tarixlər düzgün deyil');
  const max = U.num(b.max, { min: 2, max: GROUP_MAX, name: 'Nəfər sayı' });
  if (!Number.isInteger(max)) U.invalid('Nəfər sayı tam ədəd olmalıdır');
  const phone = U.phone(b.phone), now = Date.now();
  const t = { id: U.uid('g'), owner_id: user.id, city: U.oneOf(b.city, ['susa', 'xankendi', 'both'], 'city'), date_from: b.dateFrom, date_to: b.dateTo, max,
    est_cost: U.optNum(b.estCost, { min: 0, max: 1e6, name: 'Təxmini xərc' }), note: U.str(b.note, { max: 1000 }), created: now };
  await db.run(db.from('group_trips').insert(t));
  try { await db.run(db.from('group_trip_members').insert({ trip_id: t.id, user_id: user.id, slot: 1, phone, agreed_at: now })); }
  catch (e) { await db.run(db.from('group_trips').delete().eq('id', t.id)); throw e; }
  return view(await find(t.id), user);
}

async function join(user, id, b) {
  if (b.acceptedDisclaimer !== true) U.fail(400, 'DISCLAIMER', 'Xəbərdarlığı qəbul edin');
  const phone = U.phone(b.phone);
  for (let i = 0; i < 5; i++) {
    const t = await find(id);
    if (t.members.some(m => m.user_id === user.id)) return view(t, user);
    if (t.cancelled || t.date_to < U.todayBaku() || t.owner.blocked) U.fail(409, 'NOT_OPEN', 'Bu səyahət artıq açıq deyil');
    const taken = new Set(t.members.map(m => m.slot));
    const slot = [1, 2, 3].find(n => n <= t.max && !taken.has(n));
    if (!slot) U.fail(409, 'FULL', 'Qrup doludur');
    try { await db.run(db.from('group_trip_members').insert({ trip_id: id, user_id: user.id, slot, phone, agreed_at: Date.now() })); }
    catch (e) { if (db.isDuplicate(e)) continue; throw e; } // yeri eyni anda başqası tutub
    await notify(t.owner.email, 'group.join', { trip: id, name: user.name, phone });
    return view(await find(id), user);
  }
  return U.fail(409, 'FULL', 'Qrup doludur');
}
// Təşkilatçı ayrılanda səyahət ləğv olunur
async function leave(user, id) {
  const t = await find(id);
  if (t.owner_id === user.id) await db.run(db.from('group_trips').update({ cancelled: true }).eq('id', id));
  else await db.run(db.from('group_trip_members').delete().eq('trip_id', id).eq('user_id', user.id));
  return view(await find(id), user);
}
async function remove(id) {
  if (!(await db.run(db.from('group_trips').delete().eq('id', id).select('id'))).length) U.notFound();
}

module.exports = { list, adminList, create, join, leave, remove };
