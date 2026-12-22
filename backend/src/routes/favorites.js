const router = require('express').Router();
const db = require('../db');
const A = require('../auth');
const { invalid } = require('../utils');

const list = async id => (await db.all(() => db.from('favorites').select('key').eq('user_id', id).order('created').order('seq'))).map(r => r.key);

// Qonaq üçün boş siyahı
router.get('/', A.optionalUser, async (req, res) => res.json(req.user ? await list(req.user.id) : []));
router.post('/toggle', A.requireUser, async (req, res) => {
  const key = (req.body || {}).key;
  if (typeof key !== 'string' || !/^[\w-]{1,60}\|[\w-]{1,120}$/.test(key)) invalid('key formatı: "kat|id"');
  const removed = await db.run(db.from('favorites').delete().eq('user_id', req.user.id).eq('key', key).select('key'));
  if (!removed.length) await db.run(db.from('favorites').upsert({ user_id: req.user.id, key, created: Date.now() }, { onConflict: 'user_id,key', ignoreDuplicates: true }));
  res.json(await list(req.user.id));
});
module.exports = router;
