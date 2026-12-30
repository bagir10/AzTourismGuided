// Məkanlar və rəylər
const router = require('express').Router();
const db = require('../db');
const A = require('../auth');
const { placesByCategory, findBusiness, findTour } = require('../services/catalog');
const { parseDistrict } = require('../districts');
const U = require('../utils');

// GET /places?city=susa&category=hotels&district=guba
router.get('/', async (req, res) => {
  const { city, category } = req.query;
  const district = req.query.district ? parseDistrict(req.query.district) : undefined;
  const out = {};
  for (const [key, items] of Object.entries(await placesByCategory({ district }))) {
    const [cat, c] = key.split('_');
    if ((!city || city === c) && (!category || category === cat)) out[key] = items;
  }
  res.json(out);
});

// :id → "susa-shusha-hotel" (eyni id bir neçə kateqoriyadadırsa ?cat=hotels_susa)
async function place(req) {
  const id = req.params.id, cat = req.query.cat;
  if (cat === 'experiences') {
    const t = await findTour(id);
    return t && t.active && t.kind === 'experience' ? { catKey: cat, id, data: { name: t.title, desc: t.desc } } : U.notFound();
  }
  let q = db.from('places').select('*').eq('id', id).eq('hidden', false).order('seq');
  if (cat) q = q.eq('cat_key', String(cat));
  const r = await db.one(q);
  if (r) return { catKey: r.cat_key, id, data: r.data };
  const biz = await findBusiness(id);
  if (biz && biz.status === 'approved') {
    const d = biz.data;
    const map = { hotel: 'hotels', guesthouse: 'guesthouses', restaurant: 'restaurants' };
    if (map[biz.type]) return { catKey: `${map[biz.type]}_${d.city}`, id, data: { name: { AZ: d.name, ENG: d.name, RU: d.name }, desc: d.desc } };
  }
  return U.notFound();
}

router.get('/:id', async (req, res) => { const p = await place(req); res.json({ ...p.data, id: p.id, catKey: p.catKey }); });

router.get('/:id/reviews', A.optionalUser, async (req, res) => {
  const p = await place(req);
  const rows = await db.all(() => db.from('reviews').select('*').eq('cat_key', p.catKey).eq('place_id', p.id).order('created', { ascending: false }).order('seq', { ascending: false }));
  res.json(rows.map(r => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, date: r.created, mine: !!req.user && req.user.id === r.user_id })));
});

router.post('/:id/reviews', A.requireUser, A.limiter(20, 15), async (req, res) => {
  const p = await place(req), b = req.body || {};
  // Mini-təcrübəyə yalnız iştirak edən (rezervi tamamlanmış) istifadəçi rəy yaza bilər
  if (p.catKey === 'experiences') {
    const done = await db.all(() => db.from('bookings').select('data').eq('user_id', req.user.id).eq('status', 'completed').order('seq'));
    if (!done.some(r => r.data.place.catKey === 'experiences' && r.data.place.id === p.id)) U.fail(403, 'NOT_COMPLETED', 'Rəyi yalnız iştirak edənlər yaza bilər');
  }
  const rating = U.num(b.rating, { min: 1, max: 5, name: 'rating' });
  if (!Number.isInteger(rating)) U.invalid('rating tam ədəd olmalıdır');
  const text = U.str(b.text, { max: 1000, required: true, name: 'Rəy' });
  if (text.length < 3) U.invalid('Rəy çox qısadır');
  const review = { id: U.uid('r'), name: req.user.name, rating, text, date: Date.now() };
  await db.run(db.from('reviews').insert({ id: review.id, cat_key: p.catKey, place_id: p.id, user_id: req.user.id, name: review.name, rating, text, created: review.date }));
  res.status(201).json({ ...review, mine: true });
});

module.exports = router;
