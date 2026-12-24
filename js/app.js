// =====================================================================
// AzTurizm Guide — əsas tətbiq: vəziyyət, köməkçilər, naviqasiya,
// ana səhifə, kəşf et, detal, rəylər, giriş, dəstək, dil/tema.
// =====================================================================
let currentLang = 'AZ';
let currentUser = null, isLoggedIn = false;
let currentPageId = 'p_home', currentDetail = null;
let routeItems = [], favs = [], allTours = [], allBiz = [];
let authMode = 'register', afterLogin = null, revStars = 0;
try { routeItems = JSON.parse(localStorage.getItem('azturizm_route')) || []; } catch (e) {}

const T = () => translations[currentLang];
const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null) ? o[k] : '');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = obj => (obj && typeof obj === 'object' ? (obj[currentLang] || obj.AZ || '') : (obj || ''));
const routeKey = (c, i) => c + '|' + i;
const isAdmin = () => !!(currentUser && ADMIN_EMAILS.includes(String(currentUser.email).toLowerCase()));
const cityName = c => c === 'susa' ? T().city_susa : c === 'xankendi' ? T().city_xankendi : T().opt_both;
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

// Kateqoriyalar (qonaq evləri biznes panelindən gəlir)
const CAT_TYPES = [
  { k: 'landmarks', icon: 'fa-landmark', t: 'cat_landmarks' },
  { k: 'restaurants', icon: 'fa-utensils', t: 'cat_restaurants' },
  { k: 'hotels', icon: 'fa-hotel', t: 'cat_hotels' },
  { k: 'guesthouses', icon: 'fa-house-chimney', t: 'cat_guesthouses' },
  { k: 'parks', icon: 'fa-tree', t: 'cat_parks' },
  { k: 'beauty', icon: 'fa-scissors', t: 'cat_beauty' }
];
// Məkan datası yükləndikdən sonra (data.js və ya server) eyni qaydalarla hazırlanır
function normalizePlaces() {
  ['xankendi', 'susa'].forEach(c => CAT_TYPES.forEach(t => { if (!categoryData[t.k + '_' + c]) categoryData[t.k + '_' + c] = []; }));
  // Podyumpark saytdan çıxarılıb; admin paneldə gizlədilənlər görünmür
  if (categoryData.parks_xankendi) categoryData.parks_xankendi = categoryData.parks_xankendi.filter(x => x.id !== 'podyumpark-xankendi');
  Object.keys(categoryData).forEach(k => { categoryData[k] = (categoryData[k] || []).filter(x => !x.hidden); });
  const zp = (categoryData.parks_xankendi || []).find(x => x.id === 'xankendi-zefer-parki');
  if (zp && !zp.img) { zp.img = 'images/zefer-parki.jpg'; zp.gallery = ['images/zefer-parki.jpg']; }
}
normalizePlaces();

// Təsdiqlənmiş bizneslər (otel, qonaq evi, restoran) saytda məkan kimi görünür
function mergeBusinesses(list) {
  const map = { hotel: 'hotels', guesthouse: 'guesthouses', restaurant: 'restaurants' };
  list.forEach(b => {
    const type = map[b.type]; if (!type || !b.city) return;
    const catKey = type + '_' + b.city;
    const d = b.desc || {};
    const first = s => String(s || '').split(/(?<=[.!?])\s/)[0];
    const item = { id: b.id, bizId: b.id, img: b.cover || '', gallery: b.gallery && b.gallery.length ? b.gallery : (b.cover ? [b.cover] : []),
      name: { AZ: b.name, ENG: b.name, RU: b.name }, short: { AZ: first(d.AZ), ENG: first(d.ENG || d.AZ), RU: first(d.RU || d.AZ) }, desc: d,
      phones: b.phone ? [b.phone] : [], instagram: b.instagram || '', website: b.website || '', address: b.address || '', services: b.services || [], lat: b.lat, lng: b.lng, demo: !!b.demo };
    categoryData[catKey] = (categoryData[catKey] || []).filter(x => x.id !== b.id).concat(item);
  });
}

// Hər hansı açar üzrə obyekt: "kat|id", "tours|id"
function getEntity(catKey, id) {
  if (catKey === 'tours') { const t = allTours.find(x => x.id === id); return t ? tourAsItem(t) : null; }
  return (categoryData[catKey] || []).find(x => x.id === id) || null;
}
const findItem = getEntity;
function tourAsItem(t) {
  const first = (t.program || [])[0];
  const it = first ? getEntity(first[1], first[2]) : null;
  return { id: t.id, img: t.cover || (it ? itemImg(it) : ''), gallery: t.gallery || [], name: t.title, short: t.desc, desc: t.desc, phones: ownerPhone(t) ? [ownerPhone(t)] : [], tour: t };
}
function ownerPhone(t) { const b = allBiz.find(x => x.id === t.owner); return b ? b.phone : ''; }
const itemImg = it => it.img || ('images/' + it.id + '-1.jpg');

// ---- Şəkilsiz məkanlar üçün illüstrasiya ----
function placeholderKind(catKey, id) {
  const cat = String(catKey);
  const item = (categoryData[cat] || []).find(x => x.id === id);
  const n = item && item.name ? String(item.name.AZ || '').toLocaleLowerCase('az') : '';
  if (cat.startsWith('restaurants')) return /kafe|kofee|cafe|çay|şirniyyat|lounge/.test(n) ? 'cafe' : 'restaurant';
  if (cat.startsWith('hotels') || cat.startsWith('guesthouses')) return 'hotel';
  if (cat.startsWith('beauty')) return 'beauty';
  if (/dağ/.test(n)) return 'mountain';
  if (/kurqan/.test(n)) return 'mound';
  if (/karvansara|məscid|qala|bürc|saray|hamam|kilsə|ev/.test(n)) return 'historic';
  if (cat.startsWith('parks') || /bağ|düz|park/.test(n)) return 'park';
  if (/mərkəz/.test(n)) return 'modern';
  return 'historic';
}
const AI_NAMES = { restaurant: ['restaurant', 'restoran'], cafe: ['cafe', 'kafe', 'cay-evi'], hotel: ['hotel', 'otel'], beauty: ['beauty', 'gozellik'], mountain: ['mountain', 'dag'], mound: ['mound', 'kurqan'], historic: ['historic', 'tarixi'], park: ['park'], modern: ['modern', 'biznes'] };
function imgFallback(el, catKey, id) {
  const names = [];
  (AI_NAMES[placeholderKind(catKey, id)] || []).forEach(n => ['ai/', ''].forEach(dir => ['jpg', 'png', 'jpeg', 'webp'].forEach(ext => names.push('images/' + dir + n + '.' + ext))));
  const i = Number(el.dataset.step || 0);
  if (i < names.length) { el.dataset.step = i + 1; el.src = names[i]; }
  else { el.onerror = null; el.src = placeholderFor(catKey, id); }
}
function placeholderFor(catKey, id) {
  const win = (x, y, w, h, c) => { let o = ''; for (let yy = y + 10; yy < y + h - 12; yy += 20) for (let xx = x + 10; xx < x + w - 12; xx += 18) o += `<rect x="${xx}" y="${yy}" width="10" height="12" rx="1" fill="${c}"/>`; return o; };
  const sky = (a, b) => `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="240" fill="url(#s)"/>`;
  const scenes = {
    restaurant: `<rect width="400" height="240" fill="#f3ecd9"/><rect y="168" width="400" height="72" fill="#7a5a3b"/><path d="M270 168V82a45 45 0 0 1 90 0v86z" fill="#9fd3a8"/><path d="M315 37v131M270 112h90" stroke="#fff" stroke-width="4"/><path d="M90 0v50M200 0v40" stroke="#1f2a1a" stroke-width="3"/><path d="M72 68a18 18 0 0 1 36 0zM182 58a18 18 0 0 1 36 0z" fill="#f2a516"/><rect x="58" y="150" width="172" height="10" rx="4" fill="#fff"/><path d="M78 160v52M210 160v52" stroke="#5b3a29" stroke-width="8"/><circle cx="108" cy="144" r="8" fill="#6a9c3f"/><circle cx="182" cy="144" r="8" fill="#e2574c"/>`,
    cafe: `<rect width="400" height="240" fill="#eef2e2"/><path d="M30 20h340l-20 42H50z" fill="#6a9c3f"/><path d="M90 20l-6 42M150 20l-3 42M210 20v42M270 20l3 42M330 20l6 42" stroke="#fff" stroke-width="12"/><rect y="168" width="400" height="72" fill="#7c5a3d"/><path d="M170 118h60v30a30 30 0 0 1-60 0z" fill="#fff"/><ellipse cx="200" cy="118" rx="30" ry="6" fill="#78350f"/><path d="M230 128h8a10 10 0 0 1 0 20h-10" stroke="#fff" stroke-width="6" fill="none"/>`,
    hotel: sky('#1f3a17', '#6a9c3f') + `<circle cx="338" cy="46" r="16" fill="#fef3c7"/><rect x="110" y="60" width="180" height="144" rx="4" fill="#2f3d28"/>` + win(110, 60, 180, 144, '#f2c94c') + `<rect x="185" y="162" width="30" height="42" fill="#f2c94c"/><rect y="204" width="400" height="36" fill="#1f2a1a"/><circle cx="62" cy="186" r="26" fill="#3f6b25"/><circle cx="340" cy="190" r="22" fill="#3f6b25"/>`,
    beauty: `<rect width="400" height="240" fill="#f6ecef"/><rect y="206" width="400" height="34" fill="#e8c6d0"/><ellipse cx="200" cy="106" rx="52" ry="72" fill="#e7f3ea" stroke="#c9a227" stroke-width="8"/><rect x="40" y="150" width="90" height="6" fill="#8a6a4a"/><rect x="50" y="124" width="14" height="26" rx="4" fill="#be185d"/><rect x="72" y="116" width="14" height="34" rx="4" fill="#6a9c3f"/>`,
    park: sky('#cfe8f5', '#eef7df') + `<circle cx="322" cy="58" r="24" fill="#fde68a"/><path d="M0 150c60-40 120-40 180-10s150 20 220-20v120H0z" fill="#a7d78a"/><path d="M0 188c80-30 170-30 250-6s110 4 150-8v66H0z" fill="#6a9c3f"/><rect x="70" y="118" width="8" height="50" fill="#7c4a2d"/><circle cx="74" cy="102" r="30" fill="#3f7a28"/><rect x="296" y="126" width="8" height="42" fill="#7c4a2d"/><circle cx="300" cy="108" r="26" fill="#4c8a30"/>`,
    mountain: sky('#bfe0f0', '#f2f7e6') + `<circle cx="310" cy="66" r="20" fill="#f2c94c"/><path d="M0 172l70-80 50 50 60-70 70 80 50-40 100 70v58H0z" fill="#9aa894"/><path d="M-10 204l110-122 70 70 50-50 110 100v38H-10z" fill="#55684a"/><path d="M100 82l-24 28 14-6 10 10 10-8 12 8z" fill="#fff"/><path d="M0 206c80-20 160-20 240-6s120 6 160-8v54H0z" fill="#6a9c3f"/>`,
    mound: sky('#f6e3c3', '#f7f6dc') + `<path d="M0 180c80-40 200-40 400 0v60H0z" fill="#a7c96a"/><path d="M120 204c20-72 120-92 170 0z" fill="#4d7c0f"/><rect y="204" width="400" height="36" fill="#3f6212"/>`,
    historic: sky('#f3d9a8', '#f7f2dc') + `<rect x="70" y="104" width="260" height="100" fill="#d6b98c"/>` + [70, 110, 150, 190, 230, 270, 310].map(x => `<rect x="${x}" y="92" width="20" height="12" fill="#d6b98c"/>`).join('') + `<rect x="36" y="72" width="40" height="132" fill="#c9a374"/><path d="M100 204v-40a22 22 0 0 1 44 0v40zM178 204v-40a22 22 0 0 1 44 0v40zM256 204v-40a22 22 0 0 1 44 0v40z" fill="#6b4a2d"/><rect y="204" width="400" height="36" fill="#6a9c3f"/>`,
    modern: sky('#bcdcf0', '#e6f2e0') + `<rect x="90" y="74" width="80" height="132" fill="#2f4a2a"/><rect x="170" y="104" width="70" height="102" fill="#6a9c3f"/><rect x="240" y="54" width="70" height="152" fill="#1f2a1a"/>` + win(90, 74, 80, 132, '#dfeccf') + win(240, 54, 70, 152, '#f2c94c') + `<rect y="206" width="400" height="34" fill="#64705c"/>`
  };
  return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">' + scenes[placeholderKind(catKey, id)] + '</svg>');
}

// =====================================================================
// KARTLAR
// =====================================================================
function catTypeLabel(catKey) {
  const d = T(), type = catKey.split('_')[0];
  const ct = CAT_TYPES.find(c => c.k === type);
  return ct ? d[ct.t] : '';
}
function routeTypeLabel(catKey) {
  if (catKey === 'tours') return T().nav_tours;
  return catTypeLabel(catKey) + ' · ' + cityName(catKey.split('_')[1]);
}
function cardHTML(catKey, it) {
  const d = T(), title = L(it.name), k = routeKey(catKey, it.id);
  const r = API.ratingOf(catKey, it.id);
  const fav = favs.includes(k);
  const svc = (it.services || []).filter(s => s.price).sort((a, b) => a.price - b.price)[0];
  return `<div class="item-card" onclick="location.hash='#/place/${catKey}/${it.id}'">
      ${it.demo ? `<span class="ic-tag demo">${esc(d.demo_tag)}</span>` : ''}
      <button class="fav-fab ${fav ? 'on' : ''}" data-fav="${k}" title="${esc(fav ? d.fav_remove : d.fav_add)}" onclick="event.stopPropagation(); toggleFav('${k}')"><i class="fa-${fav ? 'solid' : 'regular'} fa-heart"></i></button>
      <button class="add-fab" data-key="${k}" onclick="event.stopPropagation(); toggleRoute('${catKey}','${it.id}')">+</button>
      <img src="${esc(itemImg(it))}" alt="${esc(title)}" loading="lazy" onerror="imgFallback(this,'${catKey}','${it.id}')">
      <div class="info"><div class="ic-loc"><i class="fa-solid fa-location-dot"></i> ${esc(routeTypeLabel(catKey))}</div>
        <h4>${esc(title)}</h4><p>${esc(L(it.short))}</p>
        <div class="ic-foot">${r ? `<span class="card-rating"><b>★</b> ${r.avg.toFixed(1)} <small>(${r.count})</small></span>` : '<span></span>'}
          ${svc ? `<span class="ic-price">${esc(svc.price)} AZN<small>${esc(d.from_price)}</small></span>` : ''}</div></div></div>`;
}
function tourCardHTML(t) {
  const d = T(), it = tourAsItem(t), k = routeKey('tours', t.id), fav = favs.includes(k);
  const owner = t.owner === 'azturizm' ? d.our_tour : ((allBiz.find(b => b.id === t.owner) || {}).name || '');
  return `<div class="item-card" onclick="location.hash='#/tour/${t.id}'">
      <span class="ic-tag ${t.demo ? 'demo' : ''}">${t.demo ? esc(d.demo_tag) + ' · ' : ''}${esc(fmt(d.days_n, { n: t.days }))}</span>
      <button class="fav-fab ${fav ? 'on' : ''}" style="right:12px" data-fav="${k}" onclick="event.stopPropagation(); toggleFav('${k}')"><i class="fa-${fav ? 'solid' : 'regular'} fa-heart"></i></button>
      <img src="${esc(it.img)}" alt="" loading="lazy" onerror="this.onerror=null;this.src=placeholderFor('landmarks_susa','x')">
      <div class="info"><div class="ic-loc"><i class="fa-solid fa-location-dot"></i> ${esc(cityName(t.city))}</div>
        <h4>${esc(L(t.title))}</h4><p>${esc(L(t.desc))}</p>
        <div class="tour-meta"><span><i class="fa-regular fa-calendar"></i> ${esc(L(t.schedule))}</span><span><i class="fa-solid fa-briefcase"></i> ${esc(owner)}</span></div>
        <div class="ic-foot"><span class="ic-price">${esc(t.price)} AZN <small>${esc(d.per_person)}</small></span><span class="btn btn-primary btn-sm">${esc(d.bk_book)}</span></div></div></div>`;
}

// =====================================================================
// SEVİMLİLƏR VƏ MARŞRUT
// =====================================================================
async function toggleFav(k) {
  // Server rejimində sevimlilər hesaba bağlıdır
  if (API.live && !isLoggedIn) return requireLogin(() => { if (!favs.includes(k)) toggleFav(k); });
  try { favs = await API.toggleFavorite(k); } catch (e) { return; }
  updateFavUI();
  if (currentPageId === 'p_account') renderAccount();
  if (currentPageId === 'p_map') renderMapList();
}
function updateFavUI() {
  const d = T();
  document.querySelectorAll('[data-fav]').forEach(b => {
    const on = favs.includes(b.dataset.fav);
    b.classList.toggle('on', on);
    b.title = on ? d.fav_remove : d.fav_add;
    b.innerHTML = `<i class="fa-${on ? 'solid' : 'regular'} fa-heart"></i>` + (b.dataset.label ? ' ' + esc(on ? d.fav_remove : d.fav_add) : '');
  });
  const badge = document.getElementById('favBadge');
  badge.innerText = favs.length; badge.style.display = favs.length ? 'flex' : 'none';
}
function toggleRoute(catKey, id) {
  const k = routeKey(catKey, id), idx = routeItems.indexOf(k);
  if (idx >= 0) routeItems.splice(idx, 1); else routeItems.push(k);
  saveRoute();
}
function saveRoute() { try { localStorage.setItem('azturizm_route', JSON.stringify(routeItems)); } catch (e) {} updateRouteUI(); }
function findRouteItem(k) { const [c, i] = k.split('|'); const it = getEntity(c, i); return it ? { catKey: c, it } : null; }
function updateRouteUI() {
  const d = T();
  document.querySelectorAll('.add-fab').forEach(b => {
    const on = routeItems.includes(b.dataset.key);
    b.classList.toggle('on', on); b.textContent = on ? '✓' : '+'; b.title = on ? d.route_remove : d.route_add;
  });
  const badge = document.getElementById('routeBadge');
  badge.innerText = routeItems.length; badge.style.display = routeItems.length ? 'flex' : 'none';
  const rb = document.getElementById('detailRouteBtn');
  if (rb && currentDetail) { const on = routeItems.includes(routeKey(currentDetail.catKey, currentDetail.id)); rb.innerHTML = `<i class="fa-solid fa-route"></i> ${esc(on ? d.route_remove : d.route_add)}`; }
  renderRouteList();
}
function openRoute() { renderRouteList(); document.getElementById('routePanel').classList.add('open'); document.getElementById('routeBackdrop').classList.add('show'); }
function closeRoute() { document.getElementById('routePanel').classList.remove('open'); document.getElementById('routeBackdrop').classList.remove('show'); }
function copyRoute() {
  const d = T();
  const lines = routeItems.map(findRouteItem).filter(Boolean).map(({ catKey, it }, n) => (n + 1) + '. ' + L(it.name) + ' (' + routeTypeLabel(catKey) + ')' + ((it.phones && it.phones[0]) ? ' - ' + it.phones[0] : ''));
  const text = d.route_title + '\n' + lines.join('\n');
  const done = () => alert(d.route_copied);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(() => legacyCopy(text, done));
  else legacyCopy(text, done);
}
function legacyCopy(text, done) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) {} ta.remove(); }

// =====================================================================
// NAVİQASİYA (hash marşrutlaşdırma: #/explore, #/place/kat/id, #/tour/id ...)
// =====================================================================
function showPage(id, nav) {
  currentPageId = id;
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === id));
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === nav));
  document.getElementById('supportFab').style.display = id === 'p_map' ? 'none' : '';
  setTimeout(() => { initReveal(); onScroll(); }, 30);
}
function router() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  const parts = path.split('/').filter(Boolean);
  const q = new URLSearchParams(qs || '');
  const keepScroll = router.lastPath === path;
  router.lastPath = path;
  if (parts[0] !== 'place') currentDetail = null;
  switch (parts[0]) {
    case 'explore': exFromQuery(q); showPage('p_explore', 'explore'); renderExplore(true); break;
    case 'place': showPage('p_detail', 'explore'); renderDetail(parts[1], parts[2]); break;
    case 'tours': showPage('p_tours', 'tours'); renderTours(q); break;
    case 'tour': showPage('p_tour', 'tours'); renderTourDetail(parts[1]); break;
    case 'custom': showPage('p_custom', 'custom'); renderCustom(q); break;
    case 'map': showPage('p_map', 'map'); renderMap(q); break;
    case 'today': showPage('p_today', 'today'); renderToday(parts[1]); break;
    case 'buddy': showPage('p_buddy', 'buddy'); renderBuddy(parts[1]); break;
    case 'safety': showPage('p_safety', 'safety'); renderSafety(); break;
    case 'account': showPage('p_account', 'account'); accTab = parts[1] || 'overview'; renderAccount(); break;
    case 'book': if (!bk) { location.replace('#/'); return; } showPage('p_book', ''); renderBooking(); break;
    default: showPage('p_home', 'home'); renderHome();
  }
  if (!keepScroll) window.scrollTo(0, 0);
}
window.addEventListener('hashchange', router);
function openMobileNav() { document.getElementById('mnav').classList.add('open'); document.getElementById('mnavBack').classList.add('show'); }
function closeMobileNav() { document.getElementById('mnav').classList.remove('open'); document.getElementById('mnavBack').classList.remove('show'); }

// =====================================================================
// HEADER
// =====================================================================
function renderHeaderUser() {
  const d = T(), slot = document.getElementById('userSlot');
  if (isLoggedIn && currentUser) {
    const ini = esc((currentUser.name || currentUser.email || '?').trim().charAt(0).toUpperCase());
    slot.innerHTML = `<button class="avatar-btn" title="${esc(currentUser.name)}" onclick="location.hash='#/account'">${ini}</button>`;
  } else {
    slot.innerHTML = `<button class="login-btn" onclick="openAuthModal('login')"><i class="fa-regular fa-user"></i> <span>${esc(d.head_login)}</span></button>`;
  }
}
function toggleLangMenu(e) { e.stopPropagation(); document.getElementById('langMenu').classList.toggle('open'); }
document.addEventListener('click', e => {
  document.getElementById('langMenu').classList.remove('open');
  if (!e.target.closest('.sc-field') && !e.target.closest('.search-bar')) document.querySelectorAll('.search-results').forEach(b => { b.style.display = 'none'; });
});

// =====================================================================
// ANA SƏHİFƏ
// =====================================================================
let scTab = 'tours';
function renderSearchCard() {
  const d = T();
  document.getElementById('scTabs').innerHTML = [['tours', d.sc_tours], ['places', d.sc_places], ['custom', d.sc_custom]]
    .map(([k, t]) => `<button class="sc-tab ${scTab === k ? 'on' : ''}" onclick="scTab='${k}'; renderSearchCard()">${esc(t)}</button>`).join('');
  const citySel = id => `<select id="${id}"><option value="">${esc(d.sc_any)}</option><option value="xankendi">${esc(d.city_xankendi)}</option><option value="susa">${esc(d.city_susa)}</option></select>`;
  const today = new Date().toISOString().slice(0, 10);
  const f = (lbl, html) => `<div class="sc-field"><label>${esc(lbl)}</label>${html}</div>`;
  let html = '';
  if (scTab === 'tours') {
    html = f(d.sc_city, citySel('scCity')) + f(d.sc_from, `<input type="date" id="scFrom" min="${today}">`) + f(d.sc_people, `<input type="number" id="scPeople" min="1" value="2">`) +
      `<button class="btn btn-primary" onclick="location.hash='#/tours?city='+document.getElementById('scCity').value"><i class="fa-solid fa-magnifying-glass"></i> ${esc(d.sc_search)}</button>`;
  } else if (scTab === 'places') {
    html = `<div class="sc-field" style="flex:2 1 260px"><label>${esc(d.sc_what)}</label><input type="text" id="heroSearch" autocomplete="off" placeholder="${esc(d.search_ph)}" oninput="runSearch(this.value,'heroResults')" onkeydown="if(event.key==='Enter')scGoPlaces()"><div class="search-results" id="heroResults"></div></div>` +
      f(d.sc_city, citySel('scCity')) +
      f(d.cat_selected, `<select id="scCat"><option value="">${esc(d.all_places)}</option>${CAT_TYPES.map(c => `<option value="${c.k}">${esc(d[c.t])}</option>`).join('')}</select>`) +
      `<button class="btn btn-primary" onclick="scGoPlaces()"><i class="fa-solid fa-magnifying-glass"></i> ${esc(d.sc_search)}</button>`;
  } else {
    html = f(d.rq_city, `<select id="scCity"><option value="both">${esc(d.opt_both)}</option><option value="xankendi">${esc(d.city_xankendi)}</option><option value="susa">${esc(d.city_susa)}</option></select>`) +
      f(d.sc_from, `<input type="date" id="scFrom" min="${today}">`) + f(d.sc_to, `<input type="date" id="scTo" min="${today}">`) + f(d.sc_people, `<input type="number" id="scPeople" min="1" value="2">`) +
      `<button class="btn btn-primary" onclick="scGoCustom()"><i class="fa-solid fa-paper-plane"></i> ${esc(d.sc_custom_btn)}</button><div class="sc-note">${esc(d.sc_custom_note)}</div>`;
  }
  document.getElementById('scBody').innerHTML = html;
}
function scGoPlaces() {
  const p = new URLSearchParams();
  const v = id => (document.getElementById(id) || {}).value || '';
  if (v('scCity')) p.set('city', v('scCity')); if (v('scCat')) p.set('cat', v('scCat')); if (v('heroSearch').trim()) p.set('q', v('heroSearch').trim());
  location.hash = '#/explore?' + p.toString();
}
function scGoCustom() {
  const v = id => (document.getElementById(id) || {}).value || '';
  location.hash = '#/custom?' + new URLSearchParams({ city: v('scCity'), from: v('scFrom'), to: v('scTo'), people: v('scPeople') }).toString();
}

function runSearch(query, boxId) {
  const box = document.getElementById(boxId); if (!box) return;
  const q = String(query || '').trim().toLocaleLowerCase('az');
  if (q.length < 2) { box.style.display = 'none'; return; }
  const found = [];
  Object.keys(categoryData).forEach(catKey => (categoryData[catKey] || []).forEach(it => {
    if (((it.name[currentLang] || '') + ' ' + (it.name.AZ || '')).toLocaleLowerCase('az').includes(q)) found.push({ catKey, it });
  }));
  allTours.forEach(t => { if (L(t.title).toLocaleLowerCase('az').includes(q)) found.push({ catKey: 'tours', it: tourAsItem(t) }); });
  box.innerHTML = found.length ? found.slice(0, 8).map(({ catKey, it }) => `<div class="sr-item" onclick="location.hash='${catKey === 'tours' ? '#/tour/' + it.id : '#/place/' + catKey + '/' + it.id}'">
      <img src="${esc(itemImg(it))}" alt="" onerror="imgFallback(this,'${catKey}','${it.id}')"><div><div>${esc(L(it.name))}</div><small>${esc(routeTypeLabel(catKey))}</small></div></div>`).join('')
    : `<div class="sr-empty">${esc(T().search_empty)}</div>`;
  box.style.display = 'block';
}

function renderHome() {
  const d = T();
  renderSearchCard();
  const n = (type, city) => (categoryData[type + '_' + city] || []).length;
  const count = type => n(type, 'xankendi') + n(type, 'susa');
  document.getElementById('catStrip').innerHTML = CAT_TYPES.map(c => `<div class="cat-tile" onclick="location.hash='#/explore?cat=${c.k}'"><i class="fa-solid ${c.icon}"></i><b>${esc(d[c.t])}</b><small>${count(c.k)}</small></div>`).join('');
  [['xankendi', 'cityStatX'], ['susa', 'cityStatS']].forEach(([city, id]) => {
    document.getElementById(id).innerText = `${n('restaurants', city)} ${d.stat_restaurants} · ${n('hotels', city) + n('guesthouses', city)} ${d.stat_hotels} · ${n('landmarks', city) + n('parks', city)} ${d.stat_landmarks}`;
  });
  const set = (id, v) => { const el = document.getElementById(id); el.dataset.target = v; el.innerText = v; };
  set('statRestCount', count('restaurants')); set('statHotelsCount', count('hotels') + count('guesthouses')); set('statLandCount', count('landmarks') + count('parks')); set('statToursCount', allTours.length);
  const ours = allTours.filter(t => t.owner === 'azturizm'), cos = allTours.filter(t => t.owner !== 'azturizm');
  document.getElementById('homeTours').innerHTML = [ours[0], cos[0], ours[1], cos[1]].filter(Boolean).map(tourCardHTML).join('');
  const feat = (boxId, list) => { document.getElementById(boxId).innerHTML = list.map(([c, id]) => { const it = getEntity(c, id); return it ? cardHTML(c, it) : ''; }).join(''); };
  feat('featuredXankendi', [['parks_xankendi', 'xankendi-zefer-parki'], ['landmarks_xankendi', 'xankendi-medeniyyet-merkezi'], ['landmarks_xankendi', 'xankendi-konqres-merkezi'], ['landmarks_xankendi', 'qarabag-universiteti']]);
  feat('featuredSusa', [['landmarks_susa', 'susa-susa-qalasi'], ['parks_susa', 'susa-cidir-duzu'], ['landmarks_susa', 'susa-yuxari-govher-aga-mescidi'], ['landmarks_susa', 'susa-bulbulun-evi']]);
  renderItineraries();
  renderPrep();
  updateRouteUI(); updateFavUI();
}

const PRESETS = [
  { tag: { AZ: 'Şuşa', ENG: 'Shusha', RU: 'Шуша' }, title: { AZ: 'Qala şəhərin ürəyi', ENG: 'Heart of the fortress city', RU: 'Сердце города-крепости' },
    desc: { AZ: 'Qala divarları, Gəncə qapısı, məscidlər və tarixi məhəllələr.', ENG: 'Fortress walls, the Ganja Gate, mosques and old quarters.', RU: 'Крепостные стены, Гянджинские ворота, мечети и старые кварталы.' },
    stops: [['landmarks_susa', 'susa-susa-qalasi'], ['landmarks_susa', 'susa-gence-qapisi'], ['landmarks_susa', 'susa-yuxari-govher-aga-mescidi'], ['landmarks_susa', 'susa-mehamandarovlarin-malikane-kompleksi'], ['landmarks_susa', 'susa-bulaq-xan-qizi']] },
  { tag: { AZ: 'Şuşa', ENG: 'Shusha', RU: 'Шуша' }, title: { AZ: 'Musiqi və təbiət', ENG: 'Music and nature', RU: 'Музыка и природа' },
    desc: { AZ: 'Cıdır düzü, Üzeyir Hacıbəyli və Bülbülün evləri, İsa bulağı.', ENG: 'Jidir Plain, the houses of Uzeyir Hajibeyli and Bulbul, Isa Spring.', RU: 'Джыдыр дюзю, дома Узеира Гаджибейли и Бюльбюля, родник Иса.' },
    stops: [['parks_susa', 'susa-cidir-duzu'], ['landmarks_susa', 'susa-uzeyir-hacibeylinin-ev-muzeyi'], ['landmarks_susa', 'susa-bulbulun-evi'], ['parks_susa', 'susa-xan-bagi-tut-bagi'], ['landmarks_susa', 'susa-isa-bulagi']] },
  { tag: { AZ: 'Xankəndi', ENG: 'Khankendi', RU: 'Ханкенди' }, title: { AZ: 'Yeni Xankəndi', ENG: 'The new Khankendi', RU: 'Новый Ханкенди' },
    desc: { AZ: 'Zəfər parkı, Mədəniyyət və Konqres mərkəzləri, Qarabağ Universiteti.', ENG: 'Victory Park, the Culture and Congress centers, Karabakh University.', RU: 'Парк Победы, культурный и конгресс-центры, Карабахский университет.' },
    stops: [['parks_xankendi', 'xankendi-zefer-parki'], ['landmarks_xankendi', 'xankendi-medeniyyet-merkezi'], ['landmarks_xankendi', 'xankendi-konqres-merkezi'], ['landmarks_xankendi', 'qarabag-universiteti'], ['restaurants_xankendi', 'eyvan-restoran']] },
  { tag: { AZ: 'Xankəndi', ENG: 'Khankendi', RU: 'Ханкенди' }, title: { AZ: 'Tarix və əfsanələr', ENG: 'History and legends', RU: 'История и легенды' },
    desc: { AZ: 'Qırxqız dağının əfsanəsi, Xan bağı karvansarası və qədim kurqanlar.', ENG: 'The legend of Qirkhgiz Mountain, Khan Bagh caravanserai and ancient kurgans.', RU: 'Легенда горы Кырхгыз, караван-сарай «Хан баги» и древние курганы.' },
    stops: [['landmarks_xankendi', 'qirxqiz-dagi'], ['landmarks_xankendi', 'xan-bagi-karvansarasi'], ['landmarks_xankendi', 'xankendi-kurqanlari'], ['restaurants_xankendi', 'zengezur-restoran']] }
];
function renderItineraries() {
  const d = T();
  document.getElementById('itinGrid').innerHTML = PRESETS.map((p, i) => {
    const stops = p.stops.map(([c, id]) => ({ c, it: getEntity(c, id) })).filter(s => s.it);
    return `<div class="itin-card"><div class="itin-cover" style="background-image:url('${stops[0] ? esc(itemImg(stops[0].it)) : ''}')"><span class="itin-tag">${esc(L(p.tag))} · ${esc(d.itin_day)}</span></div>
      <div class="itin-body"><h4>${esc(L(p.title))}</h4><p>${esc(L(p.desc))}</p>
      <ol class="itin-stops">${stops.map(s => `<li onclick="location.hash='#/place/${s.c}/${s.it.id}'">${esc(L(s.it.name))}</li>`).join('')}</ol>
      <button class="btn btn-primary" onclick="addStops(PRESETS[${i}].stops)">${esc(d.itin_add_all)}</button></div></div>`;
  }).join('');
}
function addStops(stops) {
  stops.forEach(([c, id]) => { const k = routeKey(c, id); if (getEntity(c, id) && !routeItems.includes(k)) routeItems.push(k); });
  saveRoute(); openRoute();
}
const PREP = [
  { icon: 'fa-id-card', n: 1, act: "openSupport('trip')" }, { icon: 'fa-cloud-sun', n: 2, act: '' }, { icon: 'fa-phone-volume', n: 3, act: "location.hash='#/safety'" },
  { icon: 'fa-route', n: 4, act: 'openRoute()' }, { icon: 'fa-address-book', n: 5, act: "location.hash='#/explore'" }, { icon: 'fa-headset', n: 6, act: 'openSupport()' }
];
function renderPrep() {
  const d = T();
  document.getElementById('prepGrid').innerHTML = PREP.map(p => `<div class="prep-card" ${p.act ? `onclick="${p.act}"` : 'style="cursor:default"'}><i class="fa-solid ${p.icon}"></i>
    <div><h4>${esc(d['prep' + p.n + '_t'])}</h4><p>${esc(d['prep' + p.n + '_d'])}</p>${p.act ? `<small>${esc(d.prep_more)}</small>` : ''}</div></div>`).join('');
}

// =====================================================================
// KƏŞF ET
// =====================================================================
const exState = { city: 'all', cat: 'all', q: '', limit: 24 };
function exFromQuery(q) {
  exState.city = q.get('city') || 'all'; exState.cat = q.get('cat') || 'all'; exState.q = q.get('q') || '';
  document.getElementById('searchInput').value = exState.q;
}
function exSet(k, v) { exState[k] = v; renderExplore(true); }
function renderExplore(reset) {
  const d = T();
  if (reset) exState.limit = 24;
  document.getElementById('searchInput').placeholder = d.search_ph;
  const cities = exState.city === 'all' ? ['xankendi', 'susa'] : [exState.city];
  const q = exState.q.trim().toLocaleLowerCase('az');
  const matchQ = it => !q || ((it.name.AZ || '') + ' ' + (it.name[currentLang] || '') + ' ' + L(it.short)).toLocaleLowerCase('az').includes(q);
  const countCat = k => cities.reduce((s, c) => s + (categoryData[k + '_' + c] || []).filter(matchQ).length, 0);
  document.getElementById('exCity').innerHTML = [['all', d.city_all], ['xankendi', d.city_xankendi], ['susa', d.city_susa]].map(([k, t]) => `<button class="chip ${exState.city === k ? 'on' : ''}" onclick="exSet('city','${k}')">${esc(t)}</button>`).join('');
  const total = CAT_TYPES.reduce((s, c) => s + countCat(c.k), 0);
  document.getElementById('exCats').innerHTML = `<button class="chip ${exState.cat === 'all' ? 'on' : ''}" onclick="exSet('cat','all')">${esc(d.all_places)} <small>${total}</small></button>` +
    CAT_TYPES.map(c => `<button class="chip ${exState.cat === c.k ? 'on' : ''}" onclick="exSet('cat','${c.k}')"><i class="fa-solid ${c.icon}"></i> ${esc(d[c.t])} <small>${countCat(c.k)}</small></button>`).join('');
  const list = [];
  CAT_TYPES.forEach(c => { if (exState.cat !== 'all' && exState.cat !== c.k) return; cities.forEach(city => (categoryData[c.k + '_' + city] || []).forEach(it => { if (matchQ(it)) list.push([c.k + '_' + city, it]); })); });
  document.getElementById('exInfo').innerText = fmt(d.results, { n: list.length });
  document.getElementById('exGrid').innerHTML = list.length ? list.slice(0, exState.limit).map(([c, it]) => cardHTML(c, it)).join('') : `<div class="empty-box" style="grid-column:1/-1">${esc(d.search_empty)}</div>`;
  document.getElementById('exMore').innerHTML = list.length > exState.limit ? `<button class="btn btn-ghost" onclick="exState.limit+=24; renderExplore()">${esc(d.show_more)}</button>` : '';
  updateRouteUI(); updateFavUI(); initReveal();
}

// =====================================================================
// DETAL SƏHİFƏSİ
// =====================================================================
function mapEmbedUrl(query, lat, lng) {
  const q = (lat && lng) ? lat + ',' + lng : query;
  return GOOGLE_MAPS_KEY ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(GOOGLE_MAPS_KEY)}&q=${encodeURIComponent(q)}&language=${{ AZ: 'az', ENG: 'en', RU: 'ru' }[currentLang]}`
    : `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=15&hl=${{ AZ: 'az', ENG: 'en', RU: 'ru' }[currentLang]}&output=embed`;
}
function mapLink(query, lat, lng) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((lat && lng) ? lat + ',' + lng : query); }
function placeQuery(catKey, it) { return (it.address ? it.address + ', ' : '') + (it.name.AZ || '') + ', ' + (catKey.endsWith('_susa') ? 'Şuşa' : 'Xankəndi') + ', Azərbaycan'; }

function renderDetail(catKey, id) {
  const d = T(), it = getEntity(catKey, id), box = document.getElementById('detailBody');
  if (!it) { box.innerHTML = `<div class="empty-box">${esc(d.search_empty)}</div>`; return; }
  currentDetail = { catKey, id };
  const k = routeKey(catKey, id), fav = favs.includes(k), r = API.ratingOf(catKey, id);
  const gal = (it.gallery || []).filter(Boolean);
  const wa = (it.phones || []).map(waLink).find(Boolean);
  let contact = (it.phones || []).map(p => `<a href="tel:${esc(p.replace(/\s/g, ''))}"><i class="fa-solid fa-phone"></i> ${esc(p)}</a>`).join('');
  if (wa) contact += `<a href="${wa}?text=${encodeURIComponent(fmt(d.wa_msg, { p: L(it.name) }))}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>`;
  if (it.instagram) contact += `<a href="https://instagram.com/${esc(it.instagram)}" target="_blank" rel="noopener"><i class="fa-brands fa-instagram"></i> @${esc(it.instagram)}</a>`;
  if (it.tiktok) contact += `<a href="https://tiktok.com/@${esc(it.tiktok)}" target="_blank" rel="noopener"><i class="fa-brands fa-tiktok"></i> @${esc(it.tiktok)}</a>`;
  if (it.website) contact += `<a href="${esc(it.website)}" target="_blank" rel="noopener"><i class="fa-solid fa-globe"></i> ${esc(it.website.replace(/^https?:\/\//, ''))}</a>`;
  const q = placeQuery(catKey, it);
  contact += `<a href="${mapLink(q, it.lat, it.lng)}" target="_blank" rel="noopener"><i class="fa-solid fa-map-location-dot"></i> ${esc(it.address || d.map_open)}</a>`;
  const svc = (it.services || []).length ? `<div class="d-block"><h3>${esc(d.d_services)}</h3><table class="svc-table">${it.services.map(s => `<tr><td><b>${esc(L(s.name))}</b><small>${esc(L(s.desc))}</small></td><td>${esc(s.price)} AZN${s.unit ? ' / ' + esc(L(s.unit)) : ''}</td></tr>`).join('')}</table></div>` : '';
  box.innerHTML = `<div style="margin-bottom:18px;"><button class="back-btn" onclick="history.length>1?history.back():location.hash='#/explore'">${esc(d.btn_back)}</button></div>
    <div class="detail-grid">
      <div>
        <img id="detailImg" class="detail-hero-img" src="${esc(itemImg(it))}" alt="${esc(L(it.name))}" onerror="imgFallback(this,'${catKey}','${id}')">
        ${gal.length > 1 ? `<div class="thumbs">${gal.map((g, i) => `<img src="${esc(g)}" class="${i === 0 ? 'on' : ''}" alt="" onerror="this.remove()" onclick="document.getElementById('detailImg').src=this.src; this.parentNode.querySelectorAll('img').forEach(x=>x.classList.remove('on')); this.classList.add('on')">`).join('')}</div>` : ''}
        <div class="d-block"><h3>${esc(d.d_about)}</h3><p class="d-desc">${esc(L(it.desc))}</p></div>
        ${svc}
        <div class="d-block"><h3>${esc(d.d_map)}</h3><iframe class="map-frame" loading="lazy" src="${mapEmbedUrl(q, it.lat, it.lng)}" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
        <div id="detailReviews" class="reviews"></div>
      </div>
      <aside class="detail-side">
        <h1>${esc(L(it.name))}</h1>
        <div class="d-loc"><span><i class="fa-solid fa-location-dot"></i> ${esc(cityName(catKey.split('_')[1]))}</span><span>${esc(catTypeLabel(catKey))}</span>${r ? `<span>★ ${r.avg.toFixed(1)} (${r.count})</span>` : ''}${it.demo ? `<span style="background:var(--gold);color:#1f2a1a">${esc(d.demo_tag)}</span>` : ''}</div>
        <p class="muted">${esc(L(it.short))}</p>
        <div class="d-actions">
          ${bookType(catKey) ? `<button class="btn btn-primary" onclick="startBooking(['${k}'])"><i class="fa-solid fa-calendar-check"></i> ${esc(d.bk_book)}</button>` : ''}
          <button class="btn btn-ghost" id="detailRouteBtn" onclick="toggleRoute('${catKey}','${id}')"></button>
          <button class="btn btn-ghost fav-btn ${fav ? 'on' : ''}" data-fav="${k}" data-label="1" onclick="toggleFav('${k}')"></button>
        </div>
        <div class="d-contact"><b style="font-size:13px;color:var(--text-sub)">${esc(d.d_contact)}</b>${contact}</div>
      </aside>
    </div>`;
  revStars = 0;
  renderReviews();
  updateRouteUI(); updateFavUI();
}

// ---- Rəylər ----
async function renderReviews() {
  const box = document.getElementById('detailReviews');
  if (!box || !currentDetail) return;
  const d = T(), shown = currentDetail, { catKey, id } = shown;
  let list = [];
  try { list = await API.reviews(catKey, id); } catch (e) {}
  if (currentDetail !== shown) return; // cavab gələnə qədər başqa məkana keçilib
  const r = list.length ? { avg: list.reduce((s, x) => s + Number(x.rating || 0), 0) / list.length, count: list.length } : null;
  const stars = n => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));
  const loc = { AZ: 'az-AZ', ENG: 'en-GB', RU: 'ru-RU' }[currentLang];
  let html = `<div class="reviews-head"><h3>${esc(d.rev_title)}</h3>` + (r ? `<div class="rev-avg"><span class="stars">${stars(r.avg)}</span> ${r.avg.toFixed(1)} <small>(${r.count})</small></div>` : '') + `</div>`;
  html += list.length ? list.map(x => `<div class="rev-item"><b>${esc(x.name)}</b> <span class="stars">${stars(x.rating)}</span><small>${new Date(x.date).toLocaleDateString(loc)}</small>` +
    ((currentUser && x.mine) ? ` <a style="font-size:12px;color:var(--coral);cursor:pointer;margin-left:8px;" onclick="deleteReview('${x.id}')">${esc(d.rev_del)}</a>` : '') + `<p>${esc(x.text)}</p></div>`).join('')
    : `<div class="rev-empty">${esc(d.rev_none)}</div>`;
  html += isLoggedIn ? `<div class="rev-form"><div class="star-pick">${[1, 2, 3, 4, 5].map(n => `<button class="${n <= revStars ? 'on' : ''}" onclick="revStars=${n}; renderReviewStars()">★</button>`).join('')}</div>
      <textarea id="revText" placeholder="${esc(d.rev_ph)}"></textarea><p id="revErr" class="err-text" style="margin-bottom:6px;"></p>
      <button class="btn btn-primary" onclick="submitReview()">${esc(d.rev_send)}</button></div>`
    : `<div class="rev-form"><p class="muted" style="margin-bottom:10px;">${esc(d.rev_login)}</p><button class="btn btn-primary" onclick="openAuthModal('login')">${esc(d.btn_login)}</button></div>`;
  box.innerHTML = html;
}
function renderReviewStars() { document.querySelectorAll('.star-pick button').forEach((b, i) => b.classList.toggle('on', i < revStars)); }
async function submitReview() {
  const text = (document.getElementById('revText').value || '').trim();
  if (!revStars || text.length < 3) { document.getElementById('revErr').innerText = T().rev_need; return; }
  try { await API.addReview(currentDetail.catKey, currentDetail.id, { rating: revStars, text: text.slice(0, 1000) }); }
  catch (e) { document.getElementById('revErr').innerText = e.message || T().bk_err_send; return; }
  revStars = 0; renderReviews();
}
async function deleteReview(rid) {
  try { await API.deleteReview(currentDetail.catKey, currentDetail.id, rid); } catch (e) { alert(T().bk_err_send); }
  renderReviews();
}

// =====================================================================
// GİRİŞ / QEYDİYYAT
// =====================================================================
function setAuthWho(w) {
  document.querySelectorAll('#authWho button').forEach((b, i) => b.classList.toggle('on', (i === 0) === (w === 'tourist')));
  document.getElementById('authTourist').style.display = w === 'tourist' ? '' : 'none';
  document.getElementById('authBiz').style.display = w === 'tourist' ? 'none' : '';
}
function setAuthMode(mode) {
  authMode = mode;
  const d = T(), reg = mode === 'register';
  document.getElementById('authTitle').innerText = reg ? d.btn_register : d.btn_login;
  document.getElementById('authSubmit').innerText = reg ? d.btn_register : d.btn_login;
  document.getElementById('authNameGroup').style.display = reg ? 'block' : 'none';
  document.getElementById('authPass').autocomplete = reg ? 'new-password' : 'current-password';
  document.getElementById('authSwitchText').innerText = reg ? d.auth_have_account : d.auth_no_account;
  document.getElementById('authSwitchLink').innerText = reg ? d.btn_login : d.btn_register;
  document.getElementById('authError').innerText = '';
}
function showAuthChoose() { document.getElementById('authChoose').style.display = ''; document.getElementById('authEmailStep').style.display = 'none'; }
function showEmailForm(mode, note) {
  setAuthMode(mode || authMode);
  document.getElementById('authChoose').style.display = 'none';
  document.getElementById('authEmailStep').style.display = '';
  const nb = document.getElementById('authNote'); nb.innerText = note || ''; nb.style.display = note ? 'block' : 'none';
  setTimeout(() => document.getElementById(authMode === 'register' ? 'authName' : 'authEmail').focus(), 50);
}
function openAuthModal(mode) {
  authMode = mode || 'register';
  setAuthWho('tourist'); showAuthChoose();
  document.getElementById('authModal').classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeAuthModal() {
  if (!isLoggedIn) afterLogin = null;
  document.getElementById('authModal').classList.remove('active');
  document.getElementById('authPass').value = '';
  document.body.style.overflow = '';
}
function toggleAuthMode() { setAuthMode(authMode === 'register' ? 'login' : 'register'); }
async function googleSignIn() {
  // Test rejimində (server yoxdur) Google girişi işləmir
  if (!API.live) return showEmailForm(authMode, T().auth_soon);
  try {
    if (!GoogleAuth.available()) throw new Error('config');
    await GoogleAuth.start();
  } catch (e) { showEmailForm(authMode, GoogleAuth.message(e)); }
}
async function submitAuth() {
  const d = T(), err = msg => { document.getElementById('authError').innerText = msg; };
  const name = document.getElementById('authName').value.trim();
  const email = document.getElementById('authEmail').value.trim().toLowerCase();
  const pass = document.getElementById('authPass').value;
  if (!email || !pass || (authMode === 'register' && !name)) return err(d.auth_err_fields);
  if (!/^\S+@\S+\.\S+$/.test(email)) return err(d.auth_err_email);
  if (pass.length < 6) return err(d.auth_err_pass);
  const btn = document.getElementById('authSubmit'); btn.disabled = true;
  try {
    currentUser = authMode === 'register' ? await API.register({ name, email, password: pass }) : await API.login({ email, password: pass });
  } catch (e) {
    btn.disabled = false;
    return err({ EMAIL_EXISTS: d.auth_err_exists, NOT_FOUND: d.auth_err_noacc, WRONG_PASSWORD: d.auth_err_wrong, BLOCKED: d.auth_err_blocked }[e.code] || e.message);
  }
  btn.disabled = false; isLoggedIn = true;
  try { favs = await API.favorites(); } catch (e) {}
  updateFavUI();
  closeAuthModal(); renderHeaderUser();
  if (afterLogin) { const f = afterLogin; afterLogin = null; f(); } else router();
}
function logoutUser() {
  API.logout(); isLoggedIn = false; currentUser = null; bk = null;
  supSession = null;
  if (API.live) { favs = []; updateFavUI(); }
  renderHeaderUser(); location.hash = '#/';
}
function openDeleteAccountModal() { document.getElementById('deleteAccountModal').classList.add('active'); }
function confirmDeleteAccount() {
  closeModal('deleteAccountModal');
  API.deleteAccount().catch(() => {});
  isLoggedIn = false; currentUser = null; renderHeaderUser(); location.hash = '#/';
  alert({ AZ: 'Hesabınız silindi.', ENG: 'Your account has been deleted.', RU: 'Ваш аккаунт удалён.' }[currentLang]);
}
function requireLogin(fn) { if (isLoggedIn) return fn(); afterLogin = fn; openAuthModal('login'); }

// =====================================================================
// DƏSTƏK: Sİ / daxili köməkçi → həll olmasa operatora yönləndirmə
// =====================================================================
let supSession = null, supBusy = false, supFails = 0, supHistory = [];
const QUICK = ['emerg', 'trip', 'sights', 'hotels', 'food', 'route', 'operator'];
const INTENT = {
  emerg: ['təcili', 'tecili', 'sos', '112', '103', '102', '101', 'polis', 'yanğın', 'yangin', 'təcili yardım', 'xəstə', 'mina', 'emergency', 'police', 'ambulance', 'fire', 'mine', 'экстрен', 'полиц', 'скор', 'пожар', 'мин'],
  operator: ['operator', 'canlı', 'insan', 'şikayət', 'sikayet', 'problem', 'human', 'agent', 'complaint', 'оператор', 'жалоб', 'человек'],
  trip: ['icazə', 'icaze', 'qeydiyyat', 'necə getmək', 'avtobus', 'bilet', 'səfər qayda', 'permit', 'registration', 'how to get', 'bus', 'travel rule', 'разрешен', 'регистрац', 'как добраться', 'автобус', 'правил'],
  tours: ['tur', 'paket', 'ekskursiya', 'bələdçi', 'tour', 'package', 'guide', 'тур', 'экскурс', 'гид'],
  hotels: ['hotel', 'otel', 'qalmaq', 'gecələ', 'qonaq evi', 'yerləşmə', 'stay', 'guesthouse', 'accommodation', 'отел', 'гостиниц', 'ночлег', 'гостев'],
  food: ['restoran', 'kafe', 'yemək', 'yemek', 'nahar', 'restaurant', 'cafe', 'food', 'eat', 'lunch', 'dinner', 'ресторан', 'кафе', 'поесть', 'еда'],
  sights: ['nəyə bax', 'gəzmə', 'görməli', 'tarixi', 'tövsiyə', 'see', 'visit', 'sight', 'landmark', 'recommend', 'посмотр', 'достоприм', 'посовет'],
  route: ['marşrut', 'marsrut', 'route', 'маршрут'],
  booking: ['rezerv', 'bron', 'ödəniş', 'odenis', 'booking', 'reserve', 'payment', 'бронь', 'оплат'],
  account: ['hesab', 'parol', 'daxil ol', 'account', 'password', 'login', 'аккаунт', 'парол', 'войти'],
  lang: ['dil', 'language', 'english', 'язык'],
  terms: ['məxfilik', 'şərt', 'privacy', 'terms', 'конфиденц', 'услови']
};
function supAdd(role, html, src) {
  const box = document.getElementById('supportMsgs'), el = document.createElement('div');
  el.className = 's-msg ' + role;
  el.innerHTML = html + (src ? `<span class="s-src">${esc(src)}</span>` : '');
  box.appendChild(el); box.scrollTop = box.scrollHeight; return el;
}
function supLog(role, text, src) {
  if (!supSession) return;
  const msg = { role, text: String(text).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), t: Date.now(), src: src || '' };
  if (!msg.text) return;
  supHistory.push(msg);
  API.logChat(supSession, msg);
}
function renderQuick() {
  const d = T();
  document.getElementById('supportQuick').innerHTML = QUICK.map(k => `<button class="s-chip" onclick="supAsk('${k}')">${esc(d['q_' + k])}</button>`).join('');
}
function openSupport(topic) {
  const d = T();
  document.getElementById('supportInput').placeholder = d.sup_ph;
  if (!supSession) {
    supSession = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); supFails = 0; supHistory = [];
    document.getElementById('supportMsgs').innerHTML = '';
    supAdd('bot', fmt(d.sup_hello, { n: currentUser && currentUser.name ? ', ' + esc(currentUser.name.split(' ')[0]) : '' }));
    supAdd('bot', `<b>${esc(d.sup_emerg_t)}</b>` + d.a_emerg.replace(/^[^<]*/, ''));
  }
  renderQuick();
  document.getElementById('supportPanel').classList.add('open');
  document.getElementById('supportFab').classList.add('hide');
  if (topic) supAsk(topic); else setTimeout(() => document.getElementById('supportInput').focus(), 200);
}
function closeSupport() { document.getElementById('supportPanel').classList.remove('open'); document.getElementById('supportFab').classList.remove('hide'); }
function supAsk(topic) {
  const d = T();
  supAdd('user', esc(d['q_' + topic] || topic)); supLog('user', d['q_' + topic] || topic);
  if (topic === 'operator') return showOperatorForm();
  const a = localAnswer(topic);
  supAdd('bot', a.html, d.sup_src_local); supLog('bot', a.html, 'local');
}
function placeLinks(list) { return '<ul>' + list.map(({ catKey, it }) => `<li><a onclick="closeSupport(); location.hash='${catKey === 'tours' ? '#/tour/' + it.id : '#/place/' + catKey + '/' + it.id}'">${esc(L(it.name))}</a></li>`).join('') + '</ul>'; }
function pick(catKey, n) { return (categoryData[catKey] || []).slice(0, n).map(it => ({ catKey, it })); }
function localAnswer(input) {
  const d = T(), n = (t, c) => (categoryData[t + '_' + c] || []).length;
  let topic = INTENT[input] ? input : null;
  const q = String(input).toLocaleLowerCase('az');
  if (!topic) {
    const hits = [];
    if (q.length >= 3) Object.keys(categoryData).forEach(catKey => (categoryData[catKey] || []).forEach(it => {
      const nm = ((it.name.AZ || '') + ' ' + (it.name.ENG || '') + ' ' + (it.name.RU || '')).toLocaleLowerCase('az');
      if (nm.includes(q) || nm.split(/[\s,().&-]+/).filter(w => w.length >= 4).some(w => q.includes(w))) hits.push({ catKey, it });
    }));
    if (hits.length && hits.length <= 6) return { html: d.a_place + placeLinks(hits) };
    topic = Object.keys(INTENT).find(k => INTENT[k].some(w => q.includes(w)));
  }
  switch (topic) {
    case 'emerg': return { html: d.a_emerg + `<a onclick="closeSupport(); location.hash='#/safety'">${esc(d.nav_safety)} →</a>` };
    case 'trip': return { html: d.a_trip };
    case 'tours': return { html: d.home_tours_d + placeLinks(allTours.slice(0, 5).map(t => ({ catKey: 'tours', it: tourAsItem(t) }))) };
    case 'hotels': return { html: fmt(d.a_hotels, { x: n('hotels', 'xankendi') + n('guesthouses', 'xankendi'), s: n('hotels', 'susa') + n('guesthouses', 'susa') }) + placeLinks(pick('guesthouses_susa', 2).concat(pick('hotels_xankendi', 2), pick('hotels_susa', 2))) };
    case 'food': return { html: fmt(d.a_food, { x: n('restaurants', 'xankendi'), s: n('restaurants', 'susa') }) + placeLinks(pick('restaurants_xankendi', 3).concat(pick('restaurants_susa', 3))) };
    case 'sights': return { html: d.a_sights + placeLinks([['landmarks_susa', 'susa-susa-qalasi'], ['parks_susa', 'susa-cidir-duzu'], ['landmarks_susa', 'susa-yuxari-govher-aga-mescidi'], ['parks_xankendi', 'xankendi-zefer-parki'], ['landmarks_xankendi', 'xankendi-medeniyyet-merkezi']].map(([c, i]) => ({ catKey: c, it: getEntity(c, i) })).filter(x => x.it)) };
    case 'route': return { html: d.a_route };
    case 'booking': return { html: d.bk_how1 + ' ' + d.bk_how2 + ' ' + d.bk_how3o + ' ' + `<a onclick="closeSupport(); location.hash='#/account/bookings'">${esc(d.mb_title)} →</a>` };
    case 'account': return { html: d.a_account };
    case 'lang': return { html: d.a_lang };
    case 'terms': return { html: d.a_terms };
    case 'operator': return { html: '', operator: true };
  }
  return { html: d.a_unknown, unknown: true };
}
function showOperatorForm() {
  const d = T();
  const el = supAdd('bot', `<b>${esc(d.op_t)}</b><br>${esc(d.op_d)}<div class="op-box" style="margin-top:10px">
    <input id="opName" placeholder="${esc(d.op_name)}" value="${esc(currentUser ? currentUser.name : '')}">
    <input id="opContact" placeholder="${esc(d.op_contact)}" value="${esc(currentUser ? currentUser.email : '')}">
    <textarea id="opMsg" placeholder="${esc(d.op_msg)}"></textarea><span class="err-text" id="opErr"></span>
    <button class="btn btn-primary btn-sm" onclick="sendTicket(this)">${esc(d.op_send)}</button></div>`);
  supLog('bot', d.op_t, 'local');
  return el;
}
async function sendTicket(btn) {
  const d = T(), v = id => document.getElementById(id).value.trim();
  if (!v('opName') || !v('opContact') || !v('opMsg')) { document.getElementById('opErr').innerText = d.op_need; return; }
  btn.disabled = true;
  try {
    const t = await API.createTicket({ name: v('opName'), contact: v('opContact'), message: v('opMsg'), chatId: supSession, chat: supHistory.slice(-12), lang: currentLang });
    btn.closest('.op-box').outerHTML = `<p style="margin-top:8px"><i class="fa-solid fa-circle-check" style="color:var(--brand)"></i> ${esc(fmt(d.op_sent, { c: t.code }))}</p>`;
    supLog('bot', fmt(d.op_sent, { c: t.code }), 'local');
  } catch (e) { btn.disabled = false; document.getElementById('opErr').innerText = d.bk_err_send; }
}
async function aiAnswer(question) {
  const lang = currentLang;
  if (AI_ENDPOINT) {
    const r = await fetch(AI_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, lang }) });
    if (!r.ok) throw new Error('AI ' + r.status);
    return (await r.json()).answer || null;
  }
  const st = AZT.settings(); if (!st.aiKey) return null;
  const places = Object.keys(categoryData).map(k => k + ': ' + categoryData[k].map(x => x.name.AZ).join(', ')).join('\n');
  const tours = allTours.map(t => L(t.title) + ' (' + t.price + ' AZN)').join('; ');
  const prompt = `Sən AzTurizm Guide saytının köməkçisisən. Yalnız Xankəndi və Şuşa turizmi, saytdakı məkanlar, turlar və səfər haqqında qısa (3-5 cümlə), dəqiq cavab ver. Bilmədiyin faktı uydurma; səfər qaydaları üçün rəsmi mənbələrə yönləndir. Mina təhlükəsi barədə soruşulsa, yoldan çıxmamağı və 112-yə zəng etməyi tövsiyə et. Sualı həll edə bilmirsənsə, yalnız "OPERATOR" sözü ilə cavab ver. Cavabın dili: ${{ AZ: 'Azərbaycan', ENG: 'English', RU: 'Русский' }[lang]}.\nMəkanlar:\n${places}\nTurlar: ${tours}\n\nSual: ${question}`;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(st.aiModel || 'gemini-2.5-flash')}:generateContent?key=${encodeURIComponent(st.aiKey)}`;
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }) });
  if (!r.ok) throw new Error('AI ' + r.status);
  const j = await r.json(), parts = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
  return parts ? parts.map(p => p.text || '').join('').trim() : null;
}
async function sendSupport() {
  const input = document.getElementById('supportInput'), text = input.value.trim();
  if (!text || supBusy) return;
  input.value = '';
  supAdd('user', esc(text)); supLog('user', text);
  const d = T(), low = text.toLocaleLowerCase('az');
  if (INTENT.operator.some(w => low.includes(w)) && !INTENT.emerg.some(w => low.includes(w))) { showOperatorForm(); return; }
  const urgent = INTENT.emerg.some(w => low.includes(w));
  let answer = null, src = 'local', unknown = false;
  if (!urgent && (AI_ENDPOINT || AZT.settings().aiKey)) {
    supBusy = true;
    const typing = supAdd('bot', '<span class="s-typing"><span></span><span></span><span></span></span>');
    try { const a = await aiAnswer(text); if (a && a.trim() !== 'OPERATOR') { answer = esc(a).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); src = 'ai'; } else if (a) unknown = true; } catch (e) {}
    typing.remove(); supBusy = false;
  }
  if (!answer) { const la = localAnswer(text); answer = la.html; unknown = unknown || !!la.unknown; }
  supAdd('bot', answer, src === 'ai' ? d.sup_src_ai : d.sup_src_local); supLog('bot', answer, src);
  if (unknown) { supFails++; supAdd('bot', `${esc(d.op_d)}<div style="margin-top:8px"><button class="s-chip" onclick="showOperatorForm()"><i class="fa-solid fa-headset"></i> ${esc(d.op_btn)}</button></div>`); }
}

// =====================================================================
// SCROLL EFFEKTLƏRİ
// =====================================================================
function countUp(scope) {
  (scope || document).querySelectorAll('.count[data-target], .num-val[data-target]').forEach(el => {
    const target = Number(el.dataset.target) || 0;
    if (reduceMotion) { el.innerText = target; return; }
    const t0 = performance.now();
    const tick = now => { const k = Math.min(1, (now - t0) / 1300); el.innerText = Math.round(target * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
}
const revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target; el.classList.add('in'); revealObserver.unobserve(el);
    if (el.classList.contains('stats-row') || el.classList.contains('numbers-row')) countUp(el);
    setTimeout(() => el.classList.remove('reveal', 'in'), 1100);
  });
}, { threshold: 0.12 }) : null;
function initReveal() {
  if (reduceMotion || !revealObserver) return;
  document.querySelectorAll('.page.active .stats-row, .page.active .city-card, .page.active .sec-head, .page.active .item-card, .page.active .why-card, .page.active .numbers-row, .page.active .itin-card, .page.active .prep-card, .page.active .cat-tile').forEach(el => {
    if (el.dataset.rv) return;
    el.dataset.rv = '1';
    el.style.setProperty('--d', (Array.from(el.parentElement.children).indexOf(el) % 4) * 0.08 + 's');
    el.classList.add('reveal'); revealObserver.observe(el);
  });
}
let scrollTicking = false;
function onScroll() {
  if (scrollTicking) return; scrollTicking = true;
  requestAnimationFrame(() => {
    scrollTicking = false;
    const y = window.scrollY || 0, max = document.documentElement.scrollHeight - window.innerHeight;
    document.getElementById('scrollProgress').style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    if (reduceMotion || currentPageId !== 'p_home') return;
    const bg = document.getElementById('heroBg'); if (bg && y < 1200) bg.style.transform = 'translate3d(0,' + (y * 0.3) + 'px,0)';
  });
}
window.addEventListener('scroll', onScroll, { passive: true });

// =====================================================================
// DİL VƏ TEMA
// =====================================================================
function setTheme(theme) {
  try { localStorage.setItem('azturizm_theme', theme); } catch (e) {}
  document.body.classList.toggle('dark-theme', theme === 'dark');
  const ic = document.getElementById('themeIcon'); if (ic) ic.className = 'fa-solid ' + (theme === 'dark' ? 'fa-sun' : 'fa-moon');
}
function toggleTheme() { setTheme(document.body.classList.contains('dark-theme') ? 'light' : 'dark'); if (currentPageId === 'p_account') renderAccount(); }
function selectLanguage(lang) {
  currentLang = lang;
  try { localStorage.setItem('azturizm_lang', lang); } catch (e) {}
  document.documentElement.lang = { AZ: 'az', ENG: 'en', RU: 'ru' }[lang];
  document.getElementById('langNow').innerText = { AZ: 'AZ', ENG: 'EN', RU: 'RU' }[lang];
  document.querySelectorAll('#langMenu button').forEach((b, i) => b.classList.toggle('on', ['AZ', 'ENG', 'RU'][i] === lang));
  document.getElementById('mnavLang').innerHTML = ['AZ', 'ENG', 'RU'].map(l => `<button class="${l === lang ? 'on' : ''}" onclick="selectLanguage('${l}')">${l === 'ENG' ? 'EN' : l}</button>`).join('');
  document.getElementById('langMenu').classList.remove('open');
  applyLanguage();
  renderHeaderUser();
  if (document.getElementById('supportPanel').classList.contains('open')) renderQuick();
  router();
}
function applyLanguage() {
  const dict = T();
  document.querySelectorAll('[data-i18n]').forEach(el => { const k = el.getAttribute('data-i18n'); if (dict[k]) el.innerText = dict[k]; });
  document.getElementById('mapSearch').placeholder = dict.map_search;
  document.getElementById('supportInput').placeholder = dict.sup_ph;
}

// Esc ilə pəncərələri bağlamaq
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (document.getElementById('authModal').classList.contains('active')) closeAuthModal();
  else if (document.getElementById('supportPanel').classList.contains('open')) closeSupport();
  else if (document.getElementById('routePanel').classList.contains('open')) closeRoute();
  closeMobileNav();
  document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
});

// Server əlçatan olmayanda (köhnə data.js göstərilmir)
function showOffline() {
  const text = { AZ: 'Serverlə əlaqə yoxdur. Məkanlar yüklənmədi.', ENG: 'Cannot reach the server. Places were not loaded.', RU: 'Нет связи с сервером. Места не загружены.' }[currentLang];
  const el = document.createElement('div');
  el.setAttribute('role', 'alert');
  el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:10000;padding:14px;background:#b91c1c;color:#fff;text-align:center;font-weight:600;cursor:pointer';
  el.textContent = text + ' ↻';
  el.onclick = () => location.reload();
  document.body.appendChild(el);
}

// =====================================================================
// BAŞLANĞIC
// =====================================================================
window.addEventListener('DOMContentLoaded', async () => {
  try { const t = localStorage.getItem('azturizm_theme'); if (t) setTheme(t); } catch (e) {}
  try { const l = localStorage.getItem('azturizm_lang'); if (l && translations[l]) currentLang = l; } catch (e) {}
  try { await API.init(); } catch (e) {}
  let offline = false;
  try { await API.loadPlaces(); } catch (e) { offline = true; }
  normalizePlaces();
  try { await API.loadRatings(); } catch (e) {}
  try { allBiz = await API.publicBusinesses(); mergeBusinesses(allBiz); } catch (e) { allBiz = []; }
  try { allTours = await API.publicTours(); } catch (e) { allTours = []; }
  let oauthError = null;
  try { await GoogleAuth.finish(); } catch (e) { oauthError = e; }
  try { favs = await API.favorites(); } catch (e) { favs = []; }
  try { currentUser = await API.me(); isLoggedIn = !!currentUser; } catch (e) {}
  selectLanguage(currentLang);
  handlePaymentReturn();
  if (offline) showOffline();
  if (oauthError) { openAuthModal('login'); showEmailForm('login', GoogleAuth.message(oauthError)); }
});
