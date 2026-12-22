const router = require('express').Router();
const { approvedBusinesses, bizObject } = require('../services/catalog');

router.get('/', async (req, res) => res.json((await approvedBusinesses()).map(r => bizObject(r, { isPublic: true }))));
module.exports = router;
