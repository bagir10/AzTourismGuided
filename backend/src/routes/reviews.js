const router = require('express').Router();
const db = require('../db');
const A = require('../auth');
const { notFound } = require('../utils');

// Kartlardakı ulduzlar üçün: { "kat|id": { avg, count } }
router.get('/summary', async (req, res) => {
  const rows = await db.all(() => db.from('reviews').select('cat_key,place_id,rating').order('seq'));
  const sum = {};
  for (const r of rows) {
    const s = (sum[`${r.cat_key}|${r.place_id}`] = sum[`${r.cat_key}|${r.place_id}`] || { avg: 0, count: 0 });
    s.avg = (s.avg * s.count + r.rating) / (s.count + 1);
    s.count++;
  }
  res.json(sum);
});

// Müəllif və ya admin silə bilər
router.delete('/:id', A.requireUser, async (req, res) => {
  const r = await db.one(db.from('reviews').select('*').eq('id', req.params.id));
  if (!r || (r.user_id !== req.user.id && req.user.role !== 'admin')) notFound();
  await db.run(db.from('reviews').delete().eq('id', r.id));
  res.json({});
});
module.exports = router;
