const router = require('express').Router();
const { publicTours } = require('../services/catalog');

router.get('/', async (req, res) => res.json(await publicTours()));
module.exports = router;
