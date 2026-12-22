// Xəbər abunəliyi (e-poçt)
const crypto = require('crypto');
const router = require('express').Router();
const db = require('../db');
const A = require('../auth');
const U = require('../utils');
const { notify } = require('../services/notify');

// Cavab e-poçtun artıq abunə olub-olmadığını bildirmir; ləğv açarı yalnız e-poçta gedir
router.post('/', A.limiter(10, 15), async (req, res) => {
  const b = req.body || {};
  const mail = U.email(b.email), l = U.lang(b.lang);
  const token = crypto.randomBytes(24).toString('base64url');
  const added = await db.run(db.from('subscriptions')
    .upsert({ email: mail, lang: l, token, created: Date.now() }, { onConflict: 'email', ignoreDuplicates: true }).select('email'));
  if (added.length) await notify(mail, 'subscription.new', { unsubscribeToken: token }, l);
  res.status(201).json({ ok: true });
});

router.delete('/:token', async (req, res) => {
  const removed = await db.run(db.from('subscriptions').delete().eq('token', req.params.token).select('email'));
  if (!removed.length) U.notFound();
  res.json({});
});

module.exports = router;
