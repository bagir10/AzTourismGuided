const router = require('express').Router();
const db = require('../db');
const A = require('../auth');
const { NO_PASSWORD, signInWithGoogle, removeOAuth } = require('../services/oauth');
const { fail, uid, safeName, str, email, password } = require('../utils');

const pub = u => ({ name: u.name, email: u.email, phone: u.phone || '', ...(u.role === 'admin' ? { role: 'admin' } : {}) });
const limit = A.limiter(20, 15);
const update = (id, values) => db.run(db.from('users').update(values).eq('id', id));

router.post('/register', limit, async (req, res) => {
  const b = req.body || {};
  const name = safeName(b.name, { max: 100, required: true, name: 'Ad' }), mail = email(b.email), pass = password(b.password);
  const u = { id: uid('u'), name, email: mail, phone: '', pass_hash: await A.hashPassword(pass), created: Date.now(), last_login: Date.now() };
  try { await db.run(db.from('users').insert(u)); }
  catch (e) { if (db.isDuplicate(e)) fail(409, 'EMAIL_EXISTS', 'Bu e-poçt artıq qeydiyyatdadır'); throw e; }
  res.status(201).json({ token: await A.createSession('user', u.id), user: pub(u) });
});

router.post('/login', limit, async (req, res) => {
  const b = req.body || {};
  const u = await db.one(db.from('users').select('*').eq('email', str(b.email, { max: 200 }).toLowerCase()));
  if (!u) fail(404, 'NOT_FOUND', 'Hesab tapılmadı');
  if (u.blocked) fail(403, 'BLOCKED', 'Hesab bloklanıb');
  if (!(await A.checkPassword(b.password, u.pass_hash))) fail(401, 'WRONG_PASSWORD', 'Parol yanlışdır');
  await update(u.id, { last_login: Date.now() });
  res.json({ token: await A.createSession('user', u.id), user: pub(u) });
});

router.post('/oauth', limit, async (req, res) => {
  const u = await signInWithGoogle((req.body || {}).accessToken);
  res.json({ token: await A.createSession('user', u.id), user: pub(u) });
});

router.post('/logout', async (req, res) => { await A.destroySession(req); res.json({}); });

router.get('/me', A.requireUser, (req, res) => res.json(pub(req.user)));

router.patch('/me', A.requireUser, async (req, res) => {
  const b = req.body || {}, u = req.user;
  if (b.name !== undefined) u.name = safeName(b.name, { max: 100, required: true, name: 'Ad' });
  if (b.phone !== undefined) u.phone = str(b.phone, { max: 30 });
  await update(u.id, { name: u.name, phone: u.phone });
  res.json(pub(u));
});

router.delete('/me', A.requireUser, async (req, res) => {
  if (req.user.role === 'admin') fail(403, 'FORBIDDEN', 'Admin hesabı saytdan silinə bilməz');
  await removeOAuth(req.user.id);
  // Sessiyalar, sevimlilər və rəylər foreign key ilə birlikdə silinir
  await db.run(db.from('users').delete().eq('id', req.user.id));
  res.json({});
});

router.post('/password', A.requireUser, limit, async (req, res) => {
  const b = req.body || {};
  const next = password(b.newPassword);
  // Google ilə yaradılmış hesabın köhnə parolu yoxdur
  if (req.user.pass_hash !== NO_PASSWORD && !(await A.checkPassword(b.oldPassword, req.user.pass_hash))) fail(400, 'WRONG_PASSWORD', 'Hazırkı parol yanlışdır');
  await update(req.user.id, { pass_hash: await A.hashPassword(next) });
  await A.destroyAll('user', req.user.id, req);
  res.json({});
});

module.exports = router;
