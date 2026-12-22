const express = require('express');
const P = require('../services/payments');
const { fail, notFound } = require('../utils');
const router = express.Router();

// Bankın server-server bildirişi. Gövdə xam oxunur ki, imza yoxlansın (app.js-də express.raw).
router.post('/webhook', async (req, res) => {
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  if (!P.verify(raw, req.get('x-signature'))) fail(401, 'BAD_SIGNATURE', 'İmza yanlışdır');
  let data;
  try { data = JSON.parse(raw.toString('utf8')); } catch { fail(400, 'VALIDATION', 'JSON düzgün deyil'); }
  const b = await P.applyWebhook(data);
  res.json({ ok: true, status: b.status });
});

// ---- TEST ödəniş səhifəsi (yalnız PAYMENT_PROVIDER=mock) ----
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function load(req) {
  if (!P.enabled()) notFound();
  return (await P.findSession(req.params.session)) || notFound();
}
router.get('/mock/:session', async (req, res) => {
  const { booking: b } = await load(req);
  res.type('html').send(`<!DOCTYPE html><html lang="az"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Test ödəniş</title>
<body style="font-family:sans-serif;max-width:420px;margin:60px auto;padding:0 16px;text-align:center">
<p style="background:#fef3c7;padding:10px;border-radius:8px">TEST ödəniş səhifəsi. Real pul çıxılmır, kart məlumatı daxil etməyin.</p>
<h2>${esc(b.place.name)}</h2><p>${esc(b.code)}</p><h1>${esc(b.payment.amount)} ${esc(b.payment.currency)}</h1>
<form method="post"><button name="result" value="success" style="padding:12px 24px;margin:6px">Ödə (test)</button>
<button name="result" value="fail" style="padding:12px 24px;margin:6px">Ləğv et</button></form></body></html>`);
});
router.post('/mock/:session', express.urlencoded({ extended: false }), async (req, res) => {
  const { booking, returnUrl } = await load(req);
  let ok = (req.body || {}).result === 'success';
  if (ok) {
    try { await P.applyWebhook({ bookingId: booking.id, status: 'success', amount: booking.payment.amount, ref: 'TEST-' + Date.now().toString(36).toUpperCase() }); }
    catch { ok = false; }
  }
  res.redirect(303, `${returnUrl}?payment=${ok ? 'success' : 'fail'}&booking=${encodeURIComponent(booking.id)}`);
});

module.exports = router;
