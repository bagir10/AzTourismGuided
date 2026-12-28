// Nəqliyyat (8 nəfərlik Vitalar): yalnız təsdiqlənmiş sürücülər
const router = require('express').Router();
const { publicByType } = require('../services/catalog');

router.get('/', async (req, res) => res.json(await publicByType('transport')));
module.exports = router;
