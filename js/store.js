// Sayt ilə admin paneli arasında ortaq yaddaş (brauzerin localStorage-i).
// DİQQƏT: server olmadığı üçün admin paneldə edilən dəyişikliklər yalnız həmin brauzerdə görünür.
// Dəyişiklikləri hamı üçün daimi etmək üçün admin paneldə "data.js yüklə" / "data-susa.js yüklə" ilə
// faylları ixrac edib layihədəki köhnə faylların yerinə qoyun.
// Bu fayl data.js və data-susa.js-dən SONRA yüklənməlidir. Server qoşulanda bu fayl yalnız test rejimi üçün qalır.
const AZT = {
  K: {
    overrides: 'azt_admin_overrides', // { items: {"kat|id": obyekt}, deleted: ["kat|id"] }
    users: 'azt_users',               // [{ name, email, passHash, provider, created, lastLogin, blocked }]
    session: 'azt_session',           // daxil olmuş istifadəçinin e-poçtu
    reviews: 'azt_reviews',           // { "kat|id": [{ id, name, email, rating, text, date }] }
    support: 'azt_support_log',       // [{ id, user, started, messages: [{ role, text, t, src }] }]
    settings: 'azt_settings',         // { aiKey, aiModel, supportEmail }
    adminPass: 'azt_admin_pass',      // admin parolunun heşi (yoxdursa standart parol: admin123)
    bookings: 'azt_bookings',         // test rejimində rezervlər (bax js/api.js)
    favorites: 'azt_favorites',       // sevimlilər: ["kat|id", "tour|id"]
    businesses: 'azt_businesses',     // biznes hesabları (test rejimi)
    bizSession: 'azt_biz_session',    // daxil olmuş biznesin id-si
    tours: 'azt_tours',               // tur paketləri (AzTourism + şirkətlər)
    requests: 'azt_trip_requests',    // fərdi səyahət sorğuları və təkliflər
    tickets: 'azt_tickets',           // operatora müraciətlər
    checkins: 'azt_checkins',         // check-in-lər (coin sistemi)
    coins: 'azt_coins',               // coin hərəkətləri [{ email, amount, reason, at }]
    coupons: 'azt_coupons',           // endirim kuponları
    news: 'azt_news',                 // «Bu gün»: tədbirlər və yol xəbərləri
    groups: 'azt_group_trips',        // birgə səyahət sorğuları
    blog: 'azt_blog',                 // bloq məqalələri
    popups: 'azt_popups',             // pop-up kampaniyalar
    stories: 'azt_stories',           // admin story-ləri (şəkil/video)
    featured: 'azt_featured_reviews', // ana səhifədə göstərilən rəylər (id siyahısı)
    seeded: 'azt_demo_seeded3'        // demo data yazılıbmı
  },
  DEFAULT_ADMIN_PASS: 'admin123',

  get(k, def) {
    try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; }
  },
  set(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { alert('Brauzer yaddaşı doldu. Böyük şəkilləri silin və ya şəkil yolu (images/...) istifadə edin.'); return false; }
  },

  async hash(s) {
    const str = 'azt:' + s;
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      let h = 5381;
      for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
      return 'x' + (h >>> 0).toString(16);
    }
  },

  // ---- Məkanlar ----
  applyOverrides(cd) {
    const o = AZT.get(AZT.K.overrides, null);
    if (!o || !cd) return;
    (o.deleted || []).forEach(k => {
      const [c, i] = k.split('|');
      if (cd[c]) cd[c] = cd[c].filter(x => x.id !== i);
    });
    Object.keys(o.items || {}).forEach(k => {
      const c = k.split('|')[0], it = o.items[k];
      if (!cd[c]) cd[c] = [];
      const idx = cd[c].findIndex(x => x.id === it.id);
      if (idx >= 0) cd[c][idx] = it; else cd[c].push(it);
    });
  },

  // ---- İstifadəçilər ----
  users() {
    let list = AZT.get(AZT.K.users, null);
    if (!list) {
      list = [];
      // köhnə versiyadan (azturizm_user) köçürmə
      const old = AZT.get('azturizm_user', null);
      if (old && old.email) list.push({ name: old.name || '', email: old.email, passHash: null, provider: 'email', created: Date.now(), lastLogin: null, blocked: false });
      AZT.set(AZT.K.users, list);
      if (old && localStorage.getItem('azturizm_session') === '1') localStorage.setItem(AZT.K.session, JSON.stringify(old.email));
    }
    return list;
  },
  saveUsers(list) { return AZT.set(AZT.K.users, list); },
  findUser(email) { return AZT.users().find(u => u.email === String(email || '').toLowerCase()); },
  currentUser() {
    const email = AZT.get(AZT.K.session, null);
    const u = email ? AZT.findUser(email) : null;
    return u && !u.blocked ? u : null;
  },

  // ---- Rəylər ----
  reviews() { return AZT.get(AZT.K.reviews, {}); },
  reviewsFor(catKey, id) { return AZT.reviews()[catKey + '|' + id] || []; },
  ratingOf(catKey, id) {
    const r = AZT.reviewsFor(catKey, id);
    if (!r.length) return null;
    return { avg: r.reduce((s, x) => s + Number(x.rating || 0), 0) / r.length, count: r.length };
  },

  // ---- Parametrlər ----
  settings() { return Object.assign({ aiKey: '', aiModel: 'gemini-2.5-flash', supportEmail: '' }, AZT.get(AZT.K.settings, {})); }
};

if (typeof categoryData !== 'undefined') AZT.applyOverrides(categoryData);
