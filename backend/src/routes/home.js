// Hamıya açıq məzmun: «Bu gün» xəbərləri, bloq, story-lər, pop-up, rəy karuseli
const router = require('express').Router();
const db = require('../db');
const content = require('../services/content');

router.get('/news', async (req, res) => res.json(await content.publicNews(req.query.city)));
router.get('/blog', async (req, res) => res.json(await content.publicBlog()));
router.get('/blog/:slug', async (req, res) => res.json(await content.publicPost(req.params.slug)));
router.get('/stories', async (req, res) => res.json(await content.publicStories()));
router.get('/popup', async (req, res) => res.json(await content.publicPopup()));

// Rəy karuseli: adminin seçdiyi rəylər; seçilməyibsə mətni 20 simvoldan uzun, 4–5 ulduzlu real rəylər
router.get('/testimonials', async (req, res) => {
  const sorted = q => q.order('rating', { ascending: false }).order('created', { ascending: false }).order('seq', { ascending: false });
  let rows = await db.optional(db.all(() => sorted(db.from('reviews').select('*').eq('featured', true))), []);
  if (!rows.length) rows = (await db.all(() => sorted(db.from('reviews').select('*').in('rating', [4, 5])))).filter(r => r.text.trim().length >= 20);
  res.json(rows.slice(0, 12).map(r => ({ id: r.id, key: r.cat_key + '|' + r.place_id, name: r.name, rating: r.rating, text: r.text, date: r.created })));
});
module.exports = router;
