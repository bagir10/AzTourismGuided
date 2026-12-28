// =====================================================================
// GİRİŞ HİSSƏ: axtarış paneli (Jolly Tour üslubunda), story dairələri,
// pop-up kampaniya və rəy karuseli
// =====================================================================

// ---------------- Axtarış paneli ----------------
let scTab = 'stays';
const SC_TABS = [
  ['stays', 'fa-bed', 'sc_t_stays'], ['tours', 'fa-suitcase-rolling', 'sc_t_tours'], ['experiences', 'fa-hands-holding', 'sc_t_exp'],
  ['food', 'fa-utensils', 'sc_t_food'], ['sights', 'fa-landmark', 'sc_t_sights'], ['transport', 'fa-van-shuttle', 'sc_t_transport'], ['custom', 'fa-wand-magic-sparkles', 'sc_t_custom']
];
function searchPrefs() { try { return JSON.parse(sessionStorage.getItem('azt_search')) || {}; } catch (e) { return {}; } }
function renderSearchCard() {
  const d = T(), today = todayStr(), sp = searchPrefs();
  document.getElementById('scTabs').innerHTML = SC_TABS.map(([k, i, t]) =>
    `<button class="sc-tab ${scTab === k ? 'on' : ''}" onclick="scTab='${k}'; renderSearchCard()"><i class="fa-solid ${i}"></i> <span>${esc(d[t])}</span></button>`).join('');
  const dest = `<div class="sc-field sc-dest"><label><i class="fa-solid fa-location-dot"></i> ${esc(d.sc_where)}</label>
    <input type="text" id="heroSearch" autocomplete="off" placeholder="${esc(d.sc_where_ph)}" oninput="runSearch(this.value,'heroResults')" onkeydown="if(event.key==='Enter')scGo()">
    <div class="search-results" id="heroResults"></div></div>`;
  const city = `<div class="sc-field"><label><i class="fa-solid fa-map"></i> ${esc(d.sc_city)}</label><select id="scCity"><option value="">${esc(d.sc_any)}</option><option value="susa">${esc(d.city_susa)}</option><option value="xankendi">${esc(d.city_xankendi)}</option></select></div>`;
  const dt = (id, lbl, v) => `<div class="sc-field"><label><i class="fa-regular fa-calendar"></i> ${esc(lbl)}</label><input type="date" id="${id}" min="${today}" value="${esc(v || '')}"></div>`;
  const ppl = `<div class="sc-field sc-small"><label><i class="fa-solid fa-user-group"></i> ${esc(d.sc_people)}</label><input type="number" id="scPeople" min="1" max="50" value="${esc(sp.guests || 2)}"></div>`;
  const btn = `<button class="btn sc-go" onclick="scGo()"><i class="fa-solid fa-magnifying-glass"></i> ${esc(scTab === 'custom' ? d.sc_custom_btn : d.sc_search)}</button>`;
  let html;
  if (scTab === 'stays') html = city + dt('scFrom', d.sc_checkin, sp.from) + dt('scTo', d.sc_checkout, sp.to) + ppl + btn;
  else if (scTab === 'tours' || scTab === 'experiences') html = city + dt('scFrom', d.sc_from, sp.from) + ppl + btn;
  else if (scTab === 'custom') html = `<div class="sc-field"><label><i class="fa-solid fa-map"></i> ${esc(d.rq_city)}</label><select id="scCity"><option value="both">${esc(d.opt_both)}</option><option value="xankendi">${esc(d.city_xankendi)}</option><option value="susa">${esc(d.city_susa)}</option></select></div>` + dt('scFrom', d.sc_from, sp.from) + dt('scTo', d.sc_to, sp.to) + ppl + btn;
  else if (scTab === 'transport') html = city + dt('scFrom', d.sc_from, sp.from) + ppl + btn;
  else html = dest + city + btn;
  document.getElementById('scBody').innerHTML = html;
}
function scGo() {
  const v = id => ((document.getElementById(id) || {}).value || '').trim();
  const prefs = { from: v('scFrom'), to: v('scTo'), guests: v('scPeople') };
  try { sessionStorage.setItem('azt_search', JSON.stringify(prefs)); } catch (e) {}
  const p = new URLSearchParams();
  if (v('scCity') && scTab !== 'custom') p.set('city', v('scCity'));
  if (scTab === 'stays') { p.set('cat', 'stays'); location.hash = '#/explore?' + p; }
  else if (scTab === 'food') { p.set('cat', 'restaurants'); if (v('heroSearch')) p.set('q', v('heroSearch')); location.hash = '#/explore?' + p; }
  else if (scTab === 'sights') { p.set('cat', 'landmarks'); if (v('heroSearch')) p.set('q', v('heroSearch')); location.hash = '#/explore?' + p; }
  else if (scTab === 'tours') location.hash = '#/tours?' + p;
  else if (scTab === 'experiences') location.hash = '#/experiences';
  else if (scTab === 'transport') location.hash = '#/transport?' + p;
  else location.hash = '#/custom?' + new URLSearchParams({ city: v('scCity'), from: prefs.from, to: prefs.to, people: prefs.guests });
}

// ---------------- Story dairələri ----------------
// Hər dairə bir bölmədir. Klikdə story kimi (şəkil/video) açılır, story-yə klik → həmin səhifə.
let STORY_GROUPS = [], SV = { g: 0, i: 0, timer: null, start: 0, paused: false };
const STORY_MS = 5000;
async function buildStories() {
  const d = T(), groups = [];
  let custom = [];
  try { custom = await API.publicStories(); } catch (e) {}
  const tourSlide = t => ({ media: (tourAsItem(t) || {}).img, type: 'image', title: L(t.title), sub: dealOf(t) ? `-${dealOf(t).percent}% · ${dealOf(t).price} AZN` : t.price + ' AZN', link: '#/tour/' + t.id });
  const deals = allTours.filter(t => dealOf(t));
  if (deals.length) groups.push({ id: 'deals', title: d.st_deals, icon: 'fa-tags', hot: true, slides: deals.map(tourSlide) });
  const our = allTours.filter(t => t.owner === 'azturizm');
  if (our.length) groups.push({ id: 'our', title: d.st_our, icon: 'fa-sun', slides: our.map(tourSlide) });
  const co = allTours.filter(t => t.owner !== 'azturizm');
  if (co.length) groups.push({ id: 'partners', title: d.st_partners, icon: 'fa-briefcase', slides: co.map(tourSlide) });
  if (allExps.length) groups.push({ id: 'exp', title: d.st_exp, icon: 'fa-hands-holding', slides: allExps.map(e => ({ media: (expAsItem(e) || {}).img, type: 'image', title: L(e.title), sub: e.price + ' AZN · ' + e.durationH + ' h', link: '#/experience/' + e.id })) });
  if (allTransport.length) groups.push({ id: 'transport', title: d.st_transport, icon: 'fa-van-shuttle', slides: allTransport.map(b => ({ media: b.cover || 'images/hero.jpg', type: 'image', title: b.vehicle || b.name, sub: (b.seats || 8) + ' ' + d.tr_seats, link: '#/transport' })) });
  if (allCompanions.length) groups.push({ id: 'caps', title: d.st_caps, icon: 'fa-hat-cowboy-side', slides: [{ media: 'images/hero.jpg', type: 'image', title: d.comp_title, sub: d.cap_tip_short, link: '#/companions' }] });
  groups.push({ id: 'today', title: d.nav_today, icon: 'fa-cloud-sun', slides: [{ media: 'images/susa-qalasi.jpg', type: 'image', title: d.today_t_susa || d.nav_today, sub: d.city_susa, link: '#/today/susa' }, { media: 'images/zefer-parki.jpg', type: 'image', title: d.nav_today, sub: d.city_xankendi, link: '#/today/xankendi' }] });
  // Admin story-ləri: eyni qrupa və ya ayrıca dairəyə
  custom.forEach(s => {
    const slide = { media: s.media, type: s.mediaType || (/\.(mp4|webm|mov)(\?|$)/i.test(s.media || '') ? 'video' : 'image'), title: L(s.title), sub: L(s.sub || {}), link: s.link || '#/' };
    const g = groups.find(x => x.id === s.group);
    if (g) g.slides.unshift(slide); else groups.push({ id: 'c-' + s.id, title: L(s.title), icon: 'fa-bullhorn', slides: [slide] });
  });
  STORY_GROUPS = groups.filter(g => g.slides.length);
}
function storySeen() { try { return JSON.parse(localStorage.getItem('azt_story_seen')) || {}; } catch (e) { return {}; } }
async function renderStories() {
  const box = document.getElementById('storyRow'); if (!box) return;
  await buildStories();
  const seen = storySeen();
  box.innerHTML = STORY_GROUPS.map((g, n) => {
    const cover = g.slides.find(s => s.type === 'image' && s.media) || {};
    return `<button class="story ${seen[g.id] ? 'seen' : ''} ${g.hot ? 'hot' : ''}" onclick="openStory(${n})"><span class="story-ring"><span class="story-img" style="background-image:url('${esc(cover.media || 'images/hero.jpg')}')"><i class="fa-solid ${g.icon}"></i></span></span><b>${esc(g.title)}</b></button>`;
  }).join('');
}
function openStory(n) {
  SV.g = n; SV.i = 0;
  const seen = storySeen(); seen[STORY_GROUPS[n].id] = 1; try { localStorage.setItem('azt_story_seen', JSON.stringify(seen)); } catch (e) {}
  document.getElementById('storyViewer').classList.add('on');
  document.body.style.overflow = 'hidden';
  showSlide();
}
function closeStory() {
  clearTimeout(SV.timer); const v = document.getElementById('storyViewer'); v.classList.remove('on'); v.querySelector('.sv-media').innerHTML = '';
  document.body.style.overflow = ''; renderStories();
}
function showSlide() {
  clearTimeout(SV.timer);
  const d = T(), g = STORY_GROUPS[SV.g]; if (!g) return closeStory();
  const s = g.slides[SV.i], v = document.getElementById('storyViewer');
  v.querySelector('.sv-bars').innerHTML = g.slides.map((x, i) => `<span><i style="width:${i < SV.i ? 100 : 0}%"></i></span>`).join('');
  v.querySelector('.sv-head').innerHTML = `<span class="sv-av"><i class="fa-solid ${g.icon}"></i></span><b>${esc(g.title)}</b><button class="sv-x" onclick="closeStory()" aria-label="close">✕</button>`;
  const media = v.querySelector('.sv-media');
  media.innerHTML = s.type === 'video'
    ? `<video src="${esc(s.media)}" autoplay muted playsinline></video>`
    : `<div class="sv-img" style="background-image:url('${esc(s.media || 'images/hero.jpg')}'),linear-gradient(135deg,#1f3a17,#6a9c3f)"></div>`;
  v.querySelector('.sv-cap').innerHTML = `<h3>${esc(s.title)}</h3>${s.sub ? `<p>${esc(s.sub)}</p>` : ''}<button class="btn btn-light" onclick="storyGo()">${esc(d.st_open)} <i class="fa-solid fa-arrow-right"></i></button>`;
  const bar = v.querySelectorAll('.sv-bars i')[SV.i];
  let dur = STORY_MS;
  const vid = media.querySelector('video');
  const run = ms => { bar.style.transition = 'none'; bar.style.width = '0%'; requestAnimationFrame(() => { bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%'; }); SV.timer = setTimeout(nextSlide, ms); };
  if (vid) { vid.onloadedmetadata = () => run(Math.min(30000, (vid.duration || 5) * 1000)); vid.onerror = () => run(dur); }
  else run(dur);
}
function nextSlide() { const g = STORY_GROUPS[SV.g]; if (SV.i < g.slides.length - 1) { SV.i++; showSlide(); } else if (SV.g < STORY_GROUPS.length - 1) { SV.g++; SV.i = 0; const seen = storySeen(); seen[STORY_GROUPS[SV.g].id] = 1; try { localStorage.setItem('azt_story_seen', JSON.stringify(seen)); } catch (e) {} showSlide(); } else closeStory(); }
function prevSlide() { if (SV.i > 0) { SV.i--; showSlide(); } else if (SV.g > 0) { SV.g--; SV.i = 0; showSlide(); } else showSlide(); }
function storyGo() { const s = STORY_GROUPS[SV.g].slides[SV.i]; closeStory(); location.hash = s.link; }
document.addEventListener('keydown', e => {
  const v = document.getElementById('storyViewer'); if (!v || !v.classList.contains('on')) return;
  if (e.key === 'Escape') closeStory(); else if (e.key === 'ArrowRight') nextSlide(); else if (e.key === 'ArrowLeft') prevSlide();
});

// ---------------- Pop-up kampaniya ----------------
// Hər ziyarətçiyə kampaniyanın "every" qaydasına görə bir dəfə göstərilir (gündə / sessiyada / bir dəfə).
async function maybeShowPopup() {
  if (/^#\/(checkin|book|account)/.test(location.hash)) return;
  let p = null; try { p = await API.publicPopup(); } catch (e) {}
  if (!p) return;
  const key = 'azt_popup_' + p.id, every = p.every || 'day';
  try {
    if (every === 'session' && sessionStorage.getItem(key)) return;
    const last = Number(localStorage.getItem(key) || 0);
    if (every === 'once' && last) return;
    if (every === 'day' && Date.now() - last < 864e5) return;
  } catch (e) {}
  setTimeout(() => {
    const d = T(), box = document.getElementById('promoBody');
    box.innerHTML = `<button class="promo-x" onclick="closePromo()" aria-label="close">✕</button>
      ${p.image ? `<div class="promo-img" style="background-image:url('${esc(p.image)}')"></div>` : ''}
      <div class="promo-txt"><span class="eyebrow"><i class="fa-solid fa-gift"></i> ${esc(d.promo_kicker)}</span><h2>${esc(L(p.title))}</h2><p>${esc(L(p.text))}</p>
      <a class="btn btn-primary" href="${esc(p.link || '#/')}" onclick="closePromo()">${esc(L(p.btn) || d.st_open)}</a>
      <button class="promo-later" onclick="closePromo()">${esc(d.promo_later)}</button></div>`;
    document.getElementById('promoModal').classList.add('active');
    try { localStorage.setItem(key, String(Date.now())); sessionStorage.setItem(key, '1'); } catch (e) {}
  }, 1800);
}
function closePromo() { document.getElementById('promoModal').classList.remove('active'); }

// ---------------- Rəy karuseli ----------------
let TM = { list: [], i: 0, timer: null };
async function renderTestimonials() {
  const sec = document.getElementById('tmSection'); if (!sec) return;
  try { TM.list = await API.testimonials(); } catch (e) { TM.list = []; }
  sec.style.display = TM.list.length ? '' : 'none';
  if (!TM.list.length) return;
  TM.i = 0; drawTestimonials();
  clearInterval(TM.timer); TM.timer = setInterval(() => { if (!document.hidden && document.getElementById('p_home').classList.contains('active')) tmMove(1); }, 6000);
}
function tmPer() { return window.innerWidth < 700 ? 1 : window.innerWidth < 1050 ? 2 : 3; }
function drawTestimonials() {
  const d = T(), per = tmPer(), n = TM.list.length;
  const show = []; for (let k = 0; k < Math.min(per, n); k++) show.push(TM.list[(TM.i + k) % n]);
  const placeName = key => { const [c, id] = key.split('|'); const it = getEntity(c, id); return it ? L(it.name) : ''; };
  document.getElementById('tmTrack').innerHTML = show.map(r => `<div class="tm-card"><div class="tm-av">${esc((r.name || '?').trim().charAt(0).toUpperCase())}</div>
    <b>${esc(r.name)}</b><small>${esc(placeName(r.key))}</small><p><i class="fa-solid fa-quote-left"></i> ${esc(r.text)}</p>
    <span class="tm-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span></div>`).join('');
  document.getElementById('tmDots').innerHTML = n > per ? TM.list.map((_, k) => `<button class="${k === TM.i ? 'on' : ''}" onclick="TM.i=${k}; drawTestimonials()" aria-label="${k + 1}"></button>`).join('') : '';
  document.querySelectorAll('.tm-nav').forEach(b => b.style.visibility = n > per ? '' : 'hidden');
}
function tmMove(dir) { const n = TM.list.length; if (!n) return; TM.i = (TM.i + dir + n) % n; drawTestimonials(); }
window.addEventListener('resize', () => { if (TM.list.length) drawTestimonials(); });
// Toxunuşla sürüşdürmə
(function () {
  let x0 = null;
  document.addEventListener('touchstart', e => { if (e.target.closest && e.target.closest('#tmTrack')) x0 = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) tmMove(dx < 0 ? 1 : -1); x0 = null; }, { passive: true });
})();
