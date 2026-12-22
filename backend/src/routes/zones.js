const router = require('express').Router();
const db = require('../db');

router.get('/', async (req, res) => res.json((await db.all(() => db.from('zones').select('data').order('seq'))).map(r => r.data)));
module.exports = router;
