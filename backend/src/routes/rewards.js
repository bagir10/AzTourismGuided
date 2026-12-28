// Coin sistemi (istifadəçi tərəfi). Biznes: /biz/qr, /biz/coupons; admin: /admin/checkins, /admin/coupons
const router = require('express').Router();
const A = require('../auth');
const rewards = require('../services/rewards');

router.post('/checkins', A.requireUser, A.limiter(60, 15), async (req, res) => res.status(201).json(await rewards.checkIn(req.user, req.body || {})));
router.get('/rewards', A.requireUser, async (req, res) => res.json(await rewards.mine(req.user)));
router.post('/rewards/redeem', A.requireUser, A.limiter(30, 15), async (req, res) => res.json(await rewards.redeem(req.user, (req.body || {}).itemId)));

module.exports = router;
