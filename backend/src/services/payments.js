// Ödəniş qatı. Hazırda yalnız "mock" (test) provayderi var: real pul çıxılmır.
// Bank seçiləndə createSession / refund bank API-si ilə əvəz olunur, webhook axını eyni qalır.
const crypto = require('crypto');
const config = require('../config');
const db = require('../db');
const { fail } = require('../utils');
const { toBooking, findRow, save, statusChanged } = require('./bookings');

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
  return row ? { booking: toBooking(row), returnUrl: row.pay_session.returnUrl } : null;
}
// Status yalnız imzalanmış webhook-a əsasən dəyişir
async function applyWebhook({ bookingId, status, ref, amount }) {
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

module.exports = { enabled, sign, verify, createSession, findSession, applyWebhook, refund };
