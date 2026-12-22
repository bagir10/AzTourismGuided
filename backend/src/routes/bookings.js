const router = require('express').Router();
const A = require('../auth');
const S = require('../services/bookings');
const payments = require('../services/payments');
const { fail, notFound } = require('../utils');

router.use(A.requireUser);

async function own(req) {
  const row = await S.getRow(req.params.id);
  if (row.user_id !== req.user.id && req.user.role !== 'admin') notFound();
  return row;
}

router.post('/', A.limiter(30, 15), async (req, res) => res.status(201).json(await S.createBookings(req.user, req.body || {})));
router.get('/my', async (req, res) => res.json(await S.list({ user_id: req.user.id })));
router.get('/:id', async (req, res) => res.json(S.toBooking(await own(req))));

router.post('/:id/cancel', async (req, res) => {
  const b = S.toBooking(await own(req)), prev = b.status;
  if (!['pending', 'confirmed'].includes(b.status) || b.payment.status === 'paid') fail(409, 'NOT_CANCELLABLE', 'Bu rezerv ləğv edilə bilməz');
  b.status = 'cancelled';
  res.json(await S.save(b, prev));
});

router.post('/:id/pay', async (req, res) => {
  const b = S.toBooking(await own(req));
  if (b.status !== 'confirmed' || b.payment.method !== 'online' || b.payment.status === 'paid' || !(b.payment.amount > 0)) fail(409, 'NOT_PAYABLE', 'Bu rezerv üçün ödəniş mümkün deyil');
  res.json({ paymentUrl: await payments.createSession(b, (req.body || {}).returnUrl) });
});

module.exports = router;
