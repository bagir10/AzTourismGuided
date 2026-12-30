// =====================================================================
// XƏRİTƏ: Google Maps birbaşa saytın içində (iframe embed, açar tələb etmir)
// Açar (GOOGLE_MAPS_KEY) yazılsa, rəsmi Maps Embed API istifadə olunur.
// =====================================================================
let mapCat = 'all', mapSel = null;

function placeCoords(it) { return (it && it.lat && it.lng) ? { lat: Number(it.lat), lng: Number(it.lng) } : null; }
function allPlaceRows(filterCat, q) {
  const rows = [];
  CAT_TYPES.forEach(c => { if (filterCat !== 'all' && filterCat !== c.k) return; ['susa', 'xankendi'].forEach(city => (categoryData[c.k + '_' + city] || []).forEach(it => {
    if (!q || (it.name.AZ + ' ' + L(it.name)).toLocaleLowerCase('az').includes(q)) rows.push([c.k + '_' + city, it]); })); });
  return rows;
}
function placeQuery(catKey, it) { return (it.address ? it.address + ', ' : '') + (it.name.AZ || '') + ', ' + (catKey.endsWith('_susa') ? 'Şuşa' : 'Xankəndi') + ', Azərbaycan'; }
// Saytın içində göstərilən xəritənin ünvanı
function mapEmbedUrl(query, lat, lng, zoom) {
  const q = (lat && lng) ? lat + ',' + lng : query, hl = { AZ: 'az', ENG: 'en', RU: 'ru' }[currentLang] || 'en';
  if (typeof GOOGLE_MAPS_KEY === 'string' && GOOGLE_MAPS_KEY) return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(GOOGLE_MAPS_KEY)}&q=${encodeURIComponent(q)}&zoom=${zoom || 16}&language=${hl}`;
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=${zoom || 16}&hl=${hl}&output=embed`;
}
// İstəyə görə: marşrut üçün Google Maps-də açmaq
function mapLink(query, lat, lng) { return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent((lat && lng) ? lat + ',' + lng : query); }
function mapFrame(src, cls) { return `<iframe class="${cls || 'map-frame'}" src="${esc(src)}" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade" title="Google Maps"></iframe>`; }

function renderMap(q) {
  const d = T();
  if (q && q.get('place')) { const [c, id] = q.get('place').split('|'); mapSel = { catKey: c, id }; }
  document.getElementById('mapTools').innerHTML = `<button class="btn btn-primary btn-sm" onclick="openOffline()"><i class="fa-solid fa-download"></i> ${esc(d.off_btn)}</button>`;
  renderMapList();
  if (mapSel && getEntity(mapSel.catKey, mapSel.id)) mapShow(mapSel.catKey, mapSel.id, true);
  else document.getElementById('lmap').innerHTML = mapFrame(mapEmbedUrl('Şuşa, Azərbaycan', null, null, 13), 'gmap');
}
function renderMapList() {
  const d = T();
  const chips = [['all', d.all_places, 'fa-layer-group']].concat(CAT_TYPES.map(c => [c.k, d[c.t], c.icon]));
  document.getElementById('mapChips').innerHTML = chips.map(([k, t, i]) => `<button class="chip ${mapCat === k ? 'on' : ''}" onclick="mapCat='${k}'; renderMapList()"><i class="fa-solid ${i}"></i> ${esc(t)}</button>`).join('');
  const q = document.getElementById('mapSearch').value.trim().toLocaleLowerCase('az');
  const rows = allPlaceRows(mapCat, q);
  // Böyük məkan kartları: klik → yuxarıdakı xəritədə göstər
  const html = rows.slice(0, 300).map(([c, it]) => `<div class="map-tile ${mapSel && mapSel.catKey === c && mapSel.id === it.id ? 'on' : ''}" onclick="mapShow('${c}','${it.id}')">
      <div class="mt-img"><img src="${esc(itemImg(it))}" alt="" loading="lazy" onerror="imgFallback(this,'${c}','${it.id}')"><span class="mt-pin"><i class="fa-solid fa-location-dot"></i> ${esc(d.map_show)}</span></div>
      <div class="mt-txt"><b>${esc(L(it.name))}</b><small>${esc(routeTypeLabel(c))}</small>
        <a class="more" href="#/place/${c}/${it.id}" onclick="event.stopPropagation()">${esc(d.a_open)}</a></div></div>`).join('');
  document.getElementById('mapCount').innerText = fmt(d.map_count, { n: rows.length });
  document.getElementById('mapItems').innerHTML = html || `<div class="empty-box" style="grid-column:1/-1">${esc(d.search_empty)}</div>`;
}
function mapShow(catKey, id, noList) {
  const d = T(), it = getEntity(catKey, id); if (!it) return;
  mapSel = { catKey, id };
  const p = placeCoords(it);
  document.getElementById('lmap').innerHTML = mapFrame(mapEmbedUrl(placeQuery(catKey, it), p && p.lat, p && p.lng, 16), 'gmap');
  const card = document.getElementById('mapCard');
  card.innerHTML = `<img src="${esc(itemImg(it))}" alt="" onerror="imgFallback(this,'${catKey}','${id}')"><div style="flex:1;min-width:0"><b>${esc(L(it.name))}</b><br><small class="muted">${esc(routeTypeLabel(catKey))}</small>
    <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><a class="btn btn-primary btn-sm" href="#/place/${catKey}/${id}">${esc(d.a_open)}</a><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${mapLink(placeQuery(catKey, it), p && p.lat, p && p.lng)}"><i class="fa-solid fa-diamond-turn-right"></i> ${esc(d.map_route)}</a></div></div>
    <button class="back-btn" style="align-self:flex-start" onclick="this.parentNode.classList.remove('show')">✕</button>`;
  card.classList.add('show');
  if (!noList) { const v = document.querySelector('.map-view'), y = v.getBoundingClientRect().top + window.scrollY - (document.querySelector('.hdr') || { offsetHeight: 0 }).offsetHeight - 10; window.scrollTo({ top: y, behavior: 'smooth' }); }
  if (!noList) renderMapList();
}

// Detal səhifəsində xəritə (saytın içində)
function detailMapHTML(catKey, it) {
  const d = T(), p = placeCoords(it);
  return mapFrame(mapEmbedUrl(placeQuery(catKey, it), p && p.lat, p && p.lng, 16)) +
    `<a class="btn btn-ghost btn-sm" style="margin-top:10px" target="_blank" rel="noopener" href="${mapLink(placeQuery(catKey, it), p && p.lat, p && p.lng)}"><i class="fa-solid fa-diamond-turn-right"></i> ${esc(d.map_route)}</a>`;
}
function initDetailMap() {}
function distM(a, b) { const R = 6371000, r = x => x * Math.PI / 180; const dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }

// ---- OFFLINE PAKET (service worker + Cache API) ----
// Sayt faylları, məkan şəkilləri, marşrut və səsli bələdçi yüklənir. Google xəritəsi offline işləmir.
const CORE_FILES = ['index.html', 'css/style.css', 'js/data.js', 'js/data-susa.js', 'js/geo-data.js', 'js/store.js', 'js/demo-data.js', 'js/api.js', 'js/config.js', 'js/google-auth.js', 'js/i18n.js', 'js/app.js',
  'js/booking.js', 'js/features.js', 'js/map.js', 'js/today.js', 'js/audio.js', 'js/stories.js', 'js/community.js', 'js/rewards.js', 'js/home.js', 'js/content.js', 'js/regions.js', 'images/logo.png'];
let swReg = null;
async function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return null;
  try { swReg = await navigator.serviceWorker.register('sw.js'); } catch (e) { swReg = null; }
  return swReg;
}
function offlineInfo() { try { return JSON.parse(localStorage.getItem('azt_offline')) || null; } catch (e) { return null; } }
function offlineUrls(city, withRoute) {
  const urls = new Set(CORE_FILES);
  CAT_TYPES.forEach(c => (categoryData[c.k + '_' + city] || []).forEach(it => { const g = (it.gallery && it.gallery[0]) || it.img; if (g && !String(g).startsWith('data:')) urls.add(g); }));
  if (withRoute) routeItems.forEach(k => { const r = findRouteItem(k); if (r && r.it.img && !String(r.it.img).startsWith('data:')) urls.add(r.it.img); });
  ['images/hero.jpg', 'images/susa-qalasi.jpg', 'images/zefer-parki.jpg'].forEach(u => urls.add(u));
  return [...urls];
}
function openOffline() {
  const d = T(), info = offlineInfo();
  const box = document.getElementById('offlineBody');
  const supported = 'serviceWorker' in navigator && 'caches' in window && location.protocol !== 'file:';
  box.innerHTML = `<h3><i class="fa-solid fa-download" style="color:var(--brand)"></i> ${esc(d.off_title)}</h3><p class="muted" style="margin:6px 0 16px">${esc(d.off_desc)}</p>
    ${supported ? '' : `<div class="demo-note">${esc(d.off_nofile)}</div>`}
    <div class="form-group"><label>${esc(d.sc_city)}</label><div class="seg" id="offCity"><button class="on" data-c="susa" onclick="offPick(this)">${esc(d.city_susa)}</button><button data-c="xankendi" onclick="offPick(this)">${esc(d.city_xankendi)}</button></div></div>
    <label class="bk-agree"><input type="checkbox" id="offRoute" checked onchange="offEstimate()"> <span>${esc(d.off_route)} (${routeItems.length})</span></label>
    <ul class="check-list" style="margin:6px 0 14px;font-size:14px">${[d.off_i1, d.off_i2, d.off_i3, d.off_i4, d.off_i5].map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <div class="demo-note" style="margin-bottom:12px">${esc(d.off_tiles_no)}</div>
    <p id="offSize" style="font-weight:600"></p><div class="off-bar"><div id="offProg"></div></div>
    ${info ? `<p class="muted" style="font-size:13px;margin-top:8px"><i class="fa-solid fa-circle-check" style="color:var(--brand)"></i> ${esc(fmt(d.off_have, { c: cityName(info.city), t: new Date(info.at).toLocaleString(), s: (info.bytes / 1048576).toFixed(1) }))}</p>` : ''}
    <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap"><button class="btn btn-primary" id="offGo" ${supported ? '' : 'disabled'} onclick="downloadTrip()"><i class="fa-solid fa-download"></i> ${esc(d.off_btn)}</button>
    ${info ? `<button class="btn btn-ghost" onclick="clearOffline()">${esc(d.off_clear)}</button>` : ''}<button class="btn btn-ghost" onclick="closeModal('offlineModal')">${esc(d.btn_back)}</button></div>`;
  document.getElementById('offlineModal').classList.add('active');
  offEstimate();
}
function offPick(b) { document.querySelectorAll('#offCity button').forEach(x => x.classList.toggle('on', x === b)); offEstimate(); }
function offCity() { const b = document.querySelector('#offCity button.on'); return b ? b.dataset.c : 'susa'; }
function offEstimate() {
  const d = T(), urls = offlineUrls(offCity(), document.getElementById('offRoute').checked);
  const imgs = urls.filter(u => /\.(jpe?g|png|webp)$/i.test(u)).length, tiles = 0;
  const mb = (0.9 + imgs * 0.18 + tiles * 0.02).toFixed(1);
  document.getElementById('offSize').innerText = fmt(d.off_size, { n: urls.length + tiles, mb });
}
async function downloadTrip() {
  const d = T(), city = offCity(), btn = document.getElementById('offGo');
  btn.disabled = true;
  await registerSW();
  const urls = offlineUrls(city, document.getElementById('offRoute').checked);
  ['https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/js/all.min.js'].forEach(u => urls.push(u));
  const cache = await caches.open('azt-offline-v1');
  let done = 0, bytes = 0, failed = 0;
  for (const u of urls) {
    try { const r = await fetch(u, { mode: u.startsWith('http') ? 'cors' : 'same-origin' }); if (r.ok) { const b = await r.clone().blob(); bytes += b.size; await cache.put(u, r); } else failed++; } catch (e) { failed++; }
    done++; document.getElementById('offProg').style.width = (done / urls.length * 100) + '%';
  }
  try { localStorage.setItem('azt_offline', JSON.stringify({ city, at: Date.now(), bytes, files: done - failed, tours: allTours.map(t => t.id) })); } catch (e) {}
  document.getElementById('offSize').innerText = fmt(d.off_done, { n: done - failed, mb: (bytes / 1048576).toFixed(1) });
  btn.disabled = false;
}
async function clearOffline() { try { await caches.delete('azt-offline-v1'); } catch (e) {} localStorage.removeItem('azt_offline'); openOffline(); }
window.addEventListener('online', () => document.body.classList.remove('is-offline'));
window.addEventListener('offline', () => document.body.classList.add('is-offline'));
