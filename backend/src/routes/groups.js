// Birgə səyahət elanları
const router = require('express').Router();
const A = require('../auth');
const groups = require('../services/groups');

router.get('/', A.optionalUser, async (req, res) => res.json(await groups.list(req.user)));
router.use(A.requireUser);
const limit = A.limiter(30, 15);
router.post('/', limit, async (req, res) => res.status(201).json(await groups.create(req.user, req.body || {})));
router.post('/:id/join', limit, async (req, res) => res.json(await groups.join(req.user, req.params.id, req.body || {})));
router.post('/:id/leave', async (req, res) => res.json(await groups.leave(req.user, req.params.id)));

module.exports = router;
