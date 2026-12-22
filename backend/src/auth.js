// Sessiya tokenləri: brauzerdə təsadüfi token, bazada yalnız onun SHA-256 heşi saxlanılır
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const db = require('./db');
const { fail } = require('./utils');

const TTL = 30 * 24 * 3600e3;
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const bearer = req => (/^Bearer\s+(\S+)$/i.exec(req.get('authorization') || '') || [])[1] || null;

async function createSession(kind, subject) {
  const token = crypto.randomBytes(32).toString('base64url');
  await db.run(db.from('sessions').delete().lt('expires', Date.now()));
  await db.run(db.from('sessions').insert({ token_hash: sha(token), kind, subject, expires: Date.now() + TTL }));
  return token;
}
async function destroySession(req) {
  const t = bearer(req);
  if (t) await db.run(db.from('sessions').delete().eq('token_hash', sha(t)));
}
async function destroyAll(kind, subject, exceptReq) {
  const keep = exceptReq && bearer(exceptReq) ? sha(bearer(exceptReq)) : '';
  await db.run(db.from('sessions').delete().eq('kind', kind).eq('subject', subject).neq('token_hash', keep));
}
async function session(req, kind) {
  const t = bearer(req);
  if (!t) return null;
  return db.one(db.from('sessions').select('subject').eq('token_hash', sha(t)).eq('kind', kind).gt('expires', Date.now()));
}

async function currentUser(req) {
  const s = await session(req, 'user');
  const u = s && await db.one(db.from('users').select('*').eq('id', s.subject));
  return u && !u.blocked ? u : null;
}
async function currentBiz(req) {
  const s = await session(req, 'biz');
  return s ? db.one(db.from('businesses').select('*').eq('id', s.subject)) : null;
}
const optionalUser = async (req, res, next) => { req.user = await currentUser(req); next(); };
async function requireUser(req, res, next) {
  req.user = await currentUser(req);
  if (!req.user) fail(401, 'UNAUTHORIZED', 'Daxil olun');
  next();
}
async function requireAdmin(req, res, next) {
  req.user = await currentUser(req);
  if (!req.user) fail(401, 'UNAUTHORIZED', 'Daxil olun');
  if (req.user.role !== 'admin') fail(403, 'FORBIDDEN', 'Yalnız admin');
  next();
}
async function requireBiz(req, res, next) {
  const b = await currentBiz(req);
  if (!b) fail(401, 'UNAUTHORIZED', 'Biznes hesabına daxil olun');
  if (b.status === 'blocked') fail(403, 'BLOCKED', 'Hesab bloklanıb');
  req.biz = b;
  next();
}

const hashPassword = p => bcrypt.hash(p, 11);
const checkPassword = (p, h) => bcrypt.compare(String(p || ''), h);

const limiter = (limit, minutes) => rateLimit({
  windowMs: minutes * 60e3, limit, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Çox sayda sorğu. Bir az sonra yenidən cəhd edin.' } }
});

module.exports = { createSession, destroySession, destroyAll, currentUser, optionalUser, requireUser, requireAdmin, requireBiz, hashPassword, checkPassword, limiter };
