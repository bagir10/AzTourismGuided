// npm test — yaddaşdakı PostgreSQL-də əsas axınlar (real Supabase-ə toxunmur)
const os = require('os');
const path = require('path');
const fs = require('fs');
Object.assign(process.env, {
  SUPABASE_URL: '', SUPABASE_SECRET_KEY: '', NODE_ENV: 'test', PAYMENT_PROVIDER: 'mock', PAYMENT_WEBHOOK_SECRET: 'test-secret', SEED_DEMO: 'true',
  ADMIN_EMAIL: 'admin@azturizm.az', ADMIN_PASSWORD: 'admin-test-123', PUBLIC_URL: 'http://localhost:3000',
  UPLOAD_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'azt-')), DIFY_API_KEY: '', NOTIFY_WEBHOOK_URL: '', CORS_ORIGINS: 'http://localhost:5500', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test'
});
const test = require('node:test');
const assert = require('node:assert');
const fakeSupabase = require('./fake-supabase');
const db = require('../src/db');
const seed = require('../seed/seed');
const app = require('../src/app');

let base, server, fake;
test.before(async () => {
  fake = await fakeSupabase();
  db.useClient(fake);
  const log = console.log; console.log = () => {};
  await seed();
  await seed(); // təkrar seed heç nəyi ikiləşdirmir
  console.log = log;
  await new Promise(res => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; res(); }); });
});
test.after(async () => { server.close(); await fake.pg.close(); });

async function call(method, url, body, token) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const r = await fetch(base + url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, redirect: 'manual' });
  const text = await r.text();
  let data = text;
  try { data = JSON.parse(text); } catch {}
  return { status: r.status, data, headers: r.headers };
}
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const contact = { name: 'Test', phone: '+994501112233', email: 't@t.az' };
let user, other, admin, biz;

test('auth: qeydiyyat, giriş, xəta kodları', async () => {
  const r = await call('POST', '/v1/auth/register', { name: 'Test', email: 'T@t.az', password: 'secret1' });
  assert.equal(r.status, 201); user = r.data.token;
  assert.deepEqual(r.data.user, { name: 'Test', email: 't@t.az', phone: '' });
  assert.equal((await call('POST', '/v1/auth/register', { name: 'x', email: 't@t.az', password: 'secret1' })).data.error.code, 'EMAIL_EXISTS');
  assert.equal((await call('POST', '/v1/auth/login', { email: 'no@t.az', password: 'secret1' })).data.error.code, 'NOT_FOUND');
  assert.equal((await call('POST', '/v1/auth/login', { email: 't@t.az', password: 'bad' })).data.error.code, 'WRONG_PASSWORD');
  other = (await call('POST', '/v1/auth/register', { name: 'B', email: 'b@t.az', password: 'secret1' })).data.token;
  admin = (await call('POST', '/v1/auth/login', { email: 'admin@azturizm.az', password: 'admin-test-123' })).data.token;
  assert.equal((await call('GET', '/v1/admin/bookings', undefined, user)).status, 403);
  assert.equal((await call('GET', '/v1/auth/me')).status, 401);
});

test('rezerv → təsdiq → ödəniş', async () => {
  const item = { place: { catKey: 'hotels_susa', id: (await call('GET', '/v1/places')).data.hotels_susa[0].id }, date: day(3), dateTo: day(5), guests: 2 };
  assert.equal((await call('POST', '/v1/bookings', { items: [{ ...item, dateTo: day(3) }], contact, paymentMethod: 'online' }, user)).status, 400);
  const made = await call('POST', '/v1/bookings', { items: [item], contact, paymentMethod: 'online', lang: 'AZ' }, user);
  assert.equal(made.status, 201);
  const id = made.data[0].id;
  assert.equal((await call('GET', `/v1/bookings/${id}`, undefined, other)).status, 404);
  assert.equal((await call('POST', `/v1/admin/bookings/${id}/confirm`, { amount: 120 }, admin)).data.status, 'confirmed');
  assert.equal((await call('POST', `/v1/bookings/${id}/pay`, { returnUrl: 'https://evil.example/' }, user)).status, 400);
  const pay = await call('POST', `/v1/bookings/${id}/pay`, { returnUrl: 'http://localhost:3000/' }, user);
  const session = new URL(pay.data.paymentUrl).pathname;
  assert.equal((await call('POST', '/v1/payments/webhook', { bookingId: id, status: 'success', amount: 120 })).status, 401);
  const done = await fetch(base + session, { method: 'POST', body: new URLSearchParams({ result: 'success' }), redirect: 'manual' });
  assert.equal(done.status, 303);
  assert.match(done.headers.get('location'), /payment=success&booking=/);
  assert.equal((await call('GET', `/v1/bookings/${id}`, undefined, user)).data.status, 'paid');
  assert.equal((await call('POST', `/v1/bookings/${id}/cancel`, undefined, user)).data.error.code, 'NOT_CANCELLABLE');
});

test('biznes, tur, fərdi sorğu və təklif', async () => {
  biz = (await call('POST', '/v1/biz/login', { email: 'susa@demo.az', password: 'demo123' })).data;
  assert.equal((await call('GET', '/v1/biz/me', undefined, user)).status, 401);
  assert.ok((await call('GET', '/v1/tours')).data.length >= 4);
  const png = 'data:image/png;base64,' + Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').toString('base64');
  const upd = await call('PATCH', '/v1/biz/me', { cover: png }, biz.token);
  assert.match(upd.data.cover, /^http:\/\/localhost:3000\/uploads\/.+\.png$/);
  const req = await call('POST', '/v1/trip-requests', { city: 'susa', dateFrom: day(7), dateTo: day(9), people: 2, stay: 'hotel', contact, lang: 'AZ' }, user);
  assert.equal(req.data.sentTo.length, 3);
  const seen = (await call('GET', '/v1/biz/trip-requests', undefined, biz.token)).data[0];
  assert.equal(seen.contact.phone, '');
  await call('POST', `/v1/biz/trip-requests/${req.data.id}/offer`, { price: 300, desc: 'x', includes: ['Bələdçi'] }, biz.token);
  const offer = (await call('GET', '/v1/trip-requests/my', undefined, user)).data[0].offers[0];
  const acc = await call('POST', `/v1/trip-requests/${req.data.id}/offers/${offer.id}/accept`, undefined, user);
  assert.equal(acc.data.booking.payment.amount, 300);
  assert.equal((await call('GET', '/v1/biz/trip-requests', undefined, biz.token)).data[0].contact.phone, contact.phone);
  assert.equal((await call('GET', '/v1/biz/bookings', undefined, biz.token)).data.length, 1);
});

test('açıq endpoint-lər, marşrut, AI, dəstək, SOS, abunə', async () => {
  assert.equal((await call('GET', '/v1/zones')).data.length, 12);
  assert.ok((await call('GET', '/v1/businesses')).data.every(b => !b.email && !b.passHash));
  const plan = await call('POST', '/v1/routes/plan', { city: 'both', days: 3 });
  assert.equal(plan.data.plan.length, 3);
  assert.equal((await call('POST', '/v1/ai/ask', { question: 'salam', lang: 'AZ' })).status, 503);
  assert.deepEqual((await call('GET', '/v1/favorites')).data, []);
  assert.deepEqual((await call('POST', '/v1/favorites/toggle', { key: 'tours|az-music' }, user)).data, ['tours|az-music']);
  const t = await call('POST', '/v1/support/tickets', { name: 'A', contact: 'a@a.az', message: 'kömək' }, user);
  assert.equal((await call('POST', `/v1/admin/support/tickets/${t.data.id}/reply`, { text: 'cavab' }, admin)).data.status, 'answered');
  assert.equal((await call('POST', '/v1/sos', { lat: 39.7, lng: 46.7 })).data.emergency, '112');
  assert.equal((await call('POST', '/v1/subscriptions', { email: 's@s.az' })).status, 201);
});

test('rəylər, söhbət jurnalı, admin məkan və istifadəçi əməliyyatları', async () => {
  const id = (await call('GET', '/v1/places')).data.restaurants_susa[0].id;
  const url = `/v1/places/${id}/reviews?cat=restaurants_susa`;
  assert.equal((await call('POST', url, { rating: 4, text: 'Yaxşı idi' }, user)).status, 201);
  assert.deepEqual((await call('GET', '/v1/reviews/summary')).data['restaurants_susa|' + id], { avg: 4, count: 1 });
  assert.equal((await call('GET', url, undefined, other)).data[0].mine, false);
  const all = (await call('GET', '/v1/admin/reviews', undefined, admin)).data;
  assert.equal(all[0].email, 't@t.az');
  assert.equal((await call('DELETE', '/v1/reviews/' + all[0].id, undefined, other)).status, 404);
  assert.equal((await call('DELETE', '/v1/reviews/' + all[0].id, undefined, admin)).status, 200);

  await call('POST', '/v1/support/messages', { chatId: 'chat1', role: 'user', text: 'salam' });
  assert.equal((await call('GET', '/v1/admin/support', undefined, admin)).data[0].messages[0].text, 'salam');
  await call('DELETE', '/v1/admin/support', undefined, admin);
  assert.deepEqual((await call('GET', '/v1/admin/support', undefined, admin)).data, []);

  const p = { catKey: 'parks_susa', id: 'yeni-park', name: { AZ: 'Yeni park' }, phones: ['+994 50 000 00 00'] };
  assert.equal((await call('POST', '/v1/admin/places', p, admin)).status, 201);
  const put = await call('PUT', '/v1/admin/places/yeni-park?cat=parks_susa', { hidden: true, phones: [] }, admin);
  assert.deepEqual(put.data.phones, []);
  assert.ok(!(await call('GET', '/v1/places')).data.parks_susa.some(x => x.id === 'yeni-park'));
  assert.equal((await call('DELETE', '/v1/admin/places/yeni-park?cat=parks_susa', undefined, admin)).status, 200);

  assert.equal((await call('DELETE', '/v1/admin/users/admin@azturizm.az', undefined, admin)).status, 403);
  assert.equal((await call('POST', '/v1/admin/users/b@t.az/block', { blocked: true }, admin)).data.blocked, true);
  assert.equal((await call('GET', '/v1/auth/me', undefined, other)).status, 401);
  assert.equal((await call('DELETE', '/v1/admin/users/b@t.az', undefined, admin)).status, 200);
});

test('paralel sorğular: təklif bir dəfə qəbul olunur, mesaj və təklif itmir', async () => {
  const r = (await call('POST', '/v1/trip-requests', { city: 'susa', dateFrom: day(7), dateTo: day(8), people: 2, contact }, user)).data;
  const logins = await Promise.all(['qarabag', 'susa', 'zefer'].map(n => call('POST', '/v1/biz/login', { email: n + '@demo.az', password: 'demo123' })));
  await Promise.all(logins.map((l, i) => call('POST', `/v1/biz/trip-requests/${r.id}/offer`, { price: 100 + i }, l.data.token)));
  const offers = (await call('GET', '/v1/trip-requests/my', undefined, user)).data.find(x => x.id === r.id).offers;
  assert.equal(offers.length, 3);
  const accepts = await Promise.all(offers.map(o => call('POST', `/v1/trip-requests/${r.id}/offers/${o.id}/accept`, undefined, user)));
  assert.deepEqual(accepts.map(a => a.status).sort(), [200, 409, 409]);
  assert.equal((await call('GET', '/v1/bookings/my', undefined, user)).data.filter(b => b.tripId === r.id).length, 1);

  await Promise.all([1, 2, 3, 4, 5].map(n => call('POST', '/v1/support/messages', { chatId: 'par', role: 'user', text: 'm' + n })));
  const chat = (await call('GET', '/v1/admin/support', undefined, admin)).data.find(c => c.id === 'par');
  assert.equal(chat.messages.length, 5);
});

test('Google girişi: yeni hesab, təhlükəsiz birləşdirmə, rədd halları', async () => {
  const google = (email, { method = 'oauth', verified = true, id = 'auth-' + email } = {}) => {
    const token = ['h', Buffer.from(JSON.stringify({ amr: [{ method }], sub: id, n: Math.random() })).toString('base64url'), 's'].join('.');
    const old = Object.values(fake.auth.users).find(u => u.id === id);
    fake.auth.users[token] = { id, email, app_metadata: (old && old.app_metadata) || {}, identities: [{ provider: 'google', identity_data: { email, email_verified: verified, full_name: 'Google User' } }] };
    return token;
  };
  const oauth = token => call('POST', '/v1/auth/oauth', { accessToken: token });

  const first = await oauth(google('yeni@gmail.com'));
  assert.deepEqual(first.data.user, { name: 'Google User', email: 'yeni@gmail.com', phone: '' });
  assert.equal((await call('GET', '/v1/auth/me', undefined, first.data.token)).status, 200);
  assert.equal((await call('POST', '/v1/favorites/toggle', { key: 'tours|az-music' }, first.data.token)).status, 200);
  assert.equal((await call('POST', '/v1/auth/login', { email: 'yeni@gmail.com', password: '!oauth' })).data.error.code, 'WRONG_PASSWORD');

  // Kimsə başqasının e-poçtu ilə əvvəlcədən hesab açıb
  const attacker = (await call('POST', '/v1/auth/register', { name: 'X', email: 'victim@gmail.com', password: 'attacker-1' })).data.token;
  const victim = (await oauth(google('victim@gmail.com'))).data.token;
  assert.ok(victim);
  assert.equal((await call('GET', '/v1/auth/me', undefined, attacker)).status, 401);
  assert.equal((await call('POST', '/v1/auth/login', { email: 'victim@gmail.com', password: 'attacker-1' })).status, 401);
  // Sahib parol təyin edir; növbəti Google girişi onu ləğv etmir
  assert.equal((await call('POST', '/v1/auth/password', { oldPassword: '', newPassword: 'menim-parolum' }, victim)).status, 200);
  await oauth(google('victim@gmail.com'));
  assert.equal((await call('POST', '/v1/auth/login', { email: 'victim@gmail.com', password: 'menim-parolum' })).status, 200);
  assert.equal((await call('GET', '/v1/auth/me', undefined, victim)).status, 200);

  assert.equal((await oauth('yalan.token.x')).status, 401);
  assert.equal((await oauth(google('a@gmail.com', { method: 'password' }))).status, 401);
  assert.equal((await oauth(google('b@gmail.com', { verified: false }))).status, 401);
  assert.equal((await oauth(google('admin@azturizm.az'))).data.error.code, 'ADMIN_PASSWORD');

  assert.equal((await call('DELETE', '/v1/auth/me', undefined, first.data.token)).status, 200);
  assert.ok(fake.auth.deleted.includes('auth-yeni@gmail.com'));
  assert.match((await call('GET', '/js/config.js')).data, /const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";/);
  assert.equal((await call('GET', '/js/google-auth.js')).status, 200);
});

test('yol yoldaşı: elan, müraciət, əlaqənin gizliliyi, moderasiya', async () => {
  const reg = async (name, email) => (await call('POST', '/v1/auth/register', { name, email, password: 'secret1' })).data.token;
  const [owner, guest, third] = [await reg('Aysel', 'aysel@t.az'), await reg('Murad', 'murad@t.az'), user]; // qeydiyyat limiti dolmasın deyə üçüncü hesab mövcuddur
  assert.ok(owner && guest);
  const post = { city: 'both', fromCity: 'Bakı', dateFrom: day(10), days: 3, people: 1, transport: 'car', budget: 'amount', budgetAmount: 250, note: 'Tarixi yerləri gəzirəm, 25.12.2026 - 28.12.2026 uyğundur', phone: '+994 50 111 22 33' };

  assert.equal((await call('POST', '/v1/buddies', post)).status, 401);
  assert.equal((await call('GET', '/v1/buddies/mine')).status, 401);
  for (const bad of [{ dateFrom: day(-3) }, { days: 0 }, { people: 11 }, { city: 'baki' }, { budgetAmount: '' }, { note: '' }, { phone: 'abc' }])
    assert.equal((await call('POST', '/v1/buddies', { ...post, ...bad }, owner)).status, 400, JSON.stringify(bad));
  for (const note of ['zəng edin 050 123 45 67', 'yazın: a@b.az', '+994(50)123-45-67'])
    assert.equal((await call('POST', '/v1/buddies', { ...post, note }, owner)).data.error.code, 'CONTACT_IN_TEXT', note);
  const made = await call('POST', '/v1/buddies', post, owner);
  assert.equal(made.status, 201);
  const id = made.data.id;

  // Açıq siyahıda əlaqə məlumatı və istifadəçi id-si yoxdur
  const open = await call('GET', '/v1/buddies');
  assert.equal(open.data.length, 1);
  assert.doesNotMatch(JSON.stringify(open.data), /aysel@t\.az|111 22 33|user_id|userId|phone|email/);
  assert.equal(open.data[0].author.name, 'Aysel');

  const ask = (token, body = { message: 'Mən də gəlmək istəyirəm', phone: '+994 55 444 55 66' }) => call('POST', `/v1/buddies/${id}/requests`, body, token);
  assert.equal((await ask()).status, 401);
  assert.equal((await ask(owner)).data.error.code, 'OWN_POST');
  assert.equal((await ask(guest, { message: 'nömrəm 0501234567' })).data.error.code, 'CONTACT_IN_TEXT');
  const r1 = (await ask(guest)).data, r2 = (await ask(third)).data;
  assert.equal((await ask(guest)).data.error.code, 'ALREADY');
  assert.equal((await call('GET', '/v1/buddies', undefined, guest)).data[0].myRequest, 'pending');

  // Qəbuldan əvvəl heç bir tərəf digərinin əlaqəsini görmür
  const mine = async t => (await call('GET', '/v1/buddies/mine', undefined, t)).data;
  assert.doesNotMatch(JSON.stringify(await mine(owner)), /murad@t\.az|444 55 66/);
  assert.doesNotMatch(JSON.stringify(await mine(guest)), /aysel@t\.az|111 22 33/);
  // Başqası cavab verə, elanı dəyişə və silə bilməz
  assert.equal((await call('POST', `/v1/buddies/requests/${r1.id}/accept`, undefined, guest)).status, 404);
  assert.equal((await call('PATCH', '/v1/buddies/' + id, { status: 'closed' }, guest)).status, 404);
  assert.equal((await call('DELETE', '/v1/buddies/' + id, undefined, guest)).status, 404);
  assert.equal((await call('DELETE', '/v1/buddies/requests/' + r1.id, undefined, third)).status, 404);

  assert.equal((await call('POST', `/v1/buddies/requests/${r1.id}/accept`, undefined, owner)).data.contact.email, 'murad@t.az');
  assert.deepEqual((await mine(guest)).requests[0].contact, { name: 'Aysel', email: 'aysel@t.az', phone: '+994 50 111 22 33' });
  assert.equal((await mine(third)).requests[0].contact, null);
  assert.equal((await call('POST', `/v1/buddies/requests/${r1.id}/decline`, undefined, owner)).data.error.code, 'NOT_PENDING');
  assert.equal((await call('POST', `/v1/buddies/requests/${r2.id}/accept`, undefined, owner)).data.error.code, 'FULL');
  assert.equal((await call('POST', `/v1/buddies/requests/${r2.id}/decline`, undefined, owner)).data.status, 'declined');
  assert.equal((await call('DELETE', '/v1/buddies/requests/' + r2.id, undefined, third)).status, 404);

  // Bağlı elan siyahıdan çıxır, yenidən açmaq olur
  await call('PATCH', '/v1/buddies/' + id, { status: 'closed' }, owner);
  assert.equal((await call('GET', '/v1/buddies')).data.length, 0);
  assert.equal((await call('PATCH', '/v1/buddies/' + id, { status: 'open' }, owner)).data.status, 'open');
  // Bloklanmış müəllifin elanı görünmür
  await call('POST', '/v1/admin/users/aysel@t.az/block', { blocked: true }, admin);
  assert.equal((await call('GET', '/v1/buddies')).data.length, 0);
  await call('POST', '/v1/admin/users/aysel@t.az/block', { blocked: false }, admin);

  assert.equal((await call('GET', '/v1/admin/buddies', undefined, guest)).status, 403);
  assert.equal((await call('DELETE', '/v1/admin/buddies/' + id, undefined, guest)).status, 403);
  const adm = (await call('GET', '/v1/admin/buddies', undefined, admin)).data[0];
  assert.equal(adm.author.email, 'aysel@t.az');
  assert.equal(adm.requestCount, 2);
  assert.equal((await call('DELETE', '/v1/admin/buddies/' + id, undefined, admin)).status, 200);
  assert.deepEqual((await mine(guest)).requests, []);

  // Hesab silinəndə elanı da silinir; anon açarı cədvəlləri oxuya bilmir
  await call('POST', '/v1/buddies', post, third);
  assert.equal((await call('DELETE', '/v1/auth/me', undefined, third)).status, 200);
  assert.equal((await call('GET', '/v1/buddies')).data.length, 0);
  await fake.pg.exec('set role anon');
  await assert.rejects(fake.pg.query('select * from public.buddy_posts'), /permission denied/);
  await fake.pg.exec('reset role');
});

test('bu gün: tədbirlər, yol xəbərləri, vaxtı keçənlər, iş saatı', async () => {
  const at = h => new Date(Date.now() + h * 3600e3).toISOString();
  const ev = { city: 'susa', type: 'concert', title: { AZ: 'Muğam', ENG: 'Mugham' }, startsAt: at(1), expiresAt: at(3), venue: 'Meydan', price: 0, source: 'Rəsmi elan' };
  const ra = { city: 'both', type: 'closed', title: { AZ: 'Yol bağlıdır' }, desc: { AZ: 'Təmir' }, expiresAt: at(5), source: 'DYP' };
  // Adi istifadəçi sessiyası birbaşa yaradılır (qeydiyyat limiti əvvəlki testlərdə dolur)
  const guest = await require('../src/auth').createSession('user', (await db.one(db.from('users').select('id').eq('email', 'murad@t.az'))).id);
  const post = (kind, b, t = admin) => call('POST', '/v1/admin/' + kind, b, t);
  assert.equal((await post('events', ev, null)).status, 401);
  assert.equal((await post('events', ev, guest)).status, 403);
  for (const bad of [{ title: { ENG: 'x' } }, { source: '' }, { type: 'ice' }, { city: 'baki' }, { expiresAt: at(0.5) }, { startsAt: '2026-12-24T18:00' }, { price: -1 }])
    assert.equal((await post('events', { ...ev, ...bad })).status, 400, JSON.stringify(bad));
  assert.equal((await post('road-alerts', { ...ra, type: 'concert' })).status, 400);
  assert.equal((await post('road-alerts', { ...ra, expiresAt: undefined })).status, 400);

  const e1 = (await post('events', ev)).data, r1 = await post('road-alerts', ra);
  assert.equal(r1.status, 201);
  assert.deepEqual([e1.price, e1.startsAt, e1.venue], [0, ev.startsAt, 'Meydan']);
  await post('events', { ...ev, startsAt: at(-5), expiresAt: at(-1), price: null });
  await post('road-alerts', { ...ra, expiresAt: at(-1) });
  // Sayta yalnız vaxtı keçməmişlər gedir, mənbə və yenilənmə vaxtı ilə
  const pub = (await call('GET', '/v1/today')).data;
  assert.deepEqual([pub.events.map(x => x.id), pub.alerts.map(x => x.id)], [[e1.id], [r1.data.id]]);
  assert.ok(pub.events[0].source && Date.parse(pub.events[0].updatedAt) && pub.alerts[0].source && Date.parse(pub.alerts[0].updatedAt));
  assert.equal((await call('GET', '/v1/admin/events', undefined, admin)).data.length, 2);

  const changed = await call('PUT', '/v1/admin/events/' + e1.id, { ...ev, title: { AZ: 'Yeni ad' }, price: 12.5 }, admin);
  assert.deepEqual([changed.data.title.AZ, changed.data.price, changed.data.createdAt], ['Yeni ad', 12.5, e1.createdAt]);
  assert.equal((await call('PUT', '/v1/admin/events/yoxdur', ev, admin)).status, 404);
  assert.equal((await call('DELETE', '/v1/admin/events/expired', undefined, guest)).status, 403);
  for (const kind of ['events', 'road-alerts']) {
    assert.equal((await call('DELETE', `/v1/admin/${kind}/expired`, undefined, admin)).data.deleted, 1);
    assert.equal((await call('GET', '/v1/admin/' + kind, undefined, admin)).data.length, 1);
  }
  await call('DELETE', '/v1/admin/events/' + e1.id, undefined, admin);
  assert.deepEqual((await call('GET', '/v1/today')).data.events, []);
  await fake.pg.exec('set role anon');
  await assert.rejects(fake.pg.query('select * from public.daily_events'), /permission denied/);
  await fake.pg.exec('reset role');

  // Məkanın iş saatı: yazılır, səhv format rədd olunur, null ilə silinir
  const p = (await call('GET', '/v1/places')).data.restaurants_susa[0], url = `/v1/admin/places/${p.id}?cat=restaurants_susa`;
  const week = ['', '09:00-18:00', '09:00-18:00', '09:00-18:00', '10:00-02:00', '00:00-24:00', ''];
  assert.deepEqual((await call('PUT', url, { hours: week }, admin)).data.hours, week);
  assert.deepEqual((await call('GET', '/v1/places')).data.restaurants_susa[0].hours, week);
  for (const bad of [['09:00-18:00'], Array(7).fill('9-18'), Array(7).fill('25:00-26:00')]) assert.equal((await call('PUT', url, { hours: bad }, admin)).status, 400);
  assert.equal((await call('PUT', url, { hours: null }, admin)).data.hours, null);
});

test('bu gün: iş saatı və hava məsləhəti (js/today.js)', () => {
  const vm = require('node:vm'), ctx = vm.createContext({ now: 0 });
  // Səhifənin qlobalları: lüğət açarın özünü qaytarır, "indi" isə testdən verilir
  vm.runInContext('Date = class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } };'
    + 'const T = () => new Proxy({}, { get: (_, k) => k }), fmt = s => s;', ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'today.js'), 'utf8'), ctx);
  const at = s => { ctx.now = new Date(s).getTime(); };
  const open = (hours, time) => { at('2026-05-20T' + time); const r = ctx.openState(hours); return r && r.open; };
  assert.equal(open('09:00-18:00', '08:59'), false);
  assert.equal(open('09:00-18:00', '09:00'), true);
  assert.equal(open('09:00-18:00', '18:00'), false);
  assert.equal(open('10:00-02:00', '01:30'), true); // gecəyarısından keçir
  assert.equal(open('10:00-02:00', '02:00'), false);
  assert.equal(open('24/7', '04:00'), true);
  for (const bad of [null, '', 'hər gün']) assert.equal(open(bad, '12:00'), null);

  const advice = ({ temp = () => 20, prob = 0, code = 0, wind = 5 } = {}) => {
    at('2026-05-20T10:00');
    const hours = Array.from({ length: 24 }, (_, h) => h);
    const w = { current: { temperature_2m: temp(10), weather_code: code, wind_speed_10m: wind },
      hourly: { time: hours.map(h => `2026-05-20T${String(h).padStart(2, '0')}:00`), temperature_2m: hours.map(temp), precipitation_probability: hours.map(() => prob), weather_code: hours.map(() => code) } };
    const r = ctx.weatherAdvice(w);
    return [r.tips.map(x => x[1]).join(' '), r.rainy];
  };
  assert.deepEqual(advice(), ['adv_good', false]);
  assert.deepEqual(advice({ temp: h => (h >= 18 ? 8 : 20) }), ['adv_cold', false]);
  assert.deepEqual(advice({ prob: 80, code: 61 }), ['adv_rain', true]);
  assert.deepEqual(advice({ wind: 35 }), ['adv_wind', false]);
  assert.deepEqual(advice({ code: 45 }), ['adv_fog', false]);
  assert.deepEqual(advice({ temp: () => -2, code: 73 }), ['adv_cold adv_ice', true]);
  assert.deepEqual(advice({ temp: () => 30 }), ['adv_hot', false]);
});

test('kep tələbələr, nəqliyyat və ana səhifə endpoint-ləri', async () => {
  for (const [url, empty] of [['companions', []], ['transport', []], ['blog', []], ['stories', []], ['popup', null]]) {
    const r = await call('GET', '/v1/' + url);
    assert.deepEqual([r.status, r.data], [200, empty], url);
  }
  // Tələbə bileti və e-poçt sayta çıxmır; sürücünün adı elanda qalır
  const { bizObject } = require('../src/services/catalog');
  const row = type => ({ id: 'x', type, status: 'approved', email: 'x@x.az', created: 1, data: { name: 'X', contactName: 'Ad', ticket: 'bilet.jpg' } });
  assert.deepEqual(bizObject(row('student'), { isPublic: true }), { name: 'X', id: 'x', type: 'student', status: 'approved', created: 1 });
  assert.equal(bizObject(row('transport'), { isPublic: true }).contactName, 'Ad');
  assert.equal(bizObject(row('student')).ticket, 'bilet.jpg');

  // Karuselə yalnız 4–5 ulduzlu və kifayət qədər uzun rəylər düşür
  const u = (await db.one(db.from('users').select('id').eq('email', 'murad@t.az'))).id;
  const rev = (id, rating, text) => ({ id, cat_key: 'parks_susa', place_id: 'susa-cidir-duzu', user_id: u, name: 'Murad', rating, text, created: 1 });
  await db.run(db.from('reviews').insert([rev('tm1', 5, 'Mənzərə çox gözəldir, mütləq gedin'), rev('tm2', 5, 'Əla'), rev('tm3', 2, 'Çox uzun, amma narazı bir rəydir')]));
  assert.deepEqual((await call('GET', '/v1/testimonials')).data, [{ id: 'tm1', key: 'parks_susa|susa-cidir-duzu', name: 'Murad', rating: 5, text: 'Mənzərə çox gözəldir, mütləq gedin', date: 1 }]);
});

test('HTML və CSS-dəki bütün yerli yollar mövcuddur və paylanır', async () => {
  const fs = require('fs'), path = require('path');
  const root = path.join(__dirname, '..', '..');
  const refs = new Set();
  for (const page of ['index.html', 'admin.html', 'biznes.html', 'css/style.css', 'css/panel.css']) {
    const text = fs.readFileSync(path.join(root, page), 'utf8');
    for (const m of text.matchAll(/(?:src|href)="([^"#?$'{]+\.(?:js|css|png|jpe?g|webp|html))(?:#[^"]*)?"|url\('([^')]+)'\)/g)) {
      const ref = m[1] || m[2];
      if (!/^(https?:|data:)/.test(ref)) refs.add(path.posix.join(path.posix.dirname(page), ref));
    }
  }
  assert.ok(refs.size > 15);
  // Bəzi fon şəkillərinin ehtiyat variantı var (url(a), url(b)): ən azı HTML/JS/CSS faylları hamısı olmalıdır
  for (const ref of refs) {
    if (ref.startsWith('images/') && !fs.existsSync(path.join(root, ref))) continue;
    assert.ok(fs.existsSync(path.join(root, ref)), ref + ' diskdə yoxdur');
    assert.equal((await fetch(base + '/' + ref)).status, 200, ref);
  }
});

test('frontend paylanır, gizli fayllar paylanmır', async () => {
  for (const f of ['sw.js', ...fs.readdirSync(path.join(__dirname, '..', '..', 'js')).map(x => 'js/' + x)]) {
    const r = await call('GET', '/' + f);
    assert.equal(r.status, 200, f);
    assert.match(r.headers.get('content-type'), /^(text|application)\/javascript/, f);
  }
  assert.match((await call('GET', '/js/api.js')).data, /const API_BASE = '\/v1';/);
  assert.match((await call('GET', '/js/data.js')).data, /const categoryData = \{\};/);
  assert.match((await call('GET', '/js/config.js')).data, /const AI_ENDPOINT = '\/v1\/ai\/ask';/);
  for (const p of ['/backend/.env', '/backend/package.json', '/BACKEND-TAPSIRIQ.md', '/images/../backend/server.js', '/docs/layihe-qeydleri.txt', '/js/../backend/server.js']) {
    assert.equal((await call('GET', p)).status, 404, p);
  }
});
