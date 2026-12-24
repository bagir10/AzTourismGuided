// =====================================================================
// AzTurizm Guide — BACKEND QATI
// Sayt və admin panel serverlə YALNIZ bu fayl vasitəsilə danışır.
//
// API_BASE boşdursa: test rejimi. Hər şey brauzerdə (localStorage) saxlanılır,
//   ödəniş simulyasiya olunur, real pul çıxılmır.
// API_BASE doludursa: bütün sorğular həmin serverə gedir (bax backend/README.md).
//
// Yükləmə sırası: data.js, data-susa.js, js/store.js, js/demo-data.js, js/api.js
// =====================================================================
const API_BASE = ''; // məsələn: 'https://api.azturizm.az/v1'

const API = {
  get live() { return !!API_BASE; },
  TOKEN_KEY: 'azt_token',

  // ---- Ümumi sorğu funksiyası (real server) ----
  async req(method, path, body) {
    const headers = { 'Accept': 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const tok = localStorage.getItem(path.startsWith('/biz/') ? API.BIZ_TOKEN_KEY : API.TOKEN_KEY); // biznes paneli öz tokeni ilə
    if (tok) headers['Authorization'] = 'Bearer ' + tok;
    const r = await fetch(API_BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    let data = null;
    try { data = await r.json(); } catch (e) {}
    if (!r.ok) { const err = new Error((data && data.error && data.error.message) || ('HTTP ' + r.status)); err.code = data && data.error && data.error.code; err.status = r.status; throw err; }
    return data;
  },
  wait(ms) { return new Promise(res => setTimeout(res, ms || 250)); },
  fail(code) { const e = new Error(code); e.code = code; throw e; },

  // =================================================================
  // İSTİFADƏÇİ / GİRİŞ
  // Xəta kodları: EMAIL_EXISTS, NOT_FOUND, WRONG_PASSWORD, BLOCKED
  // =================================================================
  async register({ name, email, password }) {
    if (API.live) { const d = await API.req('POST', '/auth/register', { name, email, password }); localStorage.setItem(API.TOKEN_KEY, d.token); return d.user; }
    await API.wait();
    const list = AZT.users();
    if (list.some(u => u.email === email)) API.fail('EMAIL_EXISTS');
    const u = { name, email, passHash: await AZT.hash(password), provider: 'email', created: Date.now(), lastLogin: Date.now(), blocked: false };
    list.push(u); AZT.saveUsers(list); AZT.set(AZT.K.session, email);
    return API._pub(u);
  },
  async login({ email, password }) {
    if (API.live) { const d = await API.req('POST', '/auth/login', { email, password }); localStorage.setItem(API.TOKEN_KEY, d.token); return d.user; }
    await API.wait();
    const list = AZT.users(), u = list.find(x => x.email === email);
    if (!u) API.fail('NOT_FOUND');
    if (u.blocked) API.fail('BLOCKED');
    const h = await AZT.hash(password);
    if (u.passHash && u.passHash !== h) API.fail('WRONG_PASSWORD');
    if (!u.passHash) u.passHash = h;
    u.lastLogin = Date.now(); AZT.saveUsers(list); AZT.set(AZT.K.session, email);
    return API._pub(u);
  },
  // Google girişi: Supabase tokeni sayt tokeninə dəyişdirilir (yalnız server rejimi)
  async oauthLogin(accessToken) {
    const d = await API.req('POST', '/auth/oauth', { accessToken });
    localStorage.setItem(API.TOKEN_KEY, d.token);
    return d.user;
  },
  async logout() {
    if (API.live) { try { await API.req('POST', '/auth/logout'); } catch (e) {} localStorage.removeItem(API.TOKEN_KEY); return; }
    localStorage.removeItem(AZT.K.session);
  },
  async me() {
    if (API.live) { if (!localStorage.getItem(API.TOKEN_KEY)) return null; try { return await API.req('GET', '/auth/me'); } catch (e) { localStorage.removeItem(API.TOKEN_KEY); return null; } }
    const u = AZT.currentUser(); return u ? API._pub(u) : null;
  },
  async deleteAccount() {
    if (API.live) { await API.req('DELETE', '/auth/me'); localStorage.removeItem(API.TOKEN_KEY); return; }
    const u = AZT.currentUser();
    if (u) { AZT.saveUsers(AZT.users().filter(x => x.email !== u.email)); API._buddyDropUser(u.email); }
    localStorage.removeItem(AZT.K.session);
  },
  _pub(u) { return { name: u.name, email: u.email, phone: u.phone || '' }; },

  // =================================================================
  // REZERVLƏR
  // Status: pending (məkan baxır) → confirmed (təsdiq + qiymət) → paid (onlayn ödənib)
  //         → completed. Həmçinin: rejected (məkan rədd etdi), cancelled (istifadəçi ləğv etdi).
  // =================================================================
  // items: [{ place:{catKey,id,name,type}, date, time, dateTo, guests, roomType, service, note }]
  // contact: { name, phone, email }, paymentMethod: 'venue' | 'online'
  async createBookings({ items, contact, paymentMethod, lang }) {
    if (API.live) return API.req('POST', '/bookings', { items, contact, paymentMethod, lang });
    await API.wait(500);
    const u = AZT.currentUser();
    if (!u) API.fail('UNAUTHORIZED');
    const all = AZT.get(AZT.K.bookings, []);
    const tripId = 'T' + Date.now().toString(36).toUpperCase();
    const made = items.map(it => {
      const b = {
        id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        code: 'AZT-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
        tripId, userEmail: u.email, createdAt: Date.now(), updatedAt: Date.now(), status: 'pending',
        place: it.place, date: it.date || '', time: it.time || '', dateTo: it.dateTo || '', guests: Number(it.guests) || 1,
        roomType: it.roomType || '', service: it.service || '', note: it.note || '', contact, lang: lang || 'AZ',
        payment: { method: paymentMethod, amount: null, currency: 'AZN', status: 'unpaid', paidAt: null, ref: null },
        venueMessage: ''
      };
      all.push(b); return b;
    });
    AZT.set(AZT.K.bookings, all);
    return made;
  },
  async myBookings() {
    if (API.live) return API.req('GET', '/bookings/my');
    await API.wait(150);
    const u = AZT.currentUser();
    if (!u) return [];
    return AZT.get(AZT.K.bookings, []).filter(b => b.userEmail === u.email).sort((a, b) => b.createdAt - a.createdAt);
  },
  async cancelBooking(id) {
    if (API.live) return API.req('POST', '/bookings/' + encodeURIComponent(id) + '/cancel');
    await API.wait();
    return API._patch(id, b => {
      if (!['pending', 'confirmed'].includes(b.status)) API.fail('NOT_CANCELLABLE');
      b.status = 'cancelled';
    });
  },
  // Onlayn ödəniş: server bankda ödəniş sessiyası yaradır və { paymentUrl } qaytarır.
  // Bank ödənişdən sonra istifadəçini index.html?payment=success&booking=ID (və ya =fail) ünvanına qaytarır.
  async startPayment(id) {
    if (API.live) {
      const ret = location.href.split('?')[0].split('#')[0];
      return API.req('POST', '/bookings/' + encodeURIComponent(id) + '/pay', { returnUrl: ret });
    }
    await API.wait();
    return { paymentUrl: null, test: true };
  },
  // Yalnız test rejimi: ödənişi simulyasiya edir
  async _testPay(id) {
    await API.wait(700);
    return API._patch(id, b => {
      if (b.status !== 'confirmed' || !b.payment.amount) API.fail('NOT_PAYABLE');
      b.status = 'paid'; b.payment.status = 'paid'; b.payment.paidAt = Date.now(); b.payment.ref = 'TEST-' + Date.now().toString(36).toUpperCase();
    });
  },
  async getBooking(id) {
    if (API.live) return API.req('GET', '/bookings/' + encodeURIComponent(id));
    return AZT.get(AZT.K.bookings, []).find(b => b.id === id) || null;
  },

  // =================================================================
  // ADMIN / MƏKAN SAHİBİ
  // =================================================================
  async adminBookings(status) {
    if (API.live) return API.req('GET', '/admin/bookings' + (status ? '?status=' + encodeURIComponent(status) : ''));
    return AZT.get(AZT.K.bookings, []).filter(b => !status || b.status === status).sort((a, b) => b.createdAt - a.createdAt);
  },
  // action: 'confirm' {amount, message} | 'reject' {message} | 'complete' | 'refund'
  async adminBookingAction(id, action, data) {
    if (API.live) return API.req('POST', '/admin/bookings/' + encodeURIComponent(id) + '/' + action, data || {});
    return API._patch(id, b => {
      data = data || {};
      if (action === 'confirm') { b.status = 'confirmed'; b.payment.amount = Number(data.amount) || null; b.venueMessage = data.message || ''; if (b.payment.method === 'venue') b.payment.status = 'unpaid'; }
      else if (action === 'reject') { b.status = 'rejected'; b.venueMessage = data.message || ''; }
      else if (action === 'complete') { b.status = 'completed'; }
      else if (action === 'refund') { b.payment.status = 'refunded'; b.status = 'cancelled'; }
    });
  },

  // =================================================================
  // MƏKANLAR
  // Server rejimində categoryData serverdən doldurulur (data.js istifadə olunmur).
  // Test rejimində data.js + admin dəyişiklikləri (localStorage) işləyir.
  // =================================================================
  async loadPlaces({ admin } = {}) {
    if (!API.live) return;
    Object.keys(categoryData).forEach(k => delete categoryData[k]);
    Object.assign(categoryData, await API.req('GET', admin ? '/admin/places' : '/places'));
  },
  // prev: redaktə olunan məkanın əvvəlki yeri { cat, id }, yeni məkanda null
  async adminSavePlace(cat, item, prev) {
    if (API.live) {
      const body = Object.assign({ phones: [], instagram: '', tiktok: '', hidden: false, hours: null }, item);
      const url = p => '/admin/places/' + encodeURIComponent(p.id) + '?cat=' + encodeURIComponent(p.cat);
      if (prev && prev.cat === cat) await API.req('PUT', url(prev), body);
      else {
        await API.req('POST', '/admin/places', Object.assign(body, { catKey: cat }));
        if (prev) await API.req('DELETE', url(prev));
      }
      return API.loadPlaces({ admin: true });
    }
    const o = API._overrides(), k = cat + '|' + item.id;
    o.items[k] = item;
    o.deleted = o.deleted.filter(x => x !== k);
    if (!AZT.set(AZT.K.overrides, o)) API.fail('STORAGE_FULL');
    categoryData[cat] = categoryData[cat] || [];
    const i = categoryData[cat].findIndex(x => x.id === item.id);
    if (i >= 0) categoryData[cat][i] = item; else categoryData[cat].push(item);
    if (prev && prev.cat !== cat) await API.adminDeletePlace(prev.cat, prev.id);
  },
  async adminDeletePlace(cat, id) {
    if (API.live) {
      await API.req('DELETE', '/admin/places/' + encodeURIComponent(id) + '?cat=' + encodeURIComponent(cat));
      return API.loadPlaces({ admin: true });
    }
    const o = API._overrides(), k = cat + '|' + id;
    delete o.items[k];
    if (!o.deleted.includes(k)) o.deleted.push(k);
    AZT.set(AZT.K.overrides, o);
    categoryData[cat] = (categoryData[cat] || []).filter(x => x.id !== id);
  },
  _overrides() { const o = AZT.get(AZT.K.overrides, null) || {}; o.items = o.items || {}; o.deleted = o.deleted || []; return o; },

  // =================================================================
  // RƏYLƏR
  // =================================================================
  _ratings: {},
  async loadRatings() { if (API.live) API._ratings = await API.req('GET', '/reviews/summary'); },
  // Kartlar sinxron çəkildiyi üçün reytinq əvvəlcədən yüklənmiş keşdən oxunur
  ratingOf(cat, id) { return API.live ? API._ratings[cat + '|' + id] || null : AZT.ratingOf(cat, id); },
  _reviewsUrl(cat, id) { return '/places/' + encodeURIComponent(id) + '/reviews?cat=' + encodeURIComponent(cat); },
  async reviews(cat, id) {
    if (API.live) return API.req('GET', API._reviewsUrl(cat, id));
    const me = AZT.currentUser();
    return AZT.reviewsFor(cat, id).map(r => Object.assign({ mine: !!me && me.email === r.email }, r)).sort((a, b) => b.date - a.date);
  },
  async addReview(cat, id, { rating, text }) {
    if (API.live) { await API.req('POST', API._reviewsUrl(cat, id), { rating, text }); return API.loadRatings(); }
    const me = AZT.currentUser(); if (!me) API.fail('UNAUTHORIZED');
    const all = AZT.reviews(), k = cat + '|' + id;
    (all[k] = all[k] || []).push({ id: 'r' + Date.now().toString(36), name: me.name, email: me.email, rating, text: text.slice(0, 1000), date: Date.now() });
    AZT.set(AZT.K.reviews, all);
  },
  async deleteReview(cat, id, reviewId) {
    if (API.live) { await API.req('DELETE', '/reviews/' + encodeURIComponent(reviewId)); return API.loadRatings(); }
    const all = AZT.reviews(), k = cat + '|' + id;
    all[k] = (all[k] || []).filter(x => x.id !== reviewId);
    if (!all[k].length) delete all[k];
    AZT.set(AZT.K.reviews, all);
  },
  async adminReviews() {
    if (API.live) return API.req('GET', '/admin/reviews');
    const out = [], all = AZT.reviews();
    Object.keys(all).forEach(k => { const [cat, pid] = k.split('|'); (all[k] || []).forEach(r => out.push(Object.assign({ cat, pid }, r))); });
    return out.sort((a, b) => b.date - a.date);
  },

  // =================================================================
  // Sİ SÖHBƏT JURNALI
  // =================================================================
  _chatQueue: Promise.resolve(),
  // Mesajlar ardıcıl göndərilir ki, serverdə sıra pozulmasın; jurnal xətası söhbəti dayandırmır
  logChat(chatId, msg) {
    if (API.live) {
      API._chatQueue = API._chatQueue.then(() => API.req('POST', '/support/messages', { chatId, role: msg.role, text: msg.text.slice(0, 3000), src: msg.src })).catch(() => {});
      return;
    }
    const log = AZT.get(AZT.K.support, []);
    let s = log.find(x => x.id === chatId);
    if (!s) { const me = AZT.currentUser(); s = { id: chatId, user: me ? me.email : null, started: Date.now(), messages: [] }; log.push(s); }
    s.messages.push(msg);
    AZT.set(AZT.K.support, log.slice(-200));
  },
  async adminChats() {
    if (API.live) return API.req('GET', '/admin/support');
    return AZT.get(AZT.K.support, []).slice().reverse();
  },
  async adminClearChats() {
    if (API.live) return API.req('DELETE', '/admin/support');
    localStorage.removeItem(AZT.K.support);
  },

  // =================================================================
  // İSTİFADƏÇİLƏR (admin)
  // =================================================================
  async adminUsers() {
    if (API.live) return API.req('GET', '/admin/users');
    return AZT.users();
  },
  async adminBlockUser(email, blocked) {
    if (API.live) return API.req('POST', '/admin/users/' + encodeURIComponent(email) + '/block', { blocked });
    const list = AZT.users(), u = list.find(x => x.email === email);
    if (u) { u.blocked = blocked; AZT.saveUsers(list); }
  },
  async adminDeleteUser(email) {
    if (API.live) return API.req('DELETE', '/admin/users/' + encodeURIComponent(email));
    AZT.saveUsers(AZT.users().filter(x => x.email !== email)); API._buddyDropUser(email);
  },

  // =================================================================
  // BAŞLANĞIC (test rejimində demo datanı bir dəfə yazır)
  // =================================================================
  async init() {
    // Rəsmi zonalar (zones-data.js): versiya artanda yenilənir, admin əlavə etdiyi zonalar saxlanılır
    if (!API.live && typeof OFFICIAL_ZONES !== 'undefined' && AZT.get('azt_zones_v', 0) < ZONES_VERSION) {
      const ids = new Set(OFFICIAL_ZONES.map(z => z.id));
      AZT.set(AZT.K.zones, OFFICIAL_ZONES.concat(AZT.get(AZT.K.zones, []).filter(z => !ids.has(z.id))));
      AZT.set('azt_zones_v', ZONES_VERSION);
    }
    if (!API.live && typeof DEMO !== 'undefined' && !AZT.get(AZT.K.buddyPosts, null)) {
      const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
      AZT.set(AZT.K.buddyPosts, DEMO.buddies.map(({ inDays, ...p }, i) => Object.assign({ status: 'open', demo: true, budgetAmount: null, phone: '', createdAt: Date.now() - i, dateFrom: day(inDays) }, p)));
    }
    if (!API.live && typeof DEMO !== 'undefined') API._seedToday();
    if (API.live || AZT.get(AZT.K.seeded, false) || typeof DEMO === 'undefined') return;
    const ph = await AZT.hash('demo123');
    const biz = AZT.get(AZT.K.businesses, []);
    DEMO.businesses.forEach(b => { if (!biz.some(x => x.id === b.id)) biz.push(Object.assign({ status: 'approved', created: Date.now(), passHash: ph, demo: true, services: [], gallery: [], cover: '', address: '', lat: null, lng: null }, b)); });
    AZT.set(AZT.K.businesses, biz);
    const tours = AZT.get(AZT.K.tours, []);
    DEMO.tours.forEach(t => { if (!tours.some(x => x.id === t.id)) tours.push(Object.assign({ active: true, demo: true, created: Date.now() }, t)); });
    AZT.set(AZT.K.tours, tours);
    AZT.set(AZT.K.seeded, true);
  },

  // Profil məlumatı (ad, telefon)
  async updateMe(patch) {
    if (API.live) return API.req('PATCH', '/auth/me', patch);
    const list = AZT.users(), me = AZT.currentUser();
    const u = me && list.find(x => x.email === me.email);
    if (!u) API.fail('UNAUTHORIZED');
    if (patch.name) u.name = patch.name;
    if (patch.phone !== undefined) u.phone = patch.phone;
    AZT.saveUsers(list); return API._pub(u);
  },
  async changePassword(oldPass, newPass) {
    if (API.live) return API.req('POST', '/auth/password', { oldPassword: oldPass, newPassword: newPass });
    const list = AZT.users(), me = AZT.currentUser(), u = me && list.find(x => x.email === me.email);
    if (!u) API.fail('UNAUTHORIZED');
    if (u.passHash && u.passHash !== await AZT.hash(oldPass)) API.fail('WRONG_PASSWORD');
    u.passHash = await AZT.hash(newPass); AZT.saveUsers(list); return {};
  },

  // =================================================================
  // SEVİMLİLƏR (açar: "kat|id" və ya "tour|id")
  // =================================================================
  async favorites() {
    if (API.live) return API.req('GET', '/favorites');
    return AZT.get(AZT.K.favorites, []);
  },
  async toggleFavorite(key) {
    if (API.live) return API.req('POST', '/favorites/toggle', { key });
    const f = AZT.get(AZT.K.favorites, []), i = f.indexOf(key);
    if (i >= 0) f.splice(i, 1); else f.push(key);
    AZT.set(AZT.K.favorites, f); return f;
  },

  // =================================================================
  // BİZNESLƏR (otel, qonaq evi, restoran, tur şirkəti, turoperator)
  // status: pending (admin baxır) → approved (saytda görünür) | rejected | blocked
  // =================================================================
  BIZ_TOKEN_KEY: 'azt_biz_token',
  _pubBiz(b) { const o = Object.assign({}, b); delete o.passHash; return o; },
  async publicBusinesses() {
    if (API.live) return API.req('GET', '/businesses');
    return AZT.get(AZT.K.businesses, []).filter(b => b.status === 'approved').map(API._pubBiz);
  },
  async bizRegister(data) {
    if (API.live) { const d = await API.req('POST', '/biz/register', data); localStorage.setItem(API.BIZ_TOKEN_KEY, d.token); return d.business; }
    await API.wait();
    const list = AZT.get(AZT.K.businesses, []);
    if (list.some(b => b.email === data.email)) API.fail('EMAIL_EXISTS');
    const b = { id: 'biz-' + Date.now().toString(36), type: data.type, name: data.name, city: data.city, email: data.email, phone: data.phone, contactName: data.contactName || '',
      passHash: await AZT.hash(data.password), status: 'pending', created: Date.now(), desc: { AZ: '', ENG: '', RU: '' }, services: [], gallery: [], cover: '', address: '', instagram: '', website: '', lat: null, lng: null };
    list.push(b); AZT.set(AZT.K.businesses, list); localStorage.setItem(AZT.K.bizSession, b.id);
    return API._pubBiz(b);
  },
  async bizLogin(email, password) {
    if (API.live) { const d = await API.req('POST', '/biz/login', { email, password }); localStorage.setItem(API.BIZ_TOKEN_KEY, d.token); return d.business; }
    await API.wait();
    const b = AZT.get(AZT.K.businesses, []).find(x => x.email === email);
    if (!b) API.fail('NOT_FOUND');
    if (b.status === 'blocked') API.fail('BLOCKED');
    if (b.passHash !== await AZT.hash(password)) API.fail('WRONG_PASSWORD');
    localStorage.setItem(AZT.K.bizSession, b.id); return API._pubBiz(b);
  },
  async bizLogout() {
    if (API.live) { localStorage.removeItem(API.BIZ_TOKEN_KEY); return; }
    localStorage.removeItem(AZT.K.bizSession);
  },
  async bizMe() {
    if (API.live) { if (!localStorage.getItem(API.BIZ_TOKEN_KEY)) return null; try { return await API.req('GET', '/biz/me'); } catch (e) { return null; } }
    const id = localStorage.getItem(AZT.K.bizSession);
    const b = id && AZT.get(AZT.K.businesses, []).find(x => x.id === id);
    return b ? API._pubBiz(b) : null;
  },
  async bizUpdate(patch) {
    if (API.live) return API.req('PATCH', '/biz/me', patch);
    const list = AZT.get(AZT.K.businesses, []), id = localStorage.getItem(AZT.K.bizSession), b = list.find(x => x.id === id);
    if (!b) API.fail('UNAUTHORIZED');
    ['name', 'city', 'phone', 'address', 'instagram', 'website', 'desc', 'cover', 'gallery', 'services', 'lat', 'lng', 'contactName'].forEach(k => { if (patch[k] !== undefined) b[k] = patch[k]; });
    if (!AZT.set(AZT.K.businesses, list)) API.fail('STORAGE_FULL');
    return API._pubBiz(b);
  },
  async adminBusinesses() {
    if (API.live) return API.req('GET', '/admin/businesses');
    return AZT.get(AZT.K.businesses, []).map(API._pubBiz).sort((a, b) => b.created - a.created);
  },
  // action: approve | reject | block | unblock | delete
  async adminBusinessAction(id, action) {
    if (API.live) return API.req('POST', '/admin/businesses/' + encodeURIComponent(id) + '/' + action);
    let list = AZT.get(AZT.K.businesses, []);
    const b = list.find(x => x.id === id); if (!b) API.fail('NOT_FOUND');
    if (action === 'delete') list = list.filter(x => x.id !== id);
    else b.status = { approve: 'approved', reject: 'rejected', block: 'blocked', unblock: 'approved' }[action] || b.status;
    AZT.set(AZT.K.businesses, list); return {};
  },

  // =================================================================
  // TUR PAKETLƏRİ  (owner: 'azturizm' və ya biznes id-si)
  // =================================================================
  async publicTours() {
    if (API.live) return API.req('GET', '/tours');
    const ok = new Set(AZT.get(AZT.K.businesses, []).filter(b => b.status === 'approved').map(b => b.id));
    return AZT.get(AZT.K.tours, []).filter(t => t.active && (t.owner === 'azturizm' || ok.has(t.owner)));
  },
  async myTours() {
    if (API.live) return API.req('GET', '/biz/tours');
    const id = localStorage.getItem(AZT.K.bizSession);
    return AZT.get(AZT.K.tours, []).filter(t => t.owner === id);
  },
  async saveTour(tour, asAdmin) {
    if (API.live) return API.req(tour.id ? 'PUT' : 'POST', (asAdmin ? '/admin/tours' : '/biz/tours') + (tour.id ? '/' + encodeURIComponent(tour.id) : ''), tour);
    const list = AZT.get(AZT.K.tours, []);
    const owner = asAdmin ? 'azturizm' : localStorage.getItem(AZT.K.bizSession);
    if (!owner) API.fail('UNAUTHORIZED');
    let t = tour.id && list.find(x => x.id === tour.id);
    if (t && t.owner !== owner && !asAdmin) API.fail('FORBIDDEN');
    if (!t) { t = { id: 't' + Date.now().toString(36), owner, created: Date.now(), active: true }; list.push(t); }
    Object.assign(t, tour, { id: t.id, owner: t.owner || owner });
    if (!AZT.set(AZT.K.tours, list)) API.fail('STORAGE_FULL');
    return t;
  },
  async deleteTour(id, asAdmin) {
    if (API.live) return API.req('DELETE', (asAdmin ? '/admin/tours/' : '/biz/tours/') + encodeURIComponent(id));
    const owner = asAdmin ? null : localStorage.getItem(AZT.K.bizSession);
    AZT.set(AZT.K.tours, AZT.get(AZT.K.tours, []).filter(t => !(t.id === id && (asAdmin || t.owner === owner))));
    return {};
  },
  async adminTours() {
    if (API.live) return API.req('GET', '/admin/tours');
    return AZT.get(AZT.K.tours, []);
  },

  // =================================================================
  // FƏRDİ SƏYAHƏT SORĞUSU → 3 ŞİRKƏTDƏN TƏKLİF
  // request.status: open (təklif gözlənilir) → accepted (turist birini seçdi) | cancelled | expired
  // offer: { id, bizId, bizName, price, currency, desc, includes, validUntil, createdAt, status: sent|accepted|declined }
  // =================================================================
  async createTripRequest(data) {
    if (API.live) return API.req('POST', '/trip-requests', data);
    await API.wait(500);
    const u = AZT.currentUser(); if (!u) API.fail('UNAUTHORIZED');
    // Test rejimi: təsdiqlənmiş tur şirkətlərindən 3-nü seçir (server bunu öz qaydası ilə edəcək: reytinq, şəhər, növbə)
    const cos = AZT.get(AZT.K.businesses, []).filter(b => b.status === 'approved' && (b.type === 'tour' || b.type === 'operator'));
    const sorted = cos.sort((a, b) => (a.city === data.city ? -1 : 0) - (b.city === data.city ? -1 : 0)).slice(0, 3);
    const r = Object.assign({}, data, { id: 'r' + Date.now().toString(36), code: 'REQ-' + Math.random().toString(36).slice(2, 7).toUpperCase(), userEmail: u.email,
      status: 'open', createdAt: Date.now(), sentTo: sorted.map(b => ({ bizId: b.id, bizName: b.name })), offers: [] });
    const all = AZT.get(AZT.K.requests, []); all.push(r); AZT.set(AZT.K.requests, all);
    return r;
  },
  async myTripRequests() {
    if (API.live) return API.req('GET', '/trip-requests/my');
    const u = AZT.currentUser(); if (!u) return [];
    return AZT.get(AZT.K.requests, []).filter(r => r.userEmail === u.email).sort((a, b) => b.createdAt - a.createdAt);
  },
  async cancelTripRequest(id) {
    if (API.live) return API.req('POST', '/trip-requests/' + encodeURIComponent(id) + '/cancel');
    return API._patchReq(id, r => { if (r.status !== 'open') API.fail('NOT_OPEN'); r.status = 'cancelled'; });
  },
  // Turist təklifi seçir → server rezerv yaradır (confirmed, məbləğ = təklif qiyməti, onlayn ödəniş)
  async acceptOffer(reqId, offerId) {
    if (API.live) return API.req('POST', '/trip-requests/' + encodeURIComponent(reqId) + '/offers/' + encodeURIComponent(offerId) + '/accept');
    let booking = null;
    const r = API._patchReq(reqId, r => {
      if (r.status !== 'open') API.fail('NOT_OPEN');
      const o = r.offers.find(x => x.id === offerId); if (!o) API.fail('NOT_FOUND');
      r.offers.forEach(x => { x.status = x.id === offerId ? 'accepted' : 'declined'; });
      r.status = 'accepted'; r.acceptedOffer = offerId;
      const all = AZT.get(AZT.K.bookings, []);
      booking = { id: 'b' + Date.now().toString(36), code: 'AZT-' + Math.random().toString(36).slice(2, 7).toUpperCase(), tripId: r.id, userEmail: r.userEmail,
        createdAt: Date.now(), updatedAt: Date.now(), status: 'confirmed', place: { catKey: 'offer', id: r.id, name: o.bizName + ': ' + (r.title || 'Fərdi tur'), type: 'tour', bizId: o.bizId },
        date: r.dateFrom, dateTo: r.dateTo, time: '', guests: r.people, roomType: '', service: '', note: r.note || '', contact: r.contact, lang: r.lang,
        payment: { method: 'online', amount: o.price, currency: o.currency || 'AZN', status: 'unpaid', paidAt: null, ref: null }, venueMessage: o.desc || '' };
      all.push(booking); AZT.set(AZT.K.bookings, all); r.bookingId = booking.id;
    });
    return { request: r, booking };
  },
  // Biznes: mənə gələn sorğular
  async bizRequests() {
    if (API.live) return API.req('GET', '/biz/trip-requests');
    const id = localStorage.getItem(AZT.K.bizSession);
    return AZT.get(AZT.K.requests, []).filter(r => r.sentTo.some(s => s.bizId === id)).sort((a, b) => b.createdAt - a.createdAt);
  },
  async bizSendOffer(reqId, offer) {
    if (API.live) return API.req('POST', '/biz/trip-requests/' + encodeURIComponent(reqId) + '/offer', offer);
    const id = localStorage.getItem(AZT.K.bizSession);
    const b = AZT.get(AZT.K.businesses, []).find(x => x.id === id); if (!b) API.fail('UNAUTHORIZED');
    return API._patchReq(reqId, r => {
      if (r.status !== 'open') API.fail('NOT_OPEN');
      if (!r.sentTo.some(s => s.bizId === id)) API.fail('FORBIDDEN');
      r.offers = r.offers.filter(o => o.bizId !== id);
      r.offers.push({ id: 'o' + Date.now().toString(36), bizId: id, bizName: b.name, bizPhone: b.phone, price: Number(offer.price), currency: 'AZN', desc: offer.desc || '', includes: offer.includes || [], validUntil: offer.validUntil || '', createdAt: Date.now(), status: 'sent' });
    });
  },
  // Yalnız test rejimi: demo şirkətlər adından avtomatik təkliflər yaradır
  async _demoOffers(reqId) {
    const texts = [
      ['Bələdçi, nəqliyyat və yeməklər daxil. Proqramı istəyinizə görə dəyişə bilərik.', ['Bələdçi', 'Nəqliyyat', 'Yeməklər']],
      ['Qonaq evində gecələmə, Şuşa və Xankəndi turları, ev yeməkləri.', ['Gecələmə', 'Turlar', 'Səhər yeməyi']],
      ['Bakıdan transfer daxil, kiçik qrup, peşəkar bələdçi.', ['Bakıdan transfer', 'Bələdçi', 'Muzey girişləri']]
    ];
    return API._patchReq(reqId, r => {
      if (r.status !== 'open') return;
      const per = Math.max(1, Number(r.people) || 1), days = Math.max(1, Number(r.days) || 1);
      r.sentTo.forEach((s, i) => {
        if (r.offers.some(o => o.bizId === s.bizId)) return;
        const b = AZT.get(AZT.K.businesses, []).find(x => x.id === s.bizId) || {};
        const price = Math.round((55 + i * 12 + Math.random() * 15) * per * days / 5) * 5;
        r.offers.push({ id: 'o' + Date.now().toString(36) + i, bizId: s.bizId, bizName: s.bizName, bizPhone: b.phone || '', price, currency: 'AZN', desc: texts[i % 3][0], includes: texts[i % 3][1], validUntil: '', createdAt: Date.now() + i, status: 'sent', demo: true });
      });
    });
  },
  async adminTripRequests() {
    if (API.live) return API.req('GET', '/admin/trip-requests');
    return AZT.get(AZT.K.requests, []).sort((a, b) => b.createdAt - a.createdAt);
  },
  _patchReq(id, fn) {
    const all = AZT.get(AZT.K.requests, []);
    const r = all.find(x => x.id === id); if (!r) API.fail('NOT_FOUND');
    fn(r); r.updatedAt = Date.now(); AZT.set(AZT.K.requests, all); return r;
  },
  // Biznes: öz məkanının / turlarının rezervləri
  async bizBookings() {
    if (API.live) return API.req('GET', '/biz/bookings');
    const id = localStorage.getItem(AZT.K.bizSession);
    const tourIds = new Set(AZT.get(AZT.K.tours, []).filter(t => t.owner === id).map(t => t.id));
    return AZT.get(AZT.K.bookings, []).filter(b => b.place.bizId === id || b.place.id === id || (b.place.catKey === 'tours' && tourIds.has(b.place.id))).sort((a, b) => b.createdAt - a.createdAt);
  },
  async bizBookingAction(id, action, data) {
    if (API.live) return API.req('POST', '/biz/bookings/' + encodeURIComponent(id) + '/' + action, data || {});
    const mine = (await API.bizBookings()).some(b => b.id === id);
    if (!mine) API.fail('FORBIDDEN');
    return API.adminBookingAction(id, action, data);
  },

  // =================================================================
  // DƏSTƏK: operatora müraciət (Sİ həll edə bilmədikdə)
  // ticket.status: open → answered → closed
  // =================================================================
  async createTicket(data) {
    if (API.live) return API.req('POST', '/support/tickets', data);
    await API.wait(400);
    const u = AZT.currentUser();
    const t = Object.assign({ id: 'k' + Date.now().toString(36), code: 'SUP-' + Math.random().toString(36).slice(2, 7).toUpperCase(), userEmail: u ? u.email : null, status: 'open', createdAt: Date.now(), replies: [] }, data);
    const all = AZT.get(AZT.K.tickets, []); all.push(t); AZT.set(AZT.K.tickets, all); return t;
  },
  async myTickets() {
    if (API.live) return API.req('GET', '/support/tickets/my');
    const u = AZT.currentUser(); if (!u) return [];
    return AZT.get(AZT.K.tickets, []).filter(t => t.userEmail === u.email).sort((a, b) => b.createdAt - a.createdAt);
  },
  async adminTickets() {
    if (API.live) return API.req('GET', '/admin/support/tickets');
    return AZT.get(AZT.K.tickets, []).sort((a, b) => b.createdAt - a.createdAt);
  },
  async adminTicketReply(id, text, close) {
    if (API.live) return API.req('POST', '/admin/support/tickets/' + encodeURIComponent(id) + '/reply', { text, close: !!close });
    const all = AZT.get(AZT.K.tickets, []), t = all.find(x => x.id === id); if (!t) API.fail('NOT_FOUND');
    if (text) t.replies.push({ text, at: Date.now() });
    t.status = close ? 'closed' : 'answered'; AZT.set(AZT.K.tickets, all); return t;
  },

  // =================================================================
  // TƏHLÜKƏLİ / QADAĞAN ZONALAR (yalnız admin doldurur; rəsmi mənbəyə əsaslanmalıdır)
  // zone: { id, level: danger|restricted|caution, title{AZ,ENG,RU}, area, desc{...}, source, lat, lng }
  // =================================================================
  async publicZones() {
    if (API.live) return API.req('GET', '/zones');
    return AZT.get(AZT.K.zones, []);
  },
  async adminSaveZone(z) {
    if (API.live) return API.req(z.id ? 'PUT' : 'POST', '/admin/zones' + (z.id ? '/' + encodeURIComponent(z.id) : ''), z);
    const all = AZT.get(AZT.K.zones, []);
    let x = z.id && all.find(a => a.id === z.id);
    if (!x) { x = { id: z.id || 'z' + Date.now().toString(36) }; all.push(x); }
    Object.assign(x, z, { id: x.id }); AZT.set(AZT.K.zones, all); return x;
  },
  async adminDeleteZone(id) {
    if (API.live) return API.req('DELETE', '/admin/zones/' + encodeURIComponent(id));
    AZT.set(AZT.K.zones, AZT.get(AZT.K.zones, []).filter(z => z.id !== id)); return {};
  },

  // =================================================================
  // "BU GÜN": tədbirlər və yol xəbərləri (server qaydaları: backend/src/services/today.js)
  // kind: 'events' | 'road-alerts'. Vaxtlar ISO formatındadır.
  // event: { id, city, type, title{}, startsAt, venue, price, source, expiresAt, updatedAt }
  // alert: { id, city, type, title{}, desc{}, source, expiresAt, updatedAt }
  // =================================================================
  async today() {
    if (API.live) return API.req('GET', '/today');
    const active = kind => API._todayList(kind).filter(x => Date.parse(x.expiresAt) > Date.now());
    return { events: active('events'), alerts: active('road-alerts') };
  },
  async adminToday(kind) {
    return API.live ? API.req('GET', '/admin/' + kind) : API._todayList(kind);
  },
  async adminSaveToday(kind, item) {
    if (API.live) return API.req(item.id ? 'PUT' : 'POST', '/admin/' + kind + (item.id ? '/' + encodeURIComponent(item.id) : ''), item);
    const all = API._todayList(kind), now = new Date().toISOString();
    let x = item.id && all.find(a => a.id === item.id);
    if (!x) { x = { id: (kind === 'events' ? 'ev' : 'ra') + Date.now().toString(36), createdAt: now }; all.push(x); }
    Object.assign(x, item, { id: x.id, updatedAt: now, demo: false });
    if (!AZT.set(API._todayKey(kind), all)) API.fail('STORAGE_FULL');
    return x;
  },
  async adminDeleteToday(kind, id) {
    if (API.live) return API.req('DELETE', '/admin/' + kind + '/' + encodeURIComponent(id));
    AZT.set(API._todayKey(kind), API._todayList(kind).filter(x => x.id !== id)); return {};
  },
  async adminCleanToday(kind) {
    if (API.live) return API.req('DELETE', '/admin/' + kind + '/expired');
    const all = API._todayList(kind), left = all.filter(x => Date.parse(x.expiresAt) > Date.now());
    AZT.set(API._todayKey(kind), left); return { deleted: all.length - left.length };
  },
  _todayKey: kind => (kind === 'events' ? AZT.K.events : AZT.K.roadAlerts),
  _todayList(kind) {
    const by = kind === 'events' ? (a, b) => a.startsAt.localeCompare(b.startsAt) : (a, b) => b.updatedAt.localeCompare(a.updatedAt);
    return AZT.get(API._todayKey(kind), []).sort(by);
  },
  // Demo yazılar bir dəfə əlavə olunur; admin silməyibsə, vaxtı keçəndə tarixləri yenilənir
  _seedToday() {
    const now = Date.now(), H = 3600e3, iso = t => new Date(t).toISOString();
    const dates = d => {
      if (d.hours) return { expiresAt: iso(now + d.hours * H) };
      const at = (hm, plus) => Date.parse(iso(now + 4 * H).slice(0, 10) + 'T' + hm + ':00+04:00') + plus;
      const plus = at(d.to, 0) > now ? 0 : 24 * H; // bugünkü artıq bitibsə, sabaha
      return { startsAt: iso(at(d.from, plus)), expiresAt: iso(at(d.to, plus)) };
    };
    [['events', DEMO.events], ['road-alerts', DEMO.roadAlerts]].forEach(([kind, demo]) => {
      const fresh = d => { const { from, to, hours, ...item } = d; return Object.assign(item, dates(d), { demo: true, createdAt: iso(now), updatedAt: iso(now) }); };
      const saved = AZT.get(API._todayKey(kind), null);
      const list = saved ? saved.map(x => { const d = x.demo && Date.parse(x.expiresAt) <= now && demo.find(y => y.id === x.id); return d ? fresh(d) : x; }) : demo.map(fresh);
      AZT.set(API._todayKey(kind), list);
    });
  },

  // =================================================================
  // YOL YOLDAŞI (server qaydaları: backend/src/services/buddies.js)
  // post.status: open | closed. request.status: pending → accepted | declined
  // contact yalnız qəbul olunmuş müraciətdə qayıdır.
  // =================================================================
  async buddies() {
    if (API.live) return API.req('GET', '/buddies');
    const me = AZT.currentUser(), { posts, reqs, view, past } = API._buddyDb();
    return posts.filter(p => p.status === 'open' && !past(p) && !(AZT.findUser(p.userEmail) || {}).blocked).map(p => {
      const my = me && reqs.find(r => r.postId === p.id && r.userEmail === me.email);
      return Object.assign(view(p), { mine: !!me && p.userEmail === me.email, myRequest: my ? my.status : null });
    });
  },
  async myBuddies() {
    if (API.live) return API.req('GET', '/buddies/mine');
    const me = API._buddyMe(), { posts, reqs, view, past, contact } = API._buddyDb();
    return {
      posts: posts.filter(p => p.userEmail === me.email).map(p => Object.assign(view(p), { past: past(p), requests: reqs.filter(r => r.postId === p.id)
        .map(r => ({ id: r.id, name: r.name, message: r.message, status: r.status, createdAt: r.createdAt, contact: r.status === 'accepted' ? contact(r) : null })) })),
      requests: reqs.filter(r => r.userEmail === me.email).map(r => {
        const p = posts.find(x => x.id === r.postId);
        return p && { id: r.id, message: r.message, status: r.status, createdAt: r.createdAt, post: view(p), contact: r.status === 'accepted' ? contact(p) : null };
      }).filter(Boolean)
    };
  },
  async createBuddy(data) {
    if (API.live) return API.req('POST', '/buddies', data);
    await API.wait();
    const me = API._buddyMe(), { posts, past } = API._buddyDb();
    API._buddyText(data.note, data.fromCity);
    if (posts.filter(p => p.userEmail === me.email && p.status === 'open' && !past(p)).length >= 5) API.fail('TOO_MANY');
    const p = Object.assign({}, data, { id: 'bp' + Date.now().toString(36), userEmail: me.email, name: me.name, status: 'open', createdAt: Date.now() });
    AZT.set(AZT.K.buddyPosts, [p].concat(posts)); return p;
  },
  async setBuddyStatus(id, status) {
    if (API.live) return API.req('PATCH', '/buddies/' + encodeURIComponent(id), { status });
    const { posts, own } = API._buddyDb(); own(id).status = status; AZT.set(AZT.K.buddyPosts, posts);
  },
  async deleteBuddy(id) {
    if (API.live) return API.req('DELETE', '/buddies/' + encodeURIComponent(id));
    API._buddyDb().own(id); API._buddyDrop(p => p.id === id);
  },
  async joinBuddy(id, { message, phone }) {
    if (API.live) return API.req('POST', '/buddies/' + encodeURIComponent(id) + '/requests', { message, phone });
    await API.wait();
    const me = API._buddyMe(), { posts, reqs, joinable } = API._buddyDb(), p = posts.find(x => x.id === id);
    if (!p) API.fail('NOT_FOUND');
    if (p.userEmail === me.email) API.fail('OWN_POST');
    API._buddyText(message); joinable(p);
    if (reqs.some(r => r.postId === id && r.userEmail === me.email)) API.fail('ALREADY');
    AZT.set(AZT.K.buddyReqs, [{ id: 'br' + Date.now().toString(36), postId: id, userEmail: me.email, name: me.name, message, phone, status: 'pending', createdAt: Date.now() }].concat(reqs));
  },
  async answerBuddy(reqId, action) {
    if (API.live) return API.req('POST', '/buddies/requests/' + encodeURIComponent(reqId) + '/' + action);
    const { reqs, own, joinable } = API._buddyDb(), r = reqs.find(x => x.id === reqId); if (!r) API.fail('NOT_FOUND');
    const p = own(r.postId);
    if (r.status !== 'pending') API.fail('NOT_PENDING');
    if (action === 'accept') joinable(p);
    r.status = action === 'accept' ? 'accepted' : 'declined'; AZT.set(AZT.K.buddyReqs, reqs);
  },
  async withdrawBuddy(reqId) {
    if (API.live) return API.req('DELETE', '/buddies/requests/' + encodeURIComponent(reqId));
    const me = API._buddyMe();
    AZT.set(AZT.K.buddyReqs, AZT.get(AZT.K.buddyReqs, []).filter(r => !(r.id === reqId && r.userEmail === me.email && r.status !== 'declined')));
  },
  async adminBuddies() {
    if (API.live) return API.req('GET', '/admin/buddies');
    const { posts, reqs, view, past } = API._buddyDb();
    return posts.map(p => Object.assign(view(p), { author: { name: p.name, email: p.userEmail }, past: past(p), requestCount: reqs.filter(r => r.postId === p.id).length }));
  },
  async adminDeleteBuddy(id) {
    if (API.live) return API.req('DELETE', '/admin/buddies/' + encodeURIComponent(id));
    API._buddyDrop(p => p.id === id);
  },
  // ---- Test rejiminin köməkçiləri ----
  _buddyMe() { return AZT.currentUser() || API.fail('UNAUTHORIZED'); },
  _buddyDb() {
    const posts = AZT.get(AZT.K.buddyPosts, []), reqs = AZT.get(AZT.K.buddyReqs, []);
    const past = p => p.dateFrom < new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 10);
    const taken = p => reqs.filter(r => r.postId === p.id && r.status === 'accepted').length;
    return {
      posts, reqs, past,
      view: p => { const { userEmail, phone, name, ...open } = p; return Object.assign(open, { author: { name }, taken: taken(p) }); },
      contact: x => ({ name: x.name, email: x.userEmail, phone: x.phone || (AZT.findUser(x.userEmail) || {}).phone || '' }),
      own: id => { const me = API._buddyMe(); return posts.find(p => p.id === id && p.userEmail === me.email) || API.fail('NOT_FOUND'); },
      joinable: p => { if (p.status !== 'open' || past(p)) API.fail('NOT_OPEN'); if (taken(p) >= p.people) API.fail('FULL'); }
    };
  },
  _buddyText(...texts) {
    texts.forEach(t => {
      const s = String(t).replace(/\b\d{1,2}[./-]\d{1,2}[./-]20\d{2}\b|\b20\d{2}-\d{2}-\d{2}\b/g, ' | ');
      if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(s) || /\d(?:[\s().+-]*\d){8,}/.test(s)) API.fail('CONTACT_IN_TEXT');
    });
  },
  _buddyDrop(match) {
    const posts = AZT.get(AZT.K.buddyPosts, []), gone = new Set(posts.filter(match).map(p => p.id));
    AZT.set(AZT.K.buddyPosts, posts.filter(p => !gone.has(p.id)));
    AZT.set(AZT.K.buddyReqs, AZT.get(AZT.K.buddyReqs, []).filter(r => !gone.has(r.postId)));
  },
  _buddyDropUser(email) {
    API._buddyDrop(p => p.userEmail === email);
    AZT.set(AZT.K.buddyReqs, AZT.get(AZT.K.buddyReqs, []).filter(r => r.userEmail !== email));
  },

  _patch(id, fn) {
    const all = AZT.get(AZT.K.bookings, []);
    const b = all.find(x => x.id === id);
    if (!b) API.fail('NOT_FOUND');
    fn(b); b.updatedAt = Date.now();
    AZT.set(AZT.K.bookings, all);
    return b;
  }
};
