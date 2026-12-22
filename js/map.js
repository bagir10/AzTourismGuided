// =====================================================================
// XƏRİTƏ: MapLibre GL + OpenFreeMap. Sol panel (mobildə alt vərəq), kateqoriya
// markerləri və siyahı–xəritə sinxronizasiyası. Kitabxana yalnız xəritə açılanda
// yüklənir; yüklənməsə Google xəritəsi (iframe) göstərilir.
// =====================================================================
const MAP_LIB = 'https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl';
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const MAP_HOME = [46.7502, 39.7610]; // Şuşa [lng, lat]
const MAP_COLORS = { landmarks: '#b4690e', restaurants: '#e2574c', hotels: '#2f6fd6', guesthouses: '#8552c9', parks: '#3f8f3a', beauty: '#d1458a', zones: '#b3121b' };

let mapCat = 'all', mapCity = 'all', mapOnlyGeo = false, mapOnlyFav = false;
let mapSel = null, mapTab = 'results', zonesCache = [];
let mapObj = null, mapLoading = null, mapFailed = false, mapFitted = false;
const mapMarkers = new Map();

// Marşrut serverləri (pulsuz OSRM). router.project-osrm.org yalnız maşın üçün hesablayır
// ("foot" yazılsa da maşın yolu qaytarır), ona görə piyada üçün FOSSGIS serveri işlənir.
const MAP_ROUTERS = {
  driving: 'https://router.project-osrm.org/route/v1/driving/',
  foot: 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/'
};
let mapUser = null, mapUserMarker = null, mapStyleReady = false;
let mapRoute = null, mapRouteSeq = 0; // { key, profile, loading, error, distance, duration, line }

const mapEl = id => document.getElementById(id);
const mapIsMobile = () => window.matchMedia('(max-width: 860px)').matches;
const mapMotion = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// [lat, lng] və ya null
function mapGeo(catKey, it) {
  const lat = Number(it.lat), lng = Number(it.lng);
  if (lat && lng) return [lat, lng];
  return (typeof PLACE_GEO !== 'undefined' && PLACE_GEO[catKey + '|' + it.id]) || null;
}
const mapTypeInfo = type => type === 'zones' ? { icon: 'fa-triangle-exclamation', label: T().map_zone }
  : (c => ({ icon: c.icon, label: T()[c.t] }))(CAT_TYPES.find(c => c.k === type));

// Bütün məkanlar və zonalar eyni formada
function mapAll() {
  const rows = zonesCache.map(z => ({ key: 'zones|' + z.id, type: 'zones', city: z.city, id: z.id, name: L(z.title), search: L(z.title),
    geo: z.lat && z.lng ? [Number(z.lat), Number(z.lng)] : null, zone: z }));
  CAT_TYPES.forEach(c => ['susa', 'xankendi'].forEach(city => {
    const catKey = c.k + '_' + city;
    (categoryData[catKey] || []).forEach(it => rows.push({ key: catKey + '|' + it.id, type: c.k, city, catKey, id: it.id, name: L(it.name),
      search: it.name.AZ + ' ' + L(it.name), geo: mapGeo(catKey, it), it }));
  }));
  return rows;
}
// Kateqoriyadan başqa bütün filtrlər (kateqoriya sayğacları üçün ayrıca)
function mapBaseRows() {
  const q = mapEl('mapSearch').value.trim().toLocaleLowerCase('az');
  return mapAll().filter(r => (mapCity === 'all' || r.city === mapCity || r.city === 'both') && (!q || r.search.toLocaleLowerCase('az').includes(q))
    && (!mapOnlyGeo || r.geo) && (!mapOnlyFav || favs.includes(r.key)));
}
const mapRows = () => mapBaseRows().filter(r => mapCat === 'all' || r.type === mapCat);
const mapRow = key => mapAll().find(r => r.key === key);

// ---------------- Səhifə ----------------
async function renderMap(q) {
  try { zonesCache = await API.publicZones(); } catch (e) { zonesCache = []; }
  const place = q && q.get('place');
  if (place) { mapSel = place; mapCat = 'all'; mapCity = 'all'; mapOnlyGeo = mapOnlyFav = false; mapEl('mapSearch').value = ''; }
  mapBind();
  renderMapList();
  await mapEnsure();
  if (currentPageId !== 'p_map') return;
  if (mapObj) mapObj.resize();
  if (mapFailed) renderMapList(); else renderMapMarkers();
  const row = mapSel && mapRow(mapSel);
  if (row) mapSelect(row.key, place ? 'link' : 'keep');
  else {
    mapSel = null; mapHideCard();
    if (mapFailed) mapGoogle('Şuşa, Azərbaycan');
    else if (!mapFitted) mapFit(false);
  }
}

function renderMapList() {
  const d = T(), base = mapBaseRows(), rows = base.filter(r => mapCat === 'all' || r.type === mapCat);
  mapEl('mapTabs').innerHTML = [['results', `${d.map_results} (${rows.length})`, 'fa-list'], ['filters', d.map_filters, 'fa-sliders']]
    .map(([k, t, i]) => `<button role="tab" aria-selected="${mapTab === k}" class="${mapTab === k ? 'on' : ''}" data-tab="${k}"><i class="fa-solid ${i}"></i> ${esc(t)}${k === 'filters' && mapFilterCount() ? ` <span class="map-badge">${mapFilterCount()}</span>` : ''}</button>`).join('');

  const chip = (attr, val, on, html) => `<button class="chip ${on ? 'on' : ''}" data-${attr}="${val}">${html}</button>`;
  const types = CAT_TYPES.map(c => c.k).concat(zonesCache.length ? ['zones'] : []);
  mapEl('mapFilters').hidden = mapTab !== 'filters';
  mapEl('mapFilters').innerHTML = `<h4>${esc(d.map_cats)}</h4><div class="chips">${chip('cat', 'all', mapCat === 'all', `<i class="fa-solid fa-layer-group"></i> ${esc(d.all_places)} <small>${base.length}</small>`)}${types.map(k => {
    const t = mapTypeInfo(k);
    return chip('cat', k, mapCat === k, `<i class="fa-solid ${t.icon}" style="color:${mapCat === k ? '#fff' : MAP_COLORS[k]}"></i> ${esc(t.label)} <small>${base.filter(r => r.type === k).length}</small>`);
  }).join('')}</div>
    <h4>${esc(d.map_city)}</h4><div class="chips">${[['all', d.city_all], ['susa', d.city_susa], ['xankendi', d.city_xankendi]].map(([k, t]) => chip('city', k, mapCity === k, esc(t))).join('')}</div>
    <label class="map-check"><input type="checkbox" data-check="geo" ${mapOnlyGeo ? 'checked' : ''}> ${esc(d.map_only_geo)}</label>
    <label class="map-check"><input type="checkbox" data-check="fav" ${mapOnlyFav ? 'checked' : ''}> ${esc(d.map_only_fav)}</label>
    <div class="map-filter-act"><button class="btn btn-ghost btn-sm" data-reset>${esc(d.map_reset)}</button><button class="btn btn-primary btn-sm" data-tab="results">${esc(d.map_results)} (${rows.length})</button></div>`;

  mapEl('mapItems').hidden = mapTab !== 'results';
  mapEl('mapItems').innerHTML = rows.map(mapCardHTML).join('') || `<p class="muted map-empty">${esc(d.search_empty)}</p>`;
  renderMapMarkers();
  renderRoutePanel();
}
const mapFilterCount = () => (mapCat !== 'all') + (mapCity !== 'all') + mapOnlyGeo + mapOnlyFav;

function mapCardHTML(r) {
  const d = T(), on = mapSel === r.key ? ' on' : '', t = mapTypeInfo(r.type), color = MAP_COLORS[r.type];
  const show = `<button class="btn btn-ghost btn-sm" data-show><i class="fa-solid fa-location-crosshairs"></i> ${esc(d.map_show)}</button>`;
  if (r.zone) return `<article class="mcard zone${on}" data-key="${esc(r.key)}">
      <div class="mcard-img" style="color:${color}"><i class="fa-solid ${t.icon}"></i></div>
      <div class="mcard-body"><b>${esc(r.name)}</b><small>${esc(d['lvl_' + r.zone.level] || '')} · ${esc(r.zone.area || '')}</small>
        <div class="mcard-act">${show}<a class="btn btn-primary btn-sm" href="#/safety">${esc(d.map_more)}</a></div></div></article>`;
  const fav = favs.includes(r.key);
  return `<article class="mcard${on}" data-key="${esc(r.key)}">
    <img class="mcard-img" src="${esc(itemImg(r.it))}" alt="" loading="lazy" onerror="imgFallback(this,'${esc(r.catKey)}','${esc(r.id)}')">
    <div class="mcard-body"><b>${esc(r.name)}</b>
      <small><i class="fa-solid ${t.icon}" style="color:${color}"></i> ${esc(routeTypeLabel(r.catKey))}</small>
      ${r.geo ? '' : `<small class="mcard-nogeo">${esc(d.map_nogeo)}</small>`}
      <div class="mcard-act">${show}${mapRouteButton(r)}<a class="btn btn-primary btn-sm" href="#/place/${esc(r.catKey)}/${esc(r.id)}">${esc(d.map_more)}</a></div></div>
    <button class="mcard-fav fav-btn ${fav ? 'on' : ''}" data-fav="${esc(r.key)}" title="${esc(fav ? d.fav_remove : d.fav_add)}"><i class="fa-${fav ? 'solid' : 'regular'} fa-heart"></i></button></article>`;
}

// ---------------- Seçim və sinxronizasiya ----------------
// from: 'list' (siyahı), 'marker' (xəritə), 'link' (başqa səhifədən), 'keep' (təkrar çəkiliş)
function mapSelect(key, from) {
  const r = mapRow(key); if (!r) return;
  mapSel = key;
  if (from === 'marker' || from === 'link') {
    if (mapTab !== 'results') { mapTab = 'results'; renderMapList(); }
    if (from === 'marker') { mapPanel(true); if (mapIsMobile()) mapSheet('half'); }
  }
  if (from === 'list' && mapIsMobile()) mapSheet('peek');
  document.querySelectorAll('#mapItems .mcard').forEach(c => c.classList.toggle('on', c.dataset.key === key));
  mapMarkers.forEach((m, k) => m.getElement().classList.toggle('sel', k === key));
  if (from !== 'list') mapScrollTo(key);
  mapShowCard(r);

  const query = mapQuery(r);
  if (mapFailed) return mapGoogle(query, r.geo);
  if (r.geo) {
    mapCloseGoogle();
    const offset = mapIsMobile() ? [0, -Math.round(mapEl('mapPanel').offsetHeight / 2) + 30] : [0, 0];
    if (mapObj) mapObj[mapMotion() && from !== 'link' ? 'flyTo' : 'jumpTo']({ center: [r.geo[1], r.geo[0]], zoom: Math.max(mapObj.getZoom(), 16.5), offset, speed: 1.1, curve: 1.4 });
  } else if (from !== 'keep') mapGoogle(query); // koordinat yoxdur: ad ilə Google axtarışı
}
function mapShow(catKey, id) { mapSelect(catKey + '|' + id, 'list'); }
function mapZone(id) { mapSelect('zones|' + id, 'list'); }

function mapQuery(r) {
  if (r.geo) return r.geo.join(',');
  if (r.zone) return (r.zone.title.AZ || r.zone.area) + ', ' + (r.city === 'susa' ? 'Şuşa' : 'Xankəndi') + ', Azərbaycan';
  return placeQuery(r.catKey, r.it);
}
function mapScrollTo(key) {
  const box = mapEl('mapScroll'), card = [...box.querySelectorAll('.mcard')].find(c => c.dataset.key === key);
  if (card) box.scrollTo({ top: box.scrollTop + card.getBoundingClientRect().top - box.getBoundingClientRect().top - 8, behavior: mapMotion() ? 'smooth' : 'auto' });
}

// Xəritənin üstündəki yığcam kart
function mapShowCard(r) {
  const d = T(), card = mapEl('mapCard');
  const gm = `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${esc(mapLink(mapQuery(r), r.geo && r.geo[0], r.geo && r.geo[1]))}">${esc(d.map_open)}</a>`;
  const close = `<button class="map-card-x" data-close aria-label="${esc(d.map_close)}">✕</button>`;
  card.innerHTML = r.zone
    ? `<i class="fa-solid fa-triangle-exclamation" style="color:var(--coral);font-size:30px"></i><div class="mcard-body"><b style="color:var(--coral)">${esc(r.name)}</b><span class="lvl ${esc(r.zone.level)}">${esc(d['lvl_' + r.zone.level])}</span><small>${esc(L(r.zone.desc))}</small></div>${close}`
    : `<img src="${esc(itemImg(r.it))}" alt="" onerror="imgFallback(this,'${esc(r.catKey)}','${esc(r.id)}')"><div class="mcard-body"><b>${esc(r.name)}</b><small>${esc(routeTypeLabel(r.catKey))}</small>
        <div class="mcard-act"><a class="btn btn-primary btn-sm" href="#/place/${esc(r.catKey)}/${esc(r.id)}">${esc(d.a_open)}</a>${mapRouteButton(r)}${gm}</div></div>${close}`;
  card.classList.add('show');
}
function mapHideCard() { mapEl('mapCard').classList.remove('show'); }

// Google iframe: koordinatsız məkanlar və xəritə yüklənməyəndə
function mapGoogle(query, geo) {
  const src = mapEmbedUrl(query, geo && geo[0], geo && geo[1]);
  if (mapEl('mapFrame').getAttribute('src') !== src) mapEl('mapFrame').src = src;
  mapEl('mapView').classList.add('google');
  mapEl('mapBack').hidden = mapFailed;
  mapEl('mapBack').innerHTML = `<i class="fa-solid fa-arrow-left"></i> ${esc(T().map_back)}`;
}
function mapCloseGoogle() { mapEl('mapView').classList.remove('google'); mapEl('mapBack').hidden = true; }

// ---------------- MapLibre ----------------
function mapLoadLib() {
  if (window.maplibregl) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = MAP_LIB + '.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = MAP_LIB + '.js';
    js.onload = resolve; js.onerror = () => { css.remove(); js.remove(); reject(new Error('maplibre')); };
    document.head.appendChild(js);
  });
}
function mapEnsure() {
  if (mapObj) return Promise.resolve();
  if (!mapLoading) mapLoading = mapLoadLib().then(() => {
    mapObj = new maplibregl.Map({ container: 'mapCanvas', style: MAP_STYLE, center: MAP_HOME, zoom: 14, attributionControl: false, dragRotate: false, pitchWithRotate: false });
    mapObj.touchZoomRotate.disableRotation();
    mapObj.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapObj.addControl(new maplibregl.AttributionControl({ compact: true }), mapIsMobile() ? 'top-left' : 'bottom-left');
    mapObj.addControl(mapLocateControl(), 'top-right');
    mapObj.on('load', () => { mapStyleReady = true; mapDrawRoute(true); });
    new ResizeObserver(() => mapObj.resize()).observe(mapEl('mapCanvas'));
    mapFailed = false; mapCloseGoogle();
  }).catch(() => { mapFailed = true; mapObj = null; mapLoading = null; });
  return mapLoading;
}

function renderMapMarkers() {
  const rows = mapRows(), shown = rows.filter(r => r.geo), d = T();
  mapEl('mapLegendTitle').textContent = d.map_legend;
  const types = [...new Set(mapAll().filter(r => r.geo).map(r => r.type))];
  const missing = rows.length - shown.length;
  mapEl('mapLegendBody').innerHTML = types.map(k => { const t = mapTypeInfo(k);
    return `<button class="${mapCat === 'all' || mapCat === k ? '' : 'off'}" data-cat="${mapCat === k ? 'all' : k}"><span class="pin-dot" style="background:${MAP_COLORS[k]}"><i class="fa-solid ${t.icon}"></i></span>${esc(t.label)}</button>`;
  }).join('') + (mapUser ? `<span class="map-leg"><span class="me-dot"></span>${esc(d.map_myloc)}</span>` : '')
    + (mapRoute && mapRoute.line ? `<span class="map-leg"><span class="route-swatch"></span>${esc(d.map_route)}</span>` : '') + (missing ? `<p>${esc(fmt(d.map_missing, { n: missing }))}</p>` : '');

  if (!mapObj) return;
  mapMarkers.forEach(m => m.remove()); mapMarkers.clear();
  shown.forEach(r => {
    const t = mapTypeInfo(r.type), el = document.createElement('button');
    el.type = 'button';
    el.className = 'pin' + (mapSel === r.key ? ' sel' : '');
    el.title = r.name; el.setAttribute('aria-label', r.name + ' · ' + t.label);
    el.style.setProperty('--pin', MAP_COLORS[r.type]);
    el.innerHTML = `<span><i class="fa-solid ${t.icon}"></i></span>`;
    el.addEventListener('click', e => { e.stopPropagation(); mapSelect(r.key, 'marker'); });
    mapMarkers.set(r.key, new maplibregl.Marker({ element: el }).setLngLat([r.geo[1], r.geo[0]]).addTo(mapObj));
  });
}
// Görünən markerlərin hamısı ekrana sığsın
function mapFit(animate) {
  if (!mapObj) return;
  const pts = mapRows().filter(r => r.geo).map(r => [r.geo[1], r.geo[0]]);
  if (!pts.length || !mapEl('mapCanvas').offsetWidth) return;
  const bounds = pts.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0]));
  const bottom = mapIsMobile() ? mapEl('mapPanel').offsetHeight + 30 : 60;
  mapObj.fitBounds(bounds, { padding: { top: 60, left: 40, right: 60, bottom }, maxZoom: 16, animate: animate && mapMotion() });
  mapFitted = true;
}

// ---------------- Panel ----------------
function mapPanel(open) {
  mapEl('mapLayout').classList.toggle('collapsed', !open);
  mapEl('mapToggle').setAttribute('aria-expanded', open);
  mapEl('mapToggle').innerHTML = `<i class="fa-solid fa-chevron-${open ? 'left' : 'right'}"></i>`;
}
const SHEET = ['peek', 'half', 'full'];
function mapSheet(state) { mapEl('mapPanel').dataset.sheet = state; }

function mapBind() {
  if (mapBind.done) return; mapBind.done = true;
  const page = mapEl('p_map');
  mapPanel(true); mapSheet('half');
  mapEl('mapLegend').open = !mapIsMobile();
  page.addEventListener('click', e => {
    const hit = sel => e.target.closest(sel);
    const tab = hit('[data-tab]'), cat = hit('[data-cat]'), city = hit('[data-city]');
    const fav = hit('.mcard [data-fav]'), card = hit('.mcard');
    const route = hit('[data-route]'), profile = hit('[data-profile]');
    if (route) mapStartRoute(route.dataset.route);
    else if (profile) mapStartRoute(mapRoute.key, profile.dataset.profile);
    else if (hit('[data-route-clear]')) mapClearRoute();
    else if (tab) { mapTab = tab.dataset.tab; if (mapIsMobile() && mapEl('mapPanel').dataset.sheet === 'peek') mapSheet('half'); renderMapList(); }
    else if (cat) { mapCat = cat.dataset.cat; mapRefilter(); }
    else if (city) { mapCity = city.dataset.city; mapRefilter(); }
    else if (hit('[data-reset]')) { mapCat = mapCity = 'all'; mapOnlyGeo = mapOnlyFav = false; mapRefilter(); }
    else if (hit('[data-close]')) { mapSel = null; mapHideCard(); mapCloseGoogle(); renderMapList(); }
    else if (fav) toggleFav(fav.dataset.fav);
    else if (card && !hit('a')) mapSelect(card.dataset.key, 'list');
  });
  page.addEventListener('change', e => {
    const c = e.target.dataset.check; if (!c) return;
    if (c === 'geo') mapOnlyGeo = e.target.checked; else mapOnlyFav = e.target.checked;
    mapRefilter();
  });
  mapEl('mapSearch').addEventListener('focus', () => { if (mapIsMobile()) mapSheet('full'); });
  mapEl('mapSearch').addEventListener('input', () => { mapTab = 'results'; renderMapList(); });
  mapEl('mapToggle').addEventListener('click', () => mapPanel(mapEl('mapLayout').classList.contains('collapsed')));
  mapEl('mapBack').addEventListener('click', mapCloseGoogle);
  // Alt vərəq: toxunma növbəti ölçüyə keçir, sürüşdürmə böyüdür və ya kiçildir
  let startY = null;
  mapEl('mapHandle').addEventListener('pointerdown', e => { startY = e.clientY; e.target.setPointerCapture(e.pointerId); });
  mapEl('mapHandle').addEventListener('pointerup', e => {
    if (startY == null) return;
    const dy = e.clientY - startY, i = SHEET.indexOf(mapEl('mapPanel').dataset.sheet); startY = null;
    mapSheet(Math.abs(dy) < 8 ? SHEET[(i + 1) % 3] : SHEET[Math.max(0, Math.min(2, i + (dy < 0 ? 1 : -1)))]);
  });
  mapEl('mapHandle').addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mapSheet(SHEET[(SHEET.indexOf(mapEl('mapPanel').dataset.sheet) + 1) % 3]); }
  });
}
function mapRefilter() {
  if (mapSel && !mapRows().some(r => r.key === mapSel)) { mapSel = null; mapHideCard(); }
  mapCloseGoogle();
  renderMapList();
  mapFit(true);
}

// ---------------- Mənim yerim ----------------
function mapGetPosition() {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext) return reject('map_geo_insecure');
    if (!navigator.geolocation) return reject('map_geo_unavail');
    navigator.geolocation.getCurrentPosition(p => resolve([p.coords.latitude, p.coords.longitude]),
      e => reject(e.code === 1 ? 'map_geo_denied' : e.code === 3 ? 'map_geo_timeout' : 'map_geo_unavail'),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  });
}
function mapMessage(text) {
  const el = mapEl('mapMsg');
  el.textContent = text || '';
  el.hidden = !text;
  clearTimeout(mapMessage.timer);
  if (text) mapMessage.timer = setTimeout(() => { el.hidden = true; }, 7000);
}
function mapSetUser(pos) {
  mapUser = pos;
  if (!mapObj) return;
  if (!mapUserMarker) {
    const el = document.createElement('div');
    el.className = 'me-dot me-marker';
    mapUserMarker = new maplibregl.Marker({ element: el }).setLngLat([pos[1], pos[0]]).addTo(mapObj);
  } else mapUserMarker.setLngLat([pos[1], pos[0]]);
  mapUserMarker.getElement().title = T().map_myloc;
  renderMapMarkers();
}
function mapLocateControl() {
  const box = document.createElement('div');
  box.className = 'maplibregl-ctrl maplibregl-ctrl-group';
  box.innerHTML = '<button type="button" id="mapLocate" class="map-locate"><i class="fa-solid fa-location-crosshairs"></i></button>';
  const btn = box.firstChild;
  btn.title = T().map_myloc;
  btn.setAttribute('aria-label', T().map_myloc);
  btn.addEventListener('click', async e => {
    e.stopPropagation();
    if (btn.disabled) return;
    btn.disabled = true; btn.classList.add('busy');
    mapMessage(T().map_locating);
    try {
      mapSetUser(await mapGetPosition());
      mapMessage('');
      mapCloseGoogle();
      mapObj[mapMotion() ? 'flyTo' : 'jumpTo']({ center: [mapUser[1], mapUser[0]], zoom: Math.max(mapObj.getZoom(), 15.5) });
    } catch (key) { mapMessage(T()[key] || T().map_geo_unavail); }
    btn.disabled = false; btn.classList.remove('busy');
  });
  return { onAdd: () => box, onRemove: () => box.remove() };
}

// ---------------- Marşrut ----------------
// origin verilməsə, Google Maps istifadəçinin cari yerindən başlayır
function mapDirLink(destination, profile, origin) {
  return 'https://www.google.com/maps/dir/?api=1' + (origin ? '&origin=' + origin.join(',') : '')
    + '&destination=' + encodeURIComponent(destination) + '&travelmode=' + (profile === 'foot' ? 'walking' : 'driving');
}
function mapRouteButton(r) {
  const label = `<i class="fa-solid fa-route"></i> ${esc(T().map_route)}`;
  // Koordinat yoxdursa (və ya xəritə açılmayıbsa) birbaşa Google Maps
  return r.geo && !mapFailed ? `<button class="btn btn-ghost btn-sm" data-route="${esc(r.key)}">${label}</button>`
    : `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${esc(mapDirLink(mapQuery(r), 'driving'))}">${label}</a>`;
}
async function mapStartRoute(key, profile) {
  const r = mapRow(key);
  if (!r || !r.geo) return;
  const seq = ++mapRouteSeq;
  profile = profile || (mapRoute && mapRoute.profile) || 'driving';
  mapRoute = { key, profile, loading: true };
  mapSel = key;
  mapCloseGoogle(); mapHideCard(); mapMessage('');
  if (mapIsMobile()) mapSheet('peek');
  document.querySelectorAll('#mapItems .mcard').forEach(c => c.classList.toggle('on', c.dataset.key === key));
  mapMarkers.forEach((m, k) => m.getElement().classList.toggle('sel', k === key));
  mapDrawRoute();
  renderRoutePanel();
  try {
    if (!mapUser) {
      const pos = await mapGetPosition();
      if (seq !== mapRouteSeq) return;
      mapSetUser(pos);
    }
    const url = MAP_ROUTERS[profile] + mapUser[1] + ',' + mapUser[0] + ';' + r.geo[1] + ',' + r.geo[0] + '?overview=full&geometries=geojson';
    const res = await fetch(url, { signal: AbortSignal.timeout(15000), referrerPolicy: 'strict-origin-when-cross-origin' });
    const data = await res.json();
    if (seq !== mapRouteSeq) return;
    const best = data.code === 'Ok' && data.routes && data.routes[0];
    if (!best) throw 'map_route_none';
    mapRoute = { key, profile, distance: best.distance, duration: best.duration, line: best.geometry };
  } catch (err) {
    if (seq !== mapRouteSeq) return;
    mapRoute = { key, profile, error: typeof err === 'string' ? err : 'map_route_fail' };
  }
  renderRoutePanel();
  mapDrawRoute(true);
  renderMapMarkers();
}
function mapClearRoute() {
  mapRouteSeq++;
  mapRoute = null;
  renderRoutePanel();
  mapDrawRoute();
  renderMapMarkers();
}
function mapDrawRoute(fit) {
  if (!mapObj || !mapStyleReady) return;
  const line = mapRoute && mapRoute.line;
  const data = { type: 'FeatureCollection', features: line ? [{ type: 'Feature', properties: {}, geometry: line }] : [] };
  if (mapObj.getSource('route')) mapObj.getSource('route').setData(data);
  else {
    mapObj.addSource('route', { type: 'geojson', data });
    const layout = { 'line-cap': 'round', 'line-join': 'round' };
    mapObj.addLayer({ id: 'route-case', type: 'line', source: 'route', layout, paint: { 'line-color': '#fff', 'line-width': 9 } });
    mapObj.addLayer({ id: 'route-line', type: 'line', source: 'route', layout, paint: { 'line-color': '#1a73e8', 'line-width': 5 } });
  }
  if (!line || !fit || currentPageId !== 'p_map') return;
  const pts = line.coordinates.concat([[mapUser[1], mapUser[0]]]);
  const bounds = pts.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0]));
  const panel = mapEl('mapRoute').offsetHeight;
  const padding = mapIsMobile() ? { top: 60, left: 36, right: 60, bottom: 150 + panel + 24 } : { top: panel + 40, left: 60, right: 80, bottom: 60 };
  mapObj.fitBounds(bounds, { padding, maxZoom: 17, animate: mapMotion() });
}
function renderRoutePanel() {
  const box = mapEl('mapRoute'), r = mapRoute && mapRow(mapRoute.key);
  mapEl('mapView').classList.toggle('routing', !!r);
  box.hidden = !r;
  if (!r) return;
  const d = T(), km = mapRoute.distance / 1000;
  const info = mapRoute.loading ? `<p class="muted"><i class="fa-solid fa-spinner fa-spin"></i> ${esc(d.map_route_loading)}</p>`
    : mapRoute.error ? `<p class="map-route-err">${esc(d[mapRoute.error])}</p>`
    : `<div class="map-route-sum"><b>${esc(fmt(d.map_min, { n: Math.max(1, Math.round(mapRoute.duration / 60)) }))}</b><span>${esc(fmt(d.map_km, { n: km < 10 ? km.toFixed(1) : Math.round(km) }))}</span></div>`;
  box.innerHTML = `<div class="map-route-head"><b><i class="fa-solid fa-route"></i> ${esc(r.name)}</b><button type="button" data-route-clear title="${esc(d.map_route_clear)}" aria-label="${esc(d.map_route_clear)}">✕</button></div>
    <div class="map-route-modes">${[['driving', 'fa-car', d.map_car], ['foot', 'fa-person-walking', d.map_walk]].map(([k, i, t]) =>
      `<button type="button" class="${mapRoute.profile === k ? 'on' : ''}" aria-pressed="${mapRoute.profile === k}" data-profile="${k}"><i class="fa-solid ${i}"></i> ${esc(t)}</button>`).join('')}</div>
    ${info}
    <a target="_blank" rel="noopener" href="${esc(mapDirLink(r.geo.join(','), mapRoute.profile, mapUser))}"><i class="fa-solid fa-arrow-up-right-from-square"></i> ${esc(d.map_gmaps_dir)}</a>
    <small>${esc(d.map_route_note)}</small>`;
}
