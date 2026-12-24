// "Bu gün" səhifəsi: vaxtı keçməmiş tədbirlər və yol xəbərləri (hamıya açıqdır)
const router = require('express').Router();
const today = require('../services/today');

router.get('/', async (req, res) => res.json(await today.current()));
module.exports = router;
