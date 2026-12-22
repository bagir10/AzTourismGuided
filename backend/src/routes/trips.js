const router = require('express').Router();
const A = require('../auth');
const trips = require('../services/trips');

router.use(A.requireUser);
router.post('/', A.limiter(10, 15), async (req, res) => res.status(201).json(await trips.create(req.user, req.body || {})));
router.get('/my', async (req, res) => res.json(await trips.mine(req.user.id)));
router.post('/:id/cancel', async (req, res) => res.json(await trips.cancel(req.user, req.params.id)));
router.post('/:id/offers/:offerId/accept', async (req, res) => res.json(await trips.accept(req.user, req.params.id, req.params.offerId)));

module.exports = router;
