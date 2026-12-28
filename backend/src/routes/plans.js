// Abunə paketi: GET → {plan, until}, POST {plan, returnUrl} → {paymentUrl}
const router = require('express').Router();
const A = require('../auth');
const plans = require('../services/plans');
const payments = require('../services/payments');

router.use(A.requireUser);
router.get('/', async (req, res) => res.json(await plans.get(req.user.id)));
router.post('/', A.limiter(20, 15), async (req, res) => {
  const { plan, returnUrl } = req.body || {};
  if (plan === 'free') return res.json(await plans.cancel(req.user.id));
  res.json({ paymentUrl: await payments.createPlanSession(req.user, plan, returnUrl) });
});

module.exports = router;
