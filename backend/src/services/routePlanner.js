// Şuşa və Xankəndi üzrə marşrut planlayıcı (features.js-dəki planlayıcının server versiyası).
// Fərqləri: şəhərlərarası günlər növbələnmir, təkrar dayanacaq verilmir, restoranlar növbə ilə seçilir.
const PLAN_WORDS = {
  cultural: /məscid|saray|qala|qapı|muzey|ev|mədəniyyət|konqres|universitet|büst|türbə|mədrəsə|karvansara|zəfər/,
  archaeological: /kurqan|qala|qapı|karvansara|bürc|hamam|saray|anbar|mədrəsə|bulaq/,
  nature: /park|bağ|düz|bulaq|dağ|zəfər/
};
const az = s => String(s || '').toLocaleLowerCase('az');
const withCat = (places, catKey) => (places[catKey] || []).map(it => ({ catKey, it }));

/**
 * @param {Object} places  { "parks_susa": [...], ... }
 * @param {Object} opts    { city: 'susa'|'xankendi'|'both', days: 1–7, type: 'cultural'|'archaeological'|'nature' }
 * @returns {Array} [{ day, city, stops: [{ slot, catKey, id, name, short, img, lat, lng }] }]
 */
function planRoute(places, { city = 'both', days = 1, type = 'cultural' } = {}) {
  const re = PLAN_WORDS[type] || PLAN_WORDS.cultural;
  const count = Math.max(1, Math.min(7, Math.floor(Number(days)) || 1));
  const cities = city === 'both' ? ['xankendi', 'susa'] : [city];
  const score = s => (re.test(az(s.it.name.AZ)) ? 1000 : 0) + Math.min(999, String((s.it.desc || {}).AZ || '').length / 2);

  const pool = {};
  for (const c of cities) {
    pool[c] = {
      sights: [...withCat(places, 'parks_' + c), ...withCat(places, 'landmarks_' + c)].sort((a, b) => score(b) - score(a)),
      food: withCat(places, 'restaurants_' + c),
      hotel: [...withCat(places, 'guesthouses_' + c), ...withCat(places, 'hotels_' + c)],
      used: 0
    };
  }

  const plan = [];
  for (let i = 0; i < count; i++) {
    const c = cities[cities.length > 1 && i >= Math.ceil(count / 2) ? 1 : 0];
    const p = pool[c];
    const day = p.used++;
    const meal = offset => (p.food.length ? p.food[(day * 2 + offset) % p.food.length] : null);
    const noon = meal(0), evening = meal(1);
    const stops = [
      ['morning', p.sights.shift()],
      ['noon', noon],
      ['afternoon', p.sights.shift()],
      ['evening', p.sights.shift()],
      ['dinner', evening === noon ? null : evening],
      ['night', p.hotel[0]]
    ].filter(([, s]) => s).map(([slot, { catKey, it }]) => ({
      slot, catKey, id: it.id, name: it.name, short: it.short || null, img: it.img || '', lat: it.lat ?? null, lng: it.lng ?? null
    }));
    if (stops.some(s => s.slot !== 'night')) plan.push({ day: plan.length + 1, city: c, stops });
  }
  return plan;
}

module.exports = { planRoute, PLAN_WORDS };
