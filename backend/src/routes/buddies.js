// Yol yoldaşı elanları. Siyahı hamıya açıqdır, qalan hər şey giriş tələb edir.
const router = require('express').Router();
const A = require('../auth');
const buddies = require('../services/buddies');

router.get('/', A.optionalUser, async (req, res) => res.json(await buddies.list(req.user)));

router.use(A.requireUser);
router.get('/mine', async (req, res) => res.json(await buddies.mine(req.user)));
router.post('/', A.limiter(30, 15), async (req, res) => res.status(201).json(await buddies.create(req.user, req.body || {})));
router.patch('/:id', async (req, res) => res.json(await buddies.setStatus(req.user, req.params.id, (req.body || {}).status)));
router.delete('/:id', async (req, res) => { await buddies.remove(req.user, req.params.id); res.json({}); });

router.post('/:id/requests', A.limiter(30, 15), async (req, res) => res.status(201).json(await buddies.join(req.user, req.params.id, req.body || {})));
router.post('/requests/:id/accept', async (req, res) => res.json(await buddies.answer(req.user, req.params.id, 'accept')));
router.post('/requests/:id/decline', async (req, res) => res.json(await buddies.answer(req.user, req.params.id, 'decline')));
router.delete('/requests/:id', async (req, res) => { await buddies.withdraw(req.user, req.params.id); res.json({}); });

module.exports = router;
