// =====================================================================
// AzTourism Guide — BACKEND QATI
// Sayt və admin panel serverlə YALNIZ bu fayl vasitəsilə danışır.
//
// API_BASE boşdursa: test rejimi. Hər şey brauzerdə (localStorage) saxlanılır,
//   ödəniş simulyasiya olunur, real pul çıxılmır.
// API_BASE doludursa: bütün sorğular həmin serverə gedir (bax BACKEND-TAPSIRIQ.md).
//
// Yükləmə sırası: data.js, data-susa.js, js/store.js, js/demo-data.js, js/api.js
// =====================================================================
// Canlı saytda (GitHub Pages) Render-dəki server, öz kompüterinizdə (localhost və ya fayl kimi açanda) test rejimi.
// Backend saytı özü paylayanda bu sətri '/v1' ilə əvəz edir (backend/src/frontend.js), ona görə tək sətirdə qalmalıdır.
const API_BASE = ['', 'localhost', '127.0.0.1'].includes(location.hostname) ? '' : 'https://aztourismguide.onrender.com/v1';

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
    if (!r.ok) { const err = new Error((data && data.error && data.error.message) || ('HTTP ' + r.status)); err.code = data && data.error && data.error.code; err.status = r.status; err.dist = data && data.error && data.error.dist; throw err; }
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
  // Google girişi (js/google-auth.js): Supabase tokeni → adi sayt tokeni. Yalnız server rejimində
  async oauthLogin(accessToken) {
    const d = await API.req('POST', '/auth/oauth', { accessToken });
    localStorage.setItem(API.TOKEN_KEY, d.token); return d.user;
  },
  async logout() {
    if (API.live) { try { await API.req('POST', '/auth/logout'); } catch (e) {} localStorage.removeItem(API.TOKEN_KEY); return; }
    localStorage.removeItem(AZT.K.session);
  },
  async me() {
    if (API.live) { if (!localStorage.getItem(API.TOKEN_KEY)) return null; try { return await API.req('GET', '/auth/me'); } catch (e) { if (e.status === 401) localStorage.removeItem(API.TOKEN_KEY); return null; } }
    const u = AZT.currentUser(); return u ? API._pub(u) : null;
  },
  async deleteAccount() {
    if (API.live) { await API.req('DELETE', '/auth/me'); localStorage.removeItem(API.TOKEN_KEY); return; }
    const u = AZT.currentUser();
    if (u) AZT.saveUsers(AZT.users().filter(x => x.email !== u.email));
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
        place: it.place, date: it.date || '', time: it.time || '', dateTo: it.dateTo || (it.days > 1 ? (() => { const x = new Date(it.date + 'T12:00:00'); x.setDate(x.getDate() + it.days - 1); return x.toISOString().slice(0, 10); })() : ''), days: it.days || null, guests: Number(it.guests) || 1,
        roomType: it.roomType || '', service: it.service || '', note: it.note || '', contact, lang: lang || 'AZ',
        payment: { method: it.place && it.place.type === 'companion' ? 'tip' : paymentMethod, amount: null, currency: 'AZN', status: 'unpaid', paidAt: null, ref: null },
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
  // BAŞLANĞIC (test rejimində demo datanı bir dəfə yazır)
  // =================================================================
  async init() {
    if (API.live || AZT.get(AZT.K.seeded, false) || typeof DEMO === 'undefined') return;
    const ph = await AZT.hash('demo123');
    const biz = AZT.get(AZT.K.businesses, []);
    DEMO.businesses.forEach(b => { const ex = biz.find(x => x.id === b.id); if (ex && b.hours && !ex.hours) ex.hours = b.hours; if (!ex) biz.push(Object.assign({ status: 'approved', created: Date.now(), passHash: ph, demo: true, services: [], gallery: [], cover: '', address: '', lat: null, lng: null }, b)); });
    AZT.set(AZT.K.businesses, biz);
    const tours = AZT.get(AZT.K.tours, []);
    DEMO.tours.concat(DEMO.experiences || []).forEach(t => { const i = tours.findIndex(x => x.id === t.id); const o = Object.assign({ active: true, demo: true, created: Date.now() }, t); if (i < 0) tours.push(o); else if (tours[i].demo) tours[i] = Object.assign(tours[i], { lastMinute: t.lastMinute }); });
    AZT.set(AZT.K.tours, tours);
    if (!AZT.get(AZT.K.popups, null)) AZT.set(AZT.K.popups, DEMO.popups || []);
    const news = AZT.get(AZT.K.news, []); (DEMO.news || []).forEach(n => { if (!news.some(x => x.id === n.id)) news.push(Object.assign({ createdAt: Date.now(), updatedAt: Date.now(), expiresAt: Date.now() + 7 * 864e5 }, n)); }); AZT.set(AZT.K.news, news);
    AZT.set(AZT.K.seeded, true);
  },

  // =================================================================
  // MƏKANLAR
  // Server rejimində data.js boş göndərilir, məkanlar bazadan gəlir və admin dəyişiklikləri bazaya yazılır.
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
      const body = Object.assign({ phones: [], instagram: '', tiktok: '', hidden: false, hours: null, lat: null, lng: null }, item);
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
    const out = [], all = AZT.reviews(), feat = AZT.get(AZT.K.featured, []);
    Object.keys(all).forEach(k => { const [cat, pid] = k.split('|'); (all[k] || []).forEach(r => out.push(Object.assign({ cat, pid, featured: feat.includes(r.id) }, r))); });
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
    AZT.saveUsers(AZT.users().filter(x => x.email !== email));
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
  _pubBiz(b) { const o = Object.assign({}, b); delete o.passHash; delete o.qrToken; return o; },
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
      university: data.university || '', faculty: data.faculty || '', course: data.course || '', languages: data.languages || [], ticket: data.ticket || '',
      vehicle: data.vehicle || '', seats: Number(data.seats) || null, whatsapp: data.whatsapp || '', route: data.route || { AZ: '', ENG: '', RU: '' },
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
    if (API.live) { try { await API.req('POST', '/biz/logout'); } catch (e) {} localStorage.removeItem(API.BIZ_TOKEN_KEY); return; }
    localStorage.removeItem(AZT.K.bizSession);
  },
  async bizMe() {
    if (API.live) { if (!localStorage.getItem(API.BIZ_TOKEN_KEY)) return null; try { return await API.req('GET', '/biz/me'); } catch (e) { if (e.status === 401) localStorage.removeItem(API.BIZ_TOKEN_KEY); return null; } }
    const id = localStorage.getItem(AZT.K.bizSession);
    const b = id && AZT.get(AZT.K.businesses, []).find(x => x.id === id);
    return b ? API._pubBiz(b) : null;
  },
  async bizUpdate(patch) {
    if (API.live) return API.req('PATCH', '/biz/me', patch);
    const list = AZT.get(AZT.K.businesses, []), id = localStorage.getItem(AZT.K.bizSession), b = list.find(x => x.id === id);
    if (!b) API.fail('UNAUTHORIZED');
    ['name', 'city', 'phone', 'address', 'instagram', 'website', 'desc', 'cover', 'gallery', 'services', 'lat', 'lng', 'contactName', 'hours', 'university', 'faculty', 'course', 'languages', 'ticket', 'acceptsCoupons', 'vehicle', 'seats', 'whatsapp', 'route'].forEach(k => { if (patch[k] !== undefined) b[k] = patch[k]; });
    if (!AZT.set(AZT.K.businesses, list)) API.fail('STORAGE_FULL');
    return API._pubBiz(b);
  },
  async adminBusinesses() {
    if (API.live) return API.req('GET', '/admin/businesses');
    return AZT.get(AZT.K.businesses, []).map(API._pubBiz).sort((a, b) => b.created - a.created);
  },
  // Tələbə bileti gizlidir: server onu yalnız adminə, ayrıca sorğu ilə verir
  async adminBizTicket(b) { return API.live ? (await API.req('GET', '/admin/businesses/' + encodeURIComponent(b.id) + '/ticket')).image : b.ticket; },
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
    const q = await API.requestQuota(); if (q.limit !== null && q.used >= q.limit) API.fail('LIMIT');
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
    return AZT.get(AZT.K.bookings, []).filter(b => b.place.bizId === id || b.place.id === id || ((b.place.catKey === 'tours' || b.place.catKey === 'experiences') && tourIds.has(b.place.id))).sort((a, b) => b.createdAt - a.createdAt);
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
  // «BU GÜN»: tədbirlər və yol xəbərləri (admin yazır; vaxtı keçən özü silinir)
  // news: { id, kind: event|road, city, title{}, desc{}, place, price, startAt, expiresAt, source, createdAt, updatedAt }
  // =================================================================
  async publicNews(city) {
    if (API.live) return API.req('GET', '/news?city=' + encodeURIComponent(city));
    const now = Date.now(), all = AZT.get(AZT.K.news, []);
    const alive = all.filter(n => !n.expiresAt || n.expiresAt > now);
    if (alive.length !== all.length) AZT.set(AZT.K.news, alive);
    return alive.filter(n => n.city === city || n.city === 'both').sort((a, b) => (a.startAt || a.createdAt) - (b.startAt || b.createdAt));
  },
  async adminNews() { if (API.live) return API.req('GET', '/admin/news'); return AZT.get(AZT.K.news, []).sort((a, b) => b.updatedAt - a.updatedAt); },
  async adminSaveNews(n) {
    if (API.live) return API.req(n.id ? 'PUT' : 'POST', '/admin/news' + (n.id ? '/' + encodeURIComponent(n.id) : ''), n);
    const all = AZT.get(AZT.K.news, []); let x = n.id && all.find(a => a.id === n.id);
    if (!x) { x = { id: 'n' + Date.now().toString(36), createdAt: Date.now() }; all.push(x); }
    Object.assign(x, n, { id: x.id, updatedAt: Date.now() }); AZT.set(AZT.K.news, all); return x;
  },
  async adminDeleteNews(id) { if (API.live) return API.req('DELETE', '/admin/news/' + encodeURIComponent(id)); AZT.set(AZT.K.news, AZT.get(AZT.K.news, []).filter(n => n.id !== id)); return {}; },

  // =================================================================
  // TƏLƏBƏ YOL YOLDAŞLARI (biznes növü: student; tələbə bileti ilə yoxlanılır)
  // =================================================================
  async publicCompanions() {
    if (API.live) return API.req('GET', '/companions');
    return AZT.get(AZT.K.businesses, []).filter(b => b.type === 'student' && b.status === 'approved').map(b => { const o = API._pubBiz(b); delete o.ticket; return o; });
  },

  // =================================================================
  // BİRGƏ SƏYAHƏT (insanlar özləri təşkil edir; sayt profilləri təsdiqləmir)
  // trip: { id, ownerEmail, ownerName, city, dateFrom, dateTo, max, estCost, note, members:[{email,name,phone}], status: open|full|cancelled }
  // Telefonlar yalnız qrup üzvlərinə göstərilir.
  // =================================================================
  async groupTrips() {
    if (API.live) return API.req('GET', '/group-trips');
    const today = new Date().toISOString().slice(0, 10), me = AZT.currentUser();
    return AZT.get(AZT.K.groups, []).filter(g => g.status !== 'cancelled' && g.dateTo >= today).map(g => {
      const member = me && g.members.some(m => m.email === me.email);
      return Object.assign({}, g, { members: g.members.map(m => ({ name: m.name, email: member ? m.email : null, phone: member ? m.phone : null })), isMember: !!member, isOwner: !!(me && g.ownerEmail === me.email) });
    }).sort((a, b) => a.dateFrom.localeCompare(b.dateFrom));
  },
  async createGroupTrip(t) {
    if (API.live) return API.req('POST', '/group-trips', t);
    const me = AZT.currentUser(); if (!me) API.fail('UNAUTHORIZED');
    const g = Object.assign({}, t, { id: 'g' + Date.now().toString(36), ownerEmail: me.email, ownerName: me.name, status: 'open', createdAt: Date.now(),
      members: [{ email: me.email, name: me.name, phone: t.phone || me.phone || '' }] });
    delete g.phone;
    const all = AZT.get(AZT.K.groups, []); all.push(g); AZT.set(AZT.K.groups, all); return g;
  },
  async joinGroupTrip(id, phone) {
    if (API.live) return API.req('POST', '/group-trips/' + encodeURIComponent(id) + '/join', { phone, acceptedDisclaimer: true });
    const me = AZT.currentUser(); if (!me) API.fail('UNAUTHORIZED');
    return API._patchGroup(id, g => {
      if (g.members.some(m => m.email === me.email)) return;
      if (g.status !== 'open' || g.members.length >= g.max) API.fail('FULL');
      g.members.push({ email: me.email, name: me.name, phone: phone || me.phone || '', joinedAt: Date.now() });
      if (g.members.length >= g.max) g.status = 'full';
    });
  },
  async leaveGroupTrip(id) {
    if (API.live) return API.req('POST', '/group-trips/' + encodeURIComponent(id) + '/leave');
    const me = AZT.currentUser();
    return API._patchGroup(id, g => {
      if (g.ownerEmail === me.email) { g.status = 'cancelled'; return; }
      g.members = g.members.filter(m => m.email !== me.email); if (g.members.length < g.max && g.status === 'full') g.status = 'open';
    });
  },
  async adminGroupTrips() { if (API.live) return API.req('GET', '/admin/group-trips'); return AZT.get(AZT.K.groups, []).sort((a, b) => b.createdAt - a.createdAt); },
  async adminDeleteGroupTrip(id) { if (API.live) return API.req('DELETE', '/admin/group-trips/' + encodeURIComponent(id)); AZT.set(AZT.K.groups, AZT.get(AZT.K.groups, []).filter(g => g.id !== id)); return {}; },
  _patchGroup(id, fn) { const all = AZT.get(AZT.K.groups, []), g = all.find(x => x.id === id); if (!g) API.fail('NOT_FOUND'); fn(g); AZT.set(AZT.K.groups, all); return g; },

  // =================================================================
  // ABUNƏ PAKETLƏRİ: free | plus | pro (qiymətlər və limitlər js/config.js → PLANS)
  // =================================================================
  async mySubscription() {
    if (API.live) return API.req('GET', '/subscription');
    const me = AZT.currentUser(); if (!me) return { plan: 'free' };
    const active = me.plan && me.plan !== 'free' && (!me.planUntil || me.planUntil > Date.now());
    return { plan: active ? me.plan : 'free', until: active ? me.planUntil : null };
  },
  // Real rejimdə server bankda ödəniş sessiyası yaradır və { paymentUrl } qaytarır (rezerv ödənişi kimi)
  async subscribe(plan) {
    if (API.live && plan === 'free') return API.req('POST', '/subscription', { plan });
    if (API.live) return API.req('POST', '/subscription', { plan, returnUrl: location.href.split('#')[0] + '#/plans' });
    return { paymentUrl: null, test: true };
  },
  async _testSubscribe(plan) {
    const list = AZT.users(), me = AZT.currentUser(), u = me && list.find(x => x.email === me.email); if (!u) API.fail('UNAUTHORIZED');
    u.plan = plan; u.planSince = Date.now(); u.planUntil = plan === 'free' ? null : Date.now() + 30 * 864e5; AZT.saveUsers(list); return API.mySubscription();
  },
  async requestQuota() {
    if (API.live) return API.req('GET', '/trip-requests/quota');
    const me = AZT.currentUser(); if (!me) return { used: 0, limit: PLANS.free.requestsPerWeek };
    const sub = await API.mySubscription(), limit = (PLANS[sub.plan] || PLANS.free).requestsPerWeek;
    const used = AZT.get(AZT.K.requests, []).filter(r => r.userEmail === me.email && r.createdAt > Date.now() - 7 * 864e5).length;
    return { used, limit, plan: sub.plan };
  },



  // =================================================================
  // NƏQLİYYAT: 8 nəfərlik Vitalar (biznes tipi "transport")
  // =================================================================
  async publicTransport() {
    if (API.live) return API.req('GET', '/transport');
    return AZT.get(AZT.K.businesses, []).filter(b => b.type === 'transport' && b.status === 'approved').map(API._pubBiz);
  },

  // =================================================================
  // BLOQ (məqalələri komanda özü yazır)
  // post: { id, slug, title{AZ,ENG,RU}, excerpt{}, body{}, cover, author, date, tags[], published }
  // =================================================================
  async publicBlog() {
    if (API.live) return API.req('GET', '/blog');
    return AZT.get(AZT.K.blog, []).filter(p => p.published).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  },
  async adminBlog() { if (API.live) return API.req('GET', '/admin/blog'); return AZT.get(AZT.K.blog, []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')); },
  async adminSaveBlog(p) {
    if (API.live) return API.req(p.id ? 'PUT' : 'POST', '/admin/blog' + (p.id ? '/' + p.id : ''), p);
    const all = AZT.get(AZT.K.blog, []);
    const slug = (p.slug || (p.title && (p.title.ENG || p.title.AZ)) || 'post').toLowerCase().replace(/[əƏ]/g, 'e').replace(/[ıİ]/g, 'i').replace(/[öÖ]/g, 'o').replace(/[üÜ]/g, 'u').replace(/[şŞ]/g, 's').replace(/[çÇ]/g, 'c').replace(/[ğĞ]/g, 'g').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'post';
    let x = p.id ? all.find(y => y.id === p.id) : null;
    if (!x) { x = { id: 'bl-' + Date.now().toString(36), created: Date.now() }; all.push(x); }
    Object.assign(x, p, { id: x.id, slug: all.some(y => y !== x && y.slug === slug) ? slug + '-' + x.id.slice(-4) : slug, updated: Date.now() });
    AZT.set(AZT.K.blog, all); return x;
  },
  async adminDeleteBlog(id) { if (API.live) return API.req('DELETE', '/admin/blog/' + id); AZT.set(AZT.K.blog, AZT.get(AZT.K.blog, []).filter(p => p.id !== id)); },

  // =================================================================
  // POP-UP KAMPANİYALAR
  // popup: { id, title{}, text{}, btn{}, link, image, active, start, end, every: 'day'|'session'|'once' }
  // =================================================================
  async publicPopup() {
    if (API.live) return API.req('GET', '/popup');
    const now = Date.now();
    return AZT.get(AZT.K.popups, []).find(p => p.active && (!p.start || p.start <= now) && (!p.end || p.end >= now)) || null;
  },
  async adminPopups() { if (API.live) return API.req('GET', '/admin/popups'); return AZT.get(AZT.K.popups, []); },
  async adminSavePopup(p) {
    if (API.live) return API.req(p.id ? 'PUT' : 'POST', '/admin/popups' + (p.id ? '/' + p.id : ''), p);
    const all = AZT.get(AZT.K.popups, []); let x = p.id ? all.find(y => y.id === p.id) : null;
    if (!x) { x = { id: 'pp-' + Date.now().toString(36) }; all.push(x); }
    Object.assign(x, p, { id: x.id }); if (x.active) all.forEach(y => { if (y !== x) y.active = false; }); // eyni anda bir kampaniya
    AZT.set(AZT.K.popups, all); return x;
  },
  async adminDeletePopup(id) { if (API.live) return API.req('DELETE', '/admin/popups/' + id); AZT.set(AZT.K.popups, AZT.get(AZT.K.popups, []).filter(p => p.id !== id)); },

  // =================================================================
  // STORY-LƏR (admin əlavə edir; turlar/endirimlər avtomatik əlavə olunur)
  // story: { id, group: 'deals'|'our'|'partners'|'exp'|'transport'|'custom', title{}, media, mediaType: 'image'|'video', link, active, order }
  // =================================================================
  async publicStories() { if (API.live) return API.req('GET', '/stories'); return AZT.get(AZT.K.stories, []).filter(s => s.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0)); },
  async adminStories() { if (API.live) return API.req('GET', '/admin/stories'); return AZT.get(AZT.K.stories, []); },
  async adminSaveStory(s) {
    if (API.live) return API.req(s.id ? 'PUT' : 'POST', '/admin/stories' + (s.id ? '/' + s.id : ''), s);
    const all = AZT.get(AZT.K.stories, []); let x = s.id ? all.find(y => y.id === s.id) : null;
    if (!x) { x = { id: 'st-' + Date.now().toString(36), created: Date.now() }; all.push(x); }
    Object.assign(x, s, { id: x.id }); AZT.set(AZT.K.stories, all); return x;
  },
  async adminDeleteStory(id) { if (API.live) return API.req('DELETE', '/admin/stories/' + id); AZT.set(AZT.K.stories, AZT.get(AZT.K.stories, []).filter(s => s.id !== id)); },

  // =================================================================
  // RƏY KARUSELİ: yalnız real istifadəçi rəyləri. Admin seçir; seçilməyibsə 4–5 ulduzlu rəylər
  // =================================================================
  async testimonials() {
    if (API.live) return API.req('GET', '/testimonials');
    const all = AZT.reviews(), feat = AZT.get(AZT.K.featured, []), out = [];
    Object.entries(all).forEach(([key, list]) => (list || []).forEach(r => out.push(Object.assign({ key }, r))));
    const chosen = feat.length ? out.filter(r => feat.includes(r.id)) : out.filter(r => r.rating >= 4 && String(r.text || '').trim().length >= 20);
    return chosen.sort((a, b) => b.rating - a.rating || b.date - a.date).slice(0, 12);
  },
  async adminToggleFeatured(id) {
    if (API.live) return API.req('POST', '/admin/reviews/' + id + '/feature');
    const f = AZT.get(AZT.K.featured, []); const i = f.indexOf(id); if (i < 0) f.push(id); else f.splice(i, 1); AZT.set(AZT.K.featured, f); return f;
  },

  // =================================================================
  // COIN VƏ KOLLEKSİYA: check-in, seriya, nişanlar, mağaza, kuponlar
  // Real rejimdə BÜTÜN yoxlamalar serverdə aparılır (koordinatı server öz bazasından götürür).
  // =================================================================
  _dist(a, b) { const R = 6371000, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng);
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); },
  _day(t) { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  _bizPlaceKey(b) { const m = { hotel: 'hotels', guesthouse: 'guesthouses', restaurant: 'restaurants' }; return m[b.type] ? m[b.type] + '_' + b.city + '|' + b.id : 'biz|' + b.id; },
  // data: { placeKey, placeName, placeLat, placeLng, lat, lng, accuracy, method: 'gps'|'photo'|'qr'|'test', photoTakenAt, bizId, token }
  async checkIn(data) {
    if (API.live) return API.req('POST', '/checkins', data);
    const me = AZT.currentUser(); if (!me) API.fail('UNAUTHORIZED');
    const now = Date.now(), today = API._day(now);
    let key = data.placeKey, name = data.placeName, target = (data.placeLat && data.placeLng) ? { lat: data.placeLat, lng: data.placeLng } : null, bizId = null;
    if (data.method === 'qr') {
      const b = AZT.get(AZT.K.businesses, []).find(x => x.id === data.bizId && x.status === 'approved');
      if (!b || !b.qrToken || b.qrToken !== data.token) API.fail('BAD_QR');
      key = API._bizPlaceKey(b); name = b.name; bizId = b.id; target = b.lat && b.lng ? { lat: b.lat, lng: b.lng } : null;
    }
    const all = AZT.get(AZT.K.checkins, []), mine = all.filter(c => c.email === me.email && !c.revoked);
    if (mine.some(c => c.placeKey === key && API._day(c.at) === today)) API.fail('ALREADY_TODAY');
    if (mine.filter(c => API._day(c.at) === today).length >= REWARDS.dailyLimit) API.fail('DAILY_LIMIT');
    let dist = null;
    if (data.method !== 'test') {
      if (data.method === 'photo' && (!data.photoTakenAt || now - data.photoTakenAt > REWARDS.photoMaxAgeMin * 60000)) API.fail('OLD_PHOTO');
      if (target) {
        if (!(data.lat && data.lng)) API.fail('NO_GPS');
        if (data.accuracy > REWARDS.maxAccuracyM) API.fail('GPS_WEAK');
        dist = Math.round(API._dist(target, data));
        if (dist > REWARDS.radiusM + Math.min(data.accuracy || 0, 50)) { const e = new Error('TOO_FAR'); e.code = 'TOO_FAR'; e.dist = dist; throw e; }
      } else if (data.method !== 'qr') API.fail('NO_COORDS'); // koordinatı olmayan məkanda yalnız QR ilə
      const last = mine.filter(c => c.lat && c.lng).sort((a, b) => b.at - a.at)[0];
      if (last && data.lat && data.lng) { const h = (now - last.at) / 36e5, km = API._dist(last, data) / 1000; if (h > 0 && km > 2 && km / h > REWARDS.maxSpeedKmh) API.fail('TOO_FAST'); }
    }
    // Bonus: ardıcıl gün seriyası və ya bir gündə N fərqli məkan → 2x
    const days = new Set(mine.map(c => API._day(c.at))); days.add(today);
    let streak = 0; for (let t = now; days.has(API._day(t)); t -= 864e5) streak++;
    const placesToday = new Set(mine.filter(c => API._day(c.at) === today).map(c => c.placeKey)).size + 1;
    const firstToday = !mine.some(c => API._day(c.at) === today);
    const streakBonus = firstToday && streak > 1 && streak % REWARDS.streakDays === 0, placeBonus = placesToday === REWARDS.placesPerDay;
    const coins = REWARDS.checkinCoins * (streakBonus || placeBonus ? 2 : 1);
    const c = { id: 'ci-' + now.toString(36), email: me.email, userName: me.name, placeKey: key, placeName: name, bizId, at: now, method: data.method,
      lat: data.lat || null, lng: data.lng || null, accuracy: data.accuracy || null, dist, coins, bonus: streakBonus ? 'streak' : placeBonus ? 'places' : null };
    all.push(c); AZT.set(AZT.K.checkins, all);
    API._addCoins(me.email, coins, 'checkin', name);
    const before = API._badgesOf(me.email, mine), after = API._badgesOf(me.email, mine.concat([c]));
    return { checkin: c, coins, bonus: c.bonus, streak, newBadges: after.filter(x => !before.includes(x)) };
  },
  _addCoins(email, amount, reason, note) { const l = AZT.get(AZT.K.coins, []); l.push({ id: 'cn-' + Date.now().toString(36) + l.length, email, amount, reason, note: note || '', at: Date.now() }); AZT.set(AZT.K.coins, l); },
  _badgesOf(email, checkins) {
    const keys = new Set(checkins.map(c => c.placeKey)), out = [];
    REWARD_BADGES.forEach(b => { if (b.places && b.places.some(k => keys.has(k))) out.push(b.id); });
    const days = [...new Set(checkins.map(c => API._day(c.at)))].sort();
    let best = 0, run = 0, prev = null; days.forEach(d => { run = prev && (new Date(d) - new Date(prev)) === 864e5 ? run + 1 : 1; best = Math.max(best, run); prev = d; });
    if (best >= REWARDS.streakDays) out.push('xaribulbul');
    if (checkins.length >= 10 || AZT.get(AZT.K.coins, []).some(x => x.email === email && x.reason === 'shop:b-at')) out.push('at');
    return out;
  },
  async myRewards() {
    if (API.live) return API.req('GET', '/rewards');
    const me = AZT.currentUser(); if (!me) API.fail('UNAUTHORIZED');
    const checkins = AZT.get(AZT.K.checkins, []).filter(c => c.email === me.email && !c.revoked).sort((a, b) => b.at - a.at);
    const ledger = AZT.get(AZT.K.coins, []).filter(x => x.email === me.email).sort((a, b) => b.at - a.at);
    const days = new Set(checkins.map(c => API._day(c.at)));
    let streak = 0; for (let t = Date.now() - (days.has(API._day(Date.now())) ? 0 : 864e5); days.has(API._day(t)); t -= 864e5) streak++;
    const today = API._day(Date.now());
    return { balance: ledger.reduce((s, x) => s + x.amount, 0), ledger, checkins, streak, placesToday: new Set(checkins.filter(c => API._day(c.at) === today).map(c => c.placeKey)).size,
      badges: API._badgesOf(me.email, checkins), coupons: AZT.get(AZT.K.coupons, []).filter(x => x.email === me.email).sort((a, b) => b.createdAt - a.createdAt) };
  },
  async redeem(itemId) {
    if (API.live) return API.req('POST', '/rewards/redeem', { itemId });
    const me = AZT.currentUser(); if (!me) API.fail('UNAUTHORIZED');
    const it = REWARD_SHOP.find(x => x.id === itemId); if (!it || it.available === false) API.fail('NOT_AVAILABLE');
    const r = await API.myRewards();
    if (r.balance < it.cost) API.fail('NOT_ENOUGH');
    if (it.kind === 'badge' && r.badges.includes(it.badge)) API.fail('HAVE_IT');
    API._addCoins(me.email, -it.cost, 'shop:' + it.id, it.name.AZ);
    if (it.kind === 'coupon') {
      const rnd = () => Math.random().toString(36).slice(2, 6).toUpperCase();
      const cp = { code: 'AZT-' + rnd() + '-' + rnd(), email: me.email, userName: me.name, itemId: it.id, scope: it.scope, percent: it.percent, createdAt: Date.now(), expiresAt: Date.now() + REWARDS.couponDays * 864e5, usedAt: null, usedBy: null };
      const l = AZT.get(AZT.K.coupons, []); l.push(cp); AZT.set(AZT.K.coupons, l); return { coupon: cp };
    }
    return { ok: true };
  },
  // Biznes: check-in QR kodu və kupon yoxlama
  async bizQr(regenerate) {
    if (API.live) return API.req('POST', '/biz/qr', { regenerate: !!regenerate });
    const list = AZT.get(AZT.K.businesses, []), b = list.find(x => x.id === localStorage.getItem(AZT.K.bizSession)); if (!b) API.fail('UNAUTHORIZED');
    if (!b.qrToken || regenerate) { b.qrToken = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); AZT.set(AZT.K.businesses, list); }
    return { bizId: b.id, token: b.qrToken };
  },
  async bizCheckCoupon(code, use) {
    if (API.live) return API.req('POST', '/biz/coupons/' + (use ? 'use' : 'check'), { code });
    const b = AZT.get(AZT.K.businesses, []).find(x => x.id === localStorage.getItem(AZT.K.bizSession)); if (!b) API.fail('UNAUTHORIZED');
    const l = AZT.get(AZT.K.coupons, []), cp = l.find(x => x.code === String(code || '').trim().toUpperCase());
    if (!cp) API.fail('NOT_FOUND');
    const scopeOk = cp.scope === 'restaurant' ? b.type === 'restaurant' : ['hotel', 'guesthouse'].includes(b.type);
    const state = cp.usedAt ? 'used' : cp.expiresAt < Date.now() ? 'expired' : !scopeOk ? 'scope' : 'valid';
    if (use && state === 'valid') { cp.usedAt = Date.now(); cp.usedBy = b.id; cp.usedByName = b.name; AZT.set(AZT.K.coupons, l); return { coupon: cp, state: 'used_now' }; }
    return { coupon: cp, state };
  },
  async adminCheckins() { if (API.live) return API.req('GET', '/admin/checkins'); return AZT.get(AZT.K.checkins, []).slice().sort((a, b) => b.at - a.at); },
  async adminCoupons() { if (API.live) return API.req('GET', '/admin/coupons'); return AZT.get(AZT.K.coupons, []).slice().sort((a, b) => b.createdAt - a.createdAt); },
  async adminRevokeCheckin(id) {
    if (API.live) return API.req('POST', '/admin/checkins/' + id + '/revoke');
    const all = AZT.get(AZT.K.checkins, []), c = all.find(x => x.id === id); if (!c || c.revoked) return;
    c.revoked = true; AZT.set(AZT.K.checkins, all); API._addCoins(c.email, -c.coins, 'revoked', c.placeName);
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
