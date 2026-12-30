// =====================================================================
// İNTERAKTİV AZƏRBAYCAN XƏRİTƏSİ (iqtisadi rayonlar) → rayon kartları → rayon səhifəsi
// Data: js/regions-data.js (AZ_MAP, AZ_DISTRICT_PATHS)
// =====================================================================
const REGION_LABEL_FIX = { baku: [905, 338], 'absheron-khizi': [790, 300] };
// Rayon kartlarının şəkli: images/regions/<id>.jpg qoyulsa avtomatik görünür
const DISTRICT_IMG = { susa: 'images/susa-qalasi.jpg', xankendi: 'images/zefer-parki.jpg' };
// images/regions/ qovluğunda şəkli olan rayonlar (yeni şəkil əlavə edəndə id-ni bura yazın)
const REGION_PHOTOS = ["absheron", "agdam", "agdash", "aghjabadi", "agstafa", "agsu", "astara", "babek", "baku", "balakan", "barda", "beylagan", "bilasuvar", "dashkasan", "fuzuli", "gabala", "gadabay", "gakh", "ganja", "gazakh", "gobustan", "goranboy", "goychay", "goygol", "guba", "gubadli", "gusar", "hajigabul", "imishli", "ismayilli", "jabrayil", "julfa", "kalbajar", "kangarli", "khachmaz", "khizi", "khojaly", "khojavend", "kurdamir", "lachin", "lankaran", "lerik", "masalli", "mingachevir", "naftalan", "nakhchivan-city", "neftchala", "oghuz", "ordubad", "saatli", "sabirabad", "sadarak", "salyan", "shabran", "shahbuz", "shaki", "shamakhi", "shamkir", "sharur", "siyazan", "susa", "tartar", "tovuz", "ujar", "yardimli", "yevlakh", "zagatala", "zangilan", "zardab"];
const hasPhoto = id => !!DISTRICT_IMG[id] || REGION_PHOTOS.includes(id);
// Saytda məlumatı olan rayonlar (categoryData şəhər açarı)
const DISTRICT_DATA_KEY = { susa: 'susa', xankendi: 'xankendi' };
const regionOf = id => AZ_MAP.regions.find(r => r.id === id);
const districtOf = id => { for (const r of AZ_MAP.regions) { const x = r.districts.find(d => d.id === id); if (x) return { r, x }; } return null; };
const districtImg = id => `url('images/regions/${id}.jpg')${DISTRICT_IMG[id] ? `,url('${DISTRICT_IMG[id]}')` : ''}`;

function regionMapSVG(activeId) {
  return `<svg class="az-map" viewBox="0 0 ${AZ_MAP.w} ${AZ_MAP.h}" role="img" aria-label="Azerbaijan">
    ${AZ_MAP.regions.map(r => `<path class="rg ${activeId === r.id ? 'on' : ''} ${r.districts.some(x => DISTRICT_DATA_KEY[x.id]) ? 'has' : ''}" data-id="${r.id}" d="${r.path}" tabindex="0"
      onclick="location.hash='#/region/${r.id}'" onkeydown="if(event.key==='Enter')location.hash='#/region/${r.id}'" onmousemove="rgTip(event,'${r.id}')" onmouseleave="rgTip()"></path>`).join('')}
    ${AZ_MAP.regions.map(r => { const [x, y] = REGION_LABEL_FIX[r.id] || [r.cx, r.cy]; return `<text class="rg-lbl" x="${x}" y="${y}">${esc(L(r.name))}</text>`; }).join('')}
  </svg><div class="rg-tip" id="rgTip"></div>`;
}
function rgTip(e, id) {
  const tip = document.getElementById('rgTip'); if (!tip) return;
  if (!id) { tip.style.display = 'none'; return; }
  const r = regionOf(id), box = tip.parentNode.getBoundingClientRect();
  tip.innerHTML = `<b>${esc(L(r.name))}</b><small>${r.districts.length} ${esc(T().rg_districts)}</small>`;
  tip.style.display = 'block'; tip.style.left = (e.clientX - box.left + 14) + 'px'; tip.style.top = (e.clientY - box.top + 14) + 'px';
}
function renderRegionMap(boxId) {
  const box = document.getElementById(boxId); if (!box) return;
  const d = T();
  box.innerHTML = `<div class="az-map-wrap">${regionMapSVG()}</div>
    <div class="rg-list">${AZ_MAP.regions.map(r => `<a href="#/region/${r.id}" onmouseenter="rgHi('${r.id}',1)" onmouseleave="rgHi('${r.id}',0)">${esc(L(r.name))} <small>${r.districts.length}</small></a>`).join('')}</div>`;
}
function rgHi(id, on) { document.querySelectorAll(`.az-map path[data-id="${id}"]`).forEach(p => p.classList.toggle('hover', !!on)); }

function renderRegionsPage() {
  const d = T();
  setSeo(d.rg_title + ' · AzTourism Guide', d.rg_desc);
  renderRegionMap('regionsBody');
}

// Rayon (iqtisadi rayon) səhifəsi: "Trending destinations" üslubunda kapsul kartlar
function renderRegion(id) {
  const d = T(), r = regionOf(id), box = document.getElementById('regionBody');
  if (!r) { location.hash = '#/regions'; return; }
  setSeo(L(r.name) + ' · AzTourism Guide', fmt(d.rg_region_desc, { r: L(r.name) }));
  document.getElementById('regionTitle').innerText = L(r.name);
  document.getElementById('regionSub').innerText = fmt(d.rg_region_desc, { r: L(r.name) });
  box.innerHTML = `
    <div class="rg-tabs">${AZ_MAP.regions.map(x => `<a class="${x.id === id ? 'on' : ''}" href="#/region/${x.id}">${esc(L(x.name))}</a>`).join('')}</div>
    <div class="sec-head" style="margin-top:26px"><div><h2>${esc(d.rg_trending)}</h2><p>${esc(fmt(d.rg_count, { n: r.districts.length }))}</p></div>
      <div class="cap-nav"><button onclick="capScroll(-1)" aria-label="prev"><i class="fa-solid fa-chevron-left"></i></button><button onclick="capScroll(1)" aria-label="next"><i class="fa-solid fa-chevron-right"></i></button></div></div>
    <div class="cap-row" id="capRow">${r.districts.map(x => `<a class="cap-card ${DISTRICT_DATA_KEY[x.id] ? 'has' : ''} ${hasPhoto(x.id) ? 'photo' : ''}" href="#/district/${x.id}">
        <span class="cap-bg" style="background-image:${districtImg(x.id)}"></span><span class="cap-name">${esc(L(x.name))}</span>
        ${DISTRICT_DATA_KEY[x.id] ? `<span class="cap-tag">${esc(d.rg_has)}</span>` : ''}</a>`).join('')}</div>
    <div class="rg-mini">${regionMapSVG(id)}</div>`;
}
function capScroll(dir) { const row = document.getElementById('capRow'); if (row) row.scrollBy({ left: dir * row.clientWidth * .8, behavior: 'smooth' }); }

// Rayon səhifəsi: kateqoriyalar üzrə turizm obyektləri
function renderDistrict(id) {
  const d = T(), f = districtOf(id), box = document.getElementById('districtBody');
  if (!f) { location.hash = '#/regions'; return; }
  const { r, x } = f, key = DISTRICT_DATA_KEY[id];
  setSeo(L(x.name) + ' · AzTourism Guide', fmt(d.rg_district_desc, { d: L(x.name) }));
  document.getElementById('districtHero').style.backgroundImage = `linear-gradient(110deg,rgba(18,36,12,.85),rgba(60,100,35,.55)),${districtImg(id)},linear-gradient(135deg,#1f3a17,#6a9c3f)`;
  document.getElementById('districtTitle').innerText = L(x.name);
  document.getElementById('districtCrumb').innerHTML = `<a href="#/regions">${esc(d.rg_title)}</a> › <a href="#/region/${r.id}">${esc(L(r.name))}</a>`;
  const cats = [
    ...CAT_TYPES.filter(c => c.k !== 'beauty').map(c => ({ k: c.k, icon: c.icon, t: d[c.t], list: key ? (categoryData[c.k + '_' + key] || []).map(it => [c.k + '_' + key, it]) : [], href: key ? `#/explore?city=${key}&cat=${c.k}` : '' })),
    { k: 'tours', icon: 'fa-suitcase-rolling', t: d.nav_tours, tours: key ? allTours.filter(t => t.city === key || t.city === 'both') : [], href: key ? `#/tours?city=${key}` : '' },
    { k: 'exp', icon: 'fa-hands-holding', t: d.nav_exp, exps: key ? allExps.filter(t => t.city === key) : [], href: '#/experiences' },
    { k: 'transport', icon: 'fa-van-shuttle', t: d.nav_transport, n: key ? allTransport.filter(b => b.city === key).length : 0, href: '#/transport?city=' + (key || '') }
  ];
  const count = c => c.list ? c.list.length : c.tours ? c.tours.length : c.exps ? c.exps.length : c.n || 0;
  const tiles = `<div class="cat-strip" style="margin-top:0">${cats.map(c => `<div class="cat-tile ${count(c) ? '' : 'off'}" ${count(c) ? `onclick="document.getElementById('dc-${c.k}').scrollIntoView({behavior:'smooth'})"` : ''}><i class="fa-solid ${c.icon}"></i><b>${esc(c.t)}</b><small>${count(c)}</small></div>`).join('')}</div>`;
  if (!key) {
    box.innerHTML = tiles + `<div class="empty-box" style="margin-top:26px"><i class="fa-solid fa-person-digging"></i> ${esc(fmt(d.rg_soon, { d: L(x.name) }))}</div>
      <p style="margin-top:18px"><a class="btn btn-ghost" href="#/region/${r.id}">← ${esc(L(r.name))}</a></p>`;
    return;
  }
  const sections = cats.filter(count).map(c => {
    let cards = '';
    if (c.list) cards = c.list.slice(0, 4).map(([ck, it]) => cardHTML(ck, it)).join('');
    else if (c.tours) cards = c.tours.slice(0, 4).map(tourCardHTML).join('');
    else if (c.exps) cards = c.exps.slice(0, 4).map(expCardHTML).join('');
    else return `<section class="dc-sec" id="dc-${c.k}"><div class="sec-head"><div><h2><i class="fa-solid ${c.icon}"></i> ${esc(c.t)}</h2></div><a class="more" href="${c.href}">${esc(d.see_all)}</a></div></section>`;
    return `<section class="dc-sec" id="dc-${c.k}"><div class="sec-head"><div><h2><i class="fa-solid ${c.icon}"></i> ${esc(c.t)} <small class="muted">${count(c)}</small></h2></div>${c.href ? `<a class="more" href="${c.href}">${esc(d.see_all)}</a>` : ''}</div><div class="card-grid">${cards}</div></section>`;
  }).join('');
  box.innerHTML = tiles + `<p style="margin:18px 0 0"><a class="btn btn-primary btn-sm" href="#/today/${key}"><i class="fa-solid fa-cloud-sun"></i> ${esc(d.nav_today)}</a></p>` + sections;
  updateRouteUI(); updateFavUI(); initReveal();
}
