// Ödəniş qatı. Hazırda yalnız "mock" (test) provayderi var: real pul çıxılmır.
// Bank seçiləndə createSession / refund bank API-si ilə əvəz olunur, webhook axını eyni qalır.
const crypto = require('crypto');
const config = require('../config');
const db = require('../db');
const { fail } = require('../utils');
const { toBooking, findRow, save, statusChanged } = require('./bookings');
const plans = require('./plans');

const enabled = () => config.paymentProvider === 'mock' && !config.production && !!config.webhookSecret;
const sign = raw => crypto.createHmac('sha256', config.webhookSecret).update(raw).digest('hex');
function verify(raw, signature) {
  const a = Buffer.from(sign(raw)), b = Buffer.from(String(signature || ''));
  return !!config.webhookSecret && a.length === b.length && crypto.timingSafeEqual(a, b);
}
function checkReturnUrl(url) {
  let u;
  try { u = new URL(url); } catch { fail(400, 'VALIDATION', 'returnUrl düzgün deyil'); }
  const allowed = [new URL(config.publicUrl).origin, ...config.corsOrigins];
  if (!/^https?:$/.test(u.protocol) || !allowed.includes(u.origin)) fail(400, 'VALIDATION', 'returnUrl icazəli ünvan deyil (CORS_ORIGINS)');
  u.search = ''; u.hash = '';
  return u.toString();
}
async function createSession(b, returnUrl) {
  if (!enabled()) fail(503, 'PAYMENT_UNAVAILABLE', 'Onlayn ödəniş hazırda əlçatan deyil');
  const session = crypto.randomBytes(24).toString('base64url');
  await db.run(db.from('bookings').update({ pay_session: { session, returnUrl: checkReturnUrl(returnUrl) } }).eq('id', b.id));
  return `${config.publicUrl}/v1/payments/mock/${session}`;
}
async function findSession(session) {
  const row = await db.one(db.from('bookings').select('*').eq('pay_session->>session', session));
  if (row) {
    const b = toBooking(row);
    return { title: b.place.name, code: b.code, amount: b.payment.amount, currency: b.payment.currency, returnUrl: row.pay_session.returnUrl, hook: { bookingId: b.id }, query: `booking=${encodeURIComponent(b.id)}` };
  }
  const p = await plans.findBySession(session);
  return p ? { title: 'AzTourism ' + p.plan[0].toUpperCase() + p.plan.slice(1), code: p.id, amount: Number(p.amount), currency: 'AZN', returnUrl: p.return_url, hook: { planPaymentId: p.id }, query: `plan=${p.plan}` } : null;
}
// Abunə paketi üçün ödəniş səhifəsi
async function createPlanSession(user, plan, returnUrl) {
  if (!enabled()) fail(503, 'PAYMENT_UNAVAILABLE', 'Onlayn ödəniş hazırda əlçatan deyil');
  const p = await plans.createPayment(user.id, plan, checkReturnUrl(returnUrl));
  return `${config.publicUrl}/v1/payments/mock/${p.session}`;
}
// Status yalnız imzalanmış webhook-a əsasən dəyişir
async function applyWebhook({ bookingId, planPaymentId, status, ref, amount }) {
  if (planPaymentId) return status === 'success' ? plans.markPaid(String(planPaymentId), amount, ref) : { status: 'pending' };
  const b = toBooking(await findRow(String(bookingId || '')));
  if (!b) fail(404, 'NOT_FOUND', 'Rezerv tapılmadı');
  if (status !== 'success' || b.payment.status === 'paid') return b;
  if (b.status !== 'confirmed' || Number(amount) !== Number(b.payment.amount)) fail(409, 'NOT_PAYABLE', 'Rezerv ödənilə bilməz');
  b.status = 'paid'; b.payment.status = 'paid'; b.payment.paidAt = Date.now(); b.payment.ref = String(ref || '').slice(0, 100);
  try { await save(b, 'confirmed'); }
  catch (e) {
    // Eyni bildiriş iki dəfə gəlibsə, ikincisi sadəcə mövcud nəticəni qaytarır
    const now = toBooking(await findRow(b.id));
    if (now && now.payment.status === 'paid') return now;
    throw e;
  }
  await db.run(db.from('bookings').update({ pay_session: null }).eq('id', b.id));
  await statusChanged(b);
  return b;
}
function refund() {
  if (!enabled()) fail(503, 'PAYMENT_UNAVAILABLE', 'Geri qaytarma üçün ödəniş provayderi qoşulmayıb');
}

module.exports = { enabled, sign, verify, createSession, createPlanSession, findSession, applyWebhook, refund };
