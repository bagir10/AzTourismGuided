// Təcili əlaqə məlumatı və SOS qeydi.
// DİQQƏT: POST /sos xilasetmə xidmətlərinə zəng ETMİR, yalnız admin panel üçün qeyd yaradır.
const router = require('express').Router();
const db = require('../db');
const A = require('../auth');
const U = require('../utils');
const { notify } = require('../services/notify');

const NOTICE = {
  AZ: 'Bu müraciət xilasetmə xidmətlərinə avtomatik ötürülmür. Təcili halda dərhal 112-yə zəng edin (mina və şübhəli əşya: 805).',
  ENG: 'This report is NOT forwarded to emergency services. In an emergency call 112 now (mines and suspicious objects: 805).',
  RU: 'Это сообщение НЕ передаётся экстренным службам. В экстренном случае немедленно звоните 112 (мины и подозрительные предметы: 805).'
};

router.get('/', async (req, res) => {
  // Baza əlçatan olmasa da təcili nömrə qaytarılır
  let s = {};
  try { s = (await db.one(db.from('settings').select('value').eq('key', 'safety')))?.value || {}; }
  catch (e) { console.error(e.message); }
  res.json({ emergency: '112', updated: s.updated || null, contacts: s.contacts || [], steps: s.steps || null, note: s.note || null });
});

router.post('/', A.limiter(10, 10), A.optionalUser, async (req, res) => {
  const b = req.body || {}, l = U.lang(b.lang);
  const report = {
    id: U.uid('sos'), createdAt: Date.now(), userEmail: req.user ? req.user.email : null, lang: l,
    lat: U.optNum(b.lat, { min: -90, max: 90, name: 'lat' }), lng: U.optNum(b.lng, { min: -180, max: 180, name: 'lng' }),
    message: U.str(b.message, { max: 1000 }), contact: U.str(b.contact, { max: 200 })
  };
  await db.run(db.from('sos_reports').insert({ id: report.id, created: report.createdAt, status: 'open', data: report }));
  await notify('admin', 'sos.new', report);
  res.status(201).json({ id: report.id, emergency: '112', notice: NOTICE[l] });
});

module.exports = router;
