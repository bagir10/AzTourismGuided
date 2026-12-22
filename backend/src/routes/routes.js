// Marşrut planlayıcı: POST /routes/plan {city, days, type}
const router = require('express').Router();
const { planRoute, PLAN_WORDS } = require('../services/routePlanner');
const { placesByCategory } = require('../services/catalog');
const { oneOf, num } = require('../utils');

router.post('/plan', async (req, res) => {
  const b = req.body || {};
  const city = oneOf(b.city || 'both', ['susa', 'xankendi', 'both'], 'city');
  const type = oneOf(b.type || 'cultural', Object.keys(PLAN_WORDS), 'type');
  const days = Math.floor(num(b.days ?? 1, { min: 1, max: 7, name: 'days' }));
  res.json({ city, days, type, plan: planRoute(await placesByCategory(), { city, days, type }) });
});
module.exports = router;
