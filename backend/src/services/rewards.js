// Coin sistemi: check-in, seriya, nişanlar, mağaza, kuponlar. Bütün yoxlamalar buradadır:
// məkanın koordinatı və adı serverin öz bazasından götürülür, brauzerin göndərdiyi yox.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const config = require('../config');
const db = require('../db');
const U = require('../utils');
const { REWARDS, BADGES, SHOP } = require('../rules');
const { findPlace, findBusiness } = require('./catalog');

const DAY = 864e5, PLACE = /^(landmarks|parks|restaurants|hotels|guesthouses)_(susa|xankendi)$/;
const BIZ_CAT = { hotel: 'hotels', guesthouse: 'guesthouses', restaurant: 'restaurants' };

// Bazada koordinatı olmayan məkanlar üçün saytın OpenStreetMap siyahısı (js/geo-data.js)
let geoCache = null;
function geo(key) {
  if (!geoCache) {
    try {
      const ctx = vm.createContext({});
      vm.runInContext(fs.readFileSync(path.join(config.frontendDir, 'js', 'geo-data.js'), 'utf8') + ';this.out = PLACE_GEO;', ctx);
      geoCache = ctx.out;
    } catch (e) { console.warn('js/geo-data.js oxunmadı, yalnız bazadakı koordinatlar işləyəcək:', e.message); geoCache = {}; }
  }
  return Object.hasOwn(geoCache, key) ? { lat: geoCache[key][0], lng: geoCache[key][1] } : null;
}
const point = o => (o && o.lat && o.lng ? { lat: Number(o.lat), lng: Number(o.lng) } : null);
function distance(a, b) {
  const r = x => x * Math.PI / 180, dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

// ---- Hesablamalar ----
function streakEndingAt(days, t) { let n = 0; while (days.has(U.dayBaku(t))) { n++; t -= DAY; } return n; }
function badgesOf(checkins, ledger) {
  const keys = new Set(checkins.map(c => c.place_key)), out = [];
  BADGES.forEach(b => { if (b.places && b.places.some(k => keys.has(k))) out.push(b.id); });
  let best = 0, run = 0, prev = 0;
  [...new Set(checkins.map(c => c.day))].sort().forEach(d => { const t = Date.parse(d); run = t - prev === DAY ? run + 1 : 1; best = Math.max(best, run); prev = t; });
  if (best >= REWARDS.streakDays) out.push('xaribulbul');
  if (checkins.length >= 10 || ledger.some(x => x.reason === 'shop:b-at')) out.push('at');
  return out;
}

// ---- Oxunma ----
const checkinsOf = userId => db.all(() => db.from('checkins').select('*').eq('user_id', userId).eq('revoked', false).order('at', { ascending: false }).order('id'));
const ledgerOf = userId => db.all(() => db.from('coin_ledger').select('*').eq('user_id', userId).order('n', { ascending: false }));
const balanceOf = ledger => ledger.reduce((s, x) => s + x.amount, 0);
const checkinView = c => ({ id: c.id, placeKey: c.place_key, placeName: c.place_name, bizId: c.biz_id, at: c.at, method: c.method, accuracy: c.accuracy, dist: c.dist, coins: c.coins, bonus: c.bonus, revoked: c.revoked });
const couponView = c => ({ code: c.code, itemId: c.item_id, scope: c.scope, percent: c.percent, createdAt: c.created, expiresAt: c.expires, usedAt: c.used_at, usedByName: c.used_by_name });

async function mine(user) {
  const [checkins, ledger, coupons] = await Promise.all([checkinsOf(user.id), ledgerOf(user.id),
    db.all(() => db.from('coupons').select('*').eq('user_id', user.id).order('created', { ascending: false }).order('code'))]);
  const days = new Set(checkins.map(c => c.day)), now = Date.now(), today = U.dayBaku(now);
  return {
    balance: balanceOf(ledger), ledger: ledger.map(x => ({ id: x.id, amount: x.amount, reason: x.reason, note: x.note, at: x.at })),
    checkins: checkins.map(checkinView), streak: streakEndingAt(days, days.has(today) ? now : now - DAY),
    placesToday: checkins.filter(c => c.day === today).length, badges: badgesOf(checkins, ledger), coupons: coupons.map(couponView)
  };
}

// Coin yalnız bu funksiya ilə dəyişir. check(ledger) hər cəhddə təzə balansla yoxlanılır;
// (user_id, n) unikal olduğu üçün paralel sorğulardan yalnız biri yaza bilir, digəri yenidən yoxlayır.
async function addCoins(userId, amount, reason, note, check = () => {}) {
  for (let i = 0; i < 12; i++) {
    const ledger = await ledgerOf(userId);
    check(ledger);
    const row = { id: U.uid('cn'), user_id: userId, n: ledger.length ? ledger[0].n + 1 : 1, amount, reason, note: String(note || '').slice(0, 200), at: Date.now() };
    try { await db.run(db.from('coin_ledger').insert(row)); return row; }
    catch (e) { if (!db.isDuplicate(e)) throw e; }
  }
  return U.fail(409, 'CONFLICT', 'Yenidən cəhd edin');
}

// ---- Check-in ----
const sameToken = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y); };
async function resolveTarget(d) {
  if (d.method === 'qr') {
    const b = await findBusiness(U.str(d.bizId, { max: 120 }));
    if (!b || b.status !== 'approved' || !BIZ_CAT[b.type] || !sameToken(b.qr_token, d.token)) U.fail(400, 'BAD_QR', 'QR kod etibarsızdır');
    return { key: `${BIZ_CAT[b.type]}_${b.data.city}|${b.id}`, name: b.data.name, bizId: b.id, at: point(b.data) };
  }
  const [cat, id] = U.str(d.placeKey, { max: 200 }).split('|');
  if (!PLACE.test(cat) || !id) U.invalid('Məkan düzgün deyil');
  const p = await findPlace(cat, id);
  if (p) return { key: `${cat}|${id}`, name: p.name.AZ, bizId: null, at: point(p) || geo(`${cat}|${id}`) };
  const b = await findBusiness(id);
  if (!b || b.status !== 'approved' || `${BIZ_CAT[b.type]}_${b.data.city}` !== cat) U.notFound();
  return { key: `${cat}|${id}`, name: b.data.name, bizId: b.id, at: point(b.data) };
}

async function checkIn(user, d) {
  const method = U.oneOf(d.method, ['gps', 'photo', 'qr'], 'method');
  const target = await resolveTarget({ ...d, method });
  const now = Date.now(), today = U.dayBaku(now);
  if (method === 'photo') {
    const taken = Number(d.photoTakenAt) || 0;
    if (now - taken > REWARDS.photoMaxAgeMin * 60e3 || taken - now > 5 * 60e3) U.fail(400, 'OLD_PHOTO', 'Şəkil indi çəkilməlidir');
  }
  if (!target.at && method !== 'qr') U.fail(409, 'NO_COORDS', 'Bu məkanın koordinatı yoxdur');
  const lat = U.optNum(d.lat, { min: -90, max: 90, name: 'lat' }), lng = U.optNum(d.lng, { min: -180, max: 180, name: 'lng' });
  const me = lat === null || lng === null ? null : { lat, lng };
  const accuracy = me ? Math.round(U.num(d.accuracy, { min: 0, max: 1e7, name: 'accuracy' })) : null;
  let dist = null;
  if (target.at) {
    if (!me) U.fail(400, 'NO_GPS', 'Yerləşmə məlumatı yoxdur');
    if (accuracy > REWARDS.maxAccuracyM) U.fail(400, 'GPS_WEAK', 'GPS dəqiqliyi zəifdir');
    dist = Math.round(distance(target.at, me));
    if (dist > REWARDS.radiusM + Math.min(accuracy, 50)) U.fail(400, 'TOO_FAR', 'Məkandan uzaqdasınız', { dist });
  }

  for (let i = 0; i < 5; i++) {
    const before = await checkinsOf(user.id), todays = before.filter(c => c.day === today);
    if (todays.some(c => c.place_key === target.key)) U.fail(409, 'ALREADY_TODAY', 'Bu gün burada artıq check-in etmisiniz');
    const used = new Set(todays.map(c => c.n));
    let n = 1; while (used.has(n)) n++;
    if (n > REWARDS.dailyLimit) U.fail(429, 'DAILY_LIMIT', 'Günlük limit dolub');
    const last = me && before.find(c => c.lat !== null && c.lng !== null);
    if (last) {
      const km = distance(last, me) / 1000, h = Math.max((now - last.at) / 36e5, 1 / 3600);
      if (km > 2 && km / h > REWARDS.maxSpeedKmh) U.fail(400, 'TOO_FAST', 'Yerdəyişmə həddindən artıq sürətlidir');
    }
    // Bonus: ardıcıl gün seriyası (günün ilk check-in-i) və ya bir gündə N-ci fərqli məkan → 2x
    const streak = streakEndingAt(new Set(before.map(c => c.day)).add(today), now);
    const bonus = !todays.length && streak % REWARDS.streakDays === 0 ? 'streak' : todays.length + 1 === REWARDS.placesPerDay ? 'places' : null;
    const row = { id: U.uid('ci'), user_id: user.id, place_key: target.key, place_name: target.name, biz_id: target.bizId, at: now, day: today, n, method, lat, lng, accuracy, dist,
      coins: REWARDS.checkinCoins * (bonus ? 2 : 1), bonus, revoked: false };
    try { await db.run(db.from('checkins').insert(row)); }
    catch (e) { if (db.isDuplicate(e)) continue; throw e; } // paralel check-in: şərtlər yenidən yoxlanılır
    try { await addCoins(user.id, row.coins, 'checkin', target.name); }
    catch (e) { await db.run(db.from('checkins').delete().eq('id', row.id)); throw e; }
    const ledger = await ledgerOf(user.id), had = badgesOf(before, ledger);
    return { checkin: checkinView(row), coins: row.coins, bonus, streak, newBadges: badgesOf([row, ...before], ledger).filter(b => !had.includes(b)) };
  }
  return U.fail(409, 'CONFLICT', 'Yenidən cəhd edin');
}

// ---- Mağaza ----
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const part = () => Array.from({ length: 4 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('');
async function redeem(user, itemId) {
  const it = SHOP.find(x => x.id === itemId);
  if (!it || it.available === false) U.fail(409, 'NOT_AVAILABLE', 'Bu hədiyyə hazırda əlçatan deyil');
  const checkins = it.kind === 'badge' ? await checkinsOf(user.id) : [];
  const spent = await addCoins(user.id, -it.cost, 'shop:' + it.id, it.name, ledger => {
    if (it.kind === 'badge' && badgesOf(checkins, ledger).includes(it.badge)) U.fail(409, 'HAVE_IT', 'Bu fiqur sizdə var');
    if (balanceOf(ledger) < it.cost) U.fail(409, 'NOT_ENOUGH', 'Coin kifayət etmir');
  });
  if (it.kind !== 'coupon') return { ok: true };
  const now = Date.now();
  const row = { code: `AZT-${part()}-${part()}`, user_id: user.id, item_id: it.id, scope: it.scope, percent: it.percent, created: now, expires: now + REWARDS.couponDays * DAY };
  try { await db.run(db.from('coupons').insert(row)); }
  catch (e) { await db.run(db.from('coin_ledger').delete().eq('id', spent.id)); throw e; }
  return { coupon: couponView({ ...row, used_at: null, used_by_name: '' }) };
}

// ---- Biznes ----
async function qr(biz, regenerate) {
  if (!BIZ_CAT[biz.type]) U.fail(403, 'FORBIDDEN', 'QR check-in yalnız otel, qonaq evi və restoran üçündür');
  let token = biz.qr_token;
  if (!token || regenerate) {
    token = crypto.randomBytes(12).toString('base64url');
    await db.run(db.from('businesses').update({ qr_token: token }).eq('id', biz.id));
  }
  return { bizId: biz.id, token };
}
async function coupon(biz, code, use) {
  if (biz.status !== 'approved' || !BIZ_CAT[biz.type]) U.fail(403, 'FORBIDDEN', 'Kuponu yalnız təsdiqlənmiş otel, qonaq evi və restoran yoxlaya bilər');
  const find = () => db.one(db.from('coupons').select('*').eq('code', U.str(code, { max: 40 }).toUpperCase()));
  let c = (await find()) || U.notFound();
  const scopeOk = c.scope === 'restaurant' ? biz.type === 'restaurant' : biz.type !== 'restaurant';
  let state = c.used_at ? 'used' : c.expires < Date.now() ? 'expired' : scopeOk ? 'valid' : 'scope';
  if (use && state === 'valid') {
    // Eyni kupon iki dəfə bağlana bilməz: yalnız istifadə olunmamış sətir dəyişir
    const done = await db.run(db.from('coupons').update({ used_at: Date.now(), used_by: biz.id, used_by_name: biz.data.name }).eq('code', c.code).is('used_at', null).select('code'));
    state = done.length ? 'used_now' : 'used';
    c = await find();
  }
  const owner = await db.one(db.from('users').select('name').eq('id', c.user_id));
  return { coupon: { ...couponView(c), userName: owner ? owner.name : '' }, state };
}

// ---- Admin ----
async function withUsers(rows, view) {
  const users = new Map((await db.byIds('users', 'id', rows.map(r => r.user_id), 'id,name,email')).map(u => [u.id, u]));
  return rows.map(r => { const u = users.get(r.user_id) || { name: '', email: '' }; return { ...view(r), userName: u.name, email: u.email }; });
}
const adminCheckins = async () => withUsers(await db.optional(db.all(() => db.from('checkins').select('*').order('at', { ascending: false }).order('id')), []), checkinView);
const adminCoupons = async () => withUsers(await db.optional(db.all(() => db.from('coupons').select('*').order('created', { ascending: false }).order('code')), []), couponView);
async function revoke(id) {
  const [c] = await db.run(db.from('checkins').update({ revoked: true }).eq('id', id).eq('revoked', false).select('*'));
  if (!c) return (await db.one(db.from('checkins').select('id').eq('id', id))) ? {} : U.notFound();
  try { await addCoins(c.user_id, -c.coins, 'revoked', c.place_name); }
  catch (e) { await db.run(db.from('checkins').update({ revoked: false }).eq('id', id)); throw e; }
  return {};
}

module.exports = { mine, checkIn, redeem, qr, coupon, adminCheckins, adminCoupons, revoke };
