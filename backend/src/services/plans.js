// Abunə paketləri və tur şirkətlərinə həftəlik sorğu limiti
const crypto = require('crypto');
const db = require('../db');
const U = require('../utils');
const { PLANS, PLAN_DAYS } = require('../rules');

const WEEK = 7 * 864e5;
// Aktiv ödənişli paket: ən gec bitən
const active = userId => db.optional(db.one(db.from('plan_payments').select('*').eq('user_id', userId).eq('status', 'paid').gt('until', Date.now()).order('until', { ascending: false })), null);
async function get(userId) {
  const p = await active(userId);
  return { plan: p ? p.plan : 'free', until: p ? p.until : null };
}
// { user_id: { plan, until } } — admin paneli üçün
async function allActive() {
  const rows = await db.optional(db.all(() => db.from('plan_payments').select('user_id,plan,until').eq('status', 'paid').gt('until', Date.now()).order('until').order('id')), []);
  return new Map(rows.map(r => [r.user_id, { plan: r.plan, planUntil: r.until }]));
}

const recent = userId => db.all(() => db.from('trip_requests').select('id').eq('user_id', userId).gt('created', Date.now() - WEEK).order('seq'));
async function quota(userId) {
  const { plan } = await get(userId);
  return { used: (await recent(userId)).length, limit: PLANS[plan].requestsPerWeek, plan };
}
const overLimit = () => U.fail(429, 'LIMIT', 'Həftəlik sorğu limitiniz bitib');
async function checkQuota(userId) {
  const q = await quota(userId);
  if (q.limit !== null && q.used >= q.limit) overLimit();
  return q.limit;
}
// Paralel sorğular: yazıldıqdan sonra limitdən artıq düşən sorğu geri silinir
async function confirmQuota(userId, id, limit) {
  if (limit === null || (await recent(userId)).findIndex(r => r.id === id) < limit) return;
  await db.run(db.from('trip_requests').delete().eq('id', id));
  overLimit();
}

async function createPayment(userId, plan, returnUrl) {
  const p = Object.hasOwn(PLANS, plan) ? PLANS[plan] : U.invalid('Paket tapılmadı');
  if (!p.available || !p.price) U.fail(409, 'NOT_AVAILABLE', 'Bu paket hələ açıq deyil');
  const row = { id: U.uid('pl'), user_id: userId, plan, amount: p.price, session: crypto.randomBytes(24).toString('base64url'), return_url: returnUrl, created: Date.now() };
  await db.run(db.from('plan_payments').insert(row));
  return row;
}
const findBySession = session => db.optional(db.one(db.from('plan_payments').select('*').eq('session', session).eq('status', 'pending')), null);
// Yalnız imzalanmış bank bildirişindən çağırılır. Təkrar bildiriş müddəti uzatmır.
async function markPaid(id, amount, ref) {
  const p = (await db.one(db.from('plan_payments').select('*').eq('id', id))) || U.notFound();
  if (p.status === 'paid') return p;
  if (Number(amount) !== Number(p.amount)) U.fail(409, 'NOT_PAYABLE', 'Məbləğ uyğun deyil');
  const now = Date.now(), current = await active(p.user_id);
  const until = (current && current.plan === p.plan ? current.until : now) + PLAN_DAYS * 864e5;
  await db.run(db.from('plan_payments').update({ status: 'paid', paid_at: now, until, ref: String(ref || '').slice(0, 100) }).eq('id', id).eq('status', 'pending'));
  return { ...p, status: 'paid' };
}
async function cancel(userId) {
  await db.run(db.from('plan_payments').update({ until: Date.now() }).eq('user_id', userId).eq('status', 'paid').gt('until', Date.now()));
  return get(userId);
}

module.exports = { get, allActive, quota, checkQuota, confirmQuota, createPayment, findBySession, markPaid, cancel };
