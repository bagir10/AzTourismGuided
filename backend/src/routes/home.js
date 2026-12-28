// Ana səhifənin açılışda istədiyi məlumatlar
const router = require('express').Router();
const db = require('../db');

// Rəy karuseli: mətni 20 simvoldan uzun, 4–5 ulduzlu real rəylər
router.get('/testimonials', async (req, res) => {
  const rows = await db.all(() => db.from('reviews').select('*').in('rating', [4, 5]).order('rating', { ascending: false }).order('created', { ascending: false }).order('seq', { ascending: false }));
  res.json(rows.filter(r => r.text.trim().length >= 20).slice(0, 12)
    .map(r => ({ id: r.id, key: r.cat_key + '|' + r.place_id, name: r.name, rating: r.rating, text: r.text, date: r.created })));
});

// Bloq, story və pop-up cədvəlləri hələ yoxdur (docs/BACKEND-TAPSIRIQ.md): boş cavab, sayt bölməni boş göstərir və ya gizlədir
router.get('/blog', (req, res) => res.json([]));
router.get('/stories', (req, res) => res.json([]));
router.get('/popup', (req, res) => res.json(null));
module.exports = router;
