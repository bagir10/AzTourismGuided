// Kep tələbələr: yalnız təsdiqlənmiş profillər (tələbə bileti göndərilmir)
const router = require('express').Router();
const { publicByType } = require('../services/catalog');

router.get('/', async (req, res) => res.json(await publicByType('student')));
module.exports = router;
