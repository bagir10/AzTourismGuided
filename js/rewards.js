// =====================================================================
// COIN VƏ QARABAĞ KOLLEKSİYASI: check-in, seriya, nişanlar, mağaza
// Yoxlamalar (GPS məsafə, şəkil vaxtı, sürət, günlük limit) js/api.js → checkIn
// Real rejimdə eyni yoxlamaları server təkrarlayır.
// =====================================================================

const CK = { catKey: null, id: null, qr: null, busy: false };
const rwDay = t => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); };
const rwTime = t => { const d = new Date(t); return rwDay(t) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

// Check-in mümkün olan kateqoriya (turlar, təcrübələr, tələbələr yox)
function canCheckIn(catKey) { return /^(landmarks|parks|restaurants|hotels|guesthouses)_/.test(catKey); }

function badgeHint(b) {
  const d = T();
  if (b.rule === 'streak') return fmt(d.rw_get_streak, { n: REWARDS.streakDays });
  if (b.rule === 'rare') return d.rw_get_rare;
  const names = b.places.map(k => { const [c, i] = k.split('|'), it = getEntity(c, i); return it ? L(it.name) : null; }).filter(Boolean);
  return fmt(d.rw_get_place, { p: names.join(' / ') });
}
function badgeHTML(b, owned) {
  return `<div class="rw-badge ${owned ? 'on' : ''} ${b.rare ? 'rare' : ''}" style="--bc:${b.color}"><div class="rw-medal"><i class="fa-solid ${b.icon}"></i></div>
    <b>${esc(L(b.name))}</b><small>${esc(owned ? (b.rare ? '★' : '✓') : badgeHint(b))}</small></div>`;
}

// ---------------- Səhifə: #/rewards ----------------
async function renderRewards() {
  const d = T(), box = document.getElementById('rewardsBody');
  const how = `<div class="rw-how">${[['fa-location-dot', d.rw_h1_t, fmt(d.rw_h1_d, { r: REWARDS.radiusM })], ['fa-camera', d.rw_h2_t, d.rw_h2_d],
    ['fa-coins', d.rw_h3_t, fmt(d.rw_h3_d, { c: REWARDS.checkinCoins, s: REWARDS.streakDays, p: REWARDS.placesPerDay })], ['fa-gift', d.rw_h4_t, d.rw_h4_d]]
    .map(([i, t, s], n) => `<div class="rw-step"><span>${n + 1}</span><i class="fa-solid ${i}"></i><b>${esc(t)}</b><p>${esc(s)}</p></div>`).join('')}</div>`;
  const places = REWARD_BADGES.filter(b => b.places).flatMap(b => b.places).map(k => { const [c, i] = k.split('|'), it = getEntity(c, i); return it ? { c, i, it } : null; }).filter(Boolean);
  const placesHTML = `<h2 class="section-title" style="margin-top:44px">${esc(d.rw_places)}</h2><div class="rw-places">${places.map(p =>
    `<a class="rw-place" href="#/place/${p.c}/${p.i}"><img src="${esc(itemImg(p.it))}" alt="" onerror="imgFallback(this,'${p.c}','${p.i}')"><span>${esc(L(p.it.name))}</span><i class="fa-solid fa-location-crosshairs"></i></a>`).join('')}</div>`;

  if (!isLoggedIn) {
    box.innerHTML = how + `<h2 class="section-title" style="margin-top:44px">${esc(d.rw_coll)}</h2><p class="muted" style="margin:-12px 0 20px">${esc(d.rw_coll_d)}</p>
      <div class="rw-coll">${REWARD_BADGES.map(b => badgeHTML(b, false)).join('')}</div>
      <div class="cta-band" style="margin-top:36px"><div><h2>${esc(d.rw_guest)}</h2></div><div class="btns"><button class="btn btn-light" onclick="openAuthModal('login')">${esc(d.btn_login)}</button></div></div>` + placesHTML;
    return;
  }
  box.innerHTML = '<p class="muted">…</p>';
  let r;
  try { r = await API.myRewards(); }
  catch (e) { box.innerHTML = `<p class="alert-band warn"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(d.ck_err_any)}</p>` + how; return; }
  const stats = [['fa-coins', r.balance, d.rw_balance], ['fa-fire', r.streak, d.rw_streak], ['fa-location-dot', r.placesToday, d.rw_today], ['fa-medal', r.badges.length + '/' + REWARD_BADGES.length, d.rw_badges]];
  const shop = REWARD_SHOP.map(it => {
    const have = it.kind === 'badge' && r.badges.includes(it.badge), off = it.available === false;
    const btn = have ? `<span class="muted">${esc(d.rw_have)}</span>` : off ? `<span class="muted">${esc(d.rw_soon)}</span>`
      : `<button class="btn btn-primary btn-sm" ${r.balance < it.cost ? 'disabled' : ''} onclick="redeemItem('${it.id}')">${esc(d.rw_redeem)}</button>`;
    return `<div class="rw-shop-item ${off ? 'off' : ''}"><i class="fa-solid ${it.icon}"></i><div style="flex:1"><b>${esc(L(it.name))}</b><small><i class="fa-solid fa-coins"></i> ${it.cost}</small></div>${btn}</div>`;
  }).join('');
  const cps = r.coupons.length ? r.coupons.map(c => {
    const st = c.usedAt ? d.rw_cp_used : c.expiresAt < Date.now() ? d.rw_cp_expired : fmt(d.rw_cp_until, { d: rwDay(c.expiresAt) });
    return `<div class="rw-coupon ${c.usedAt || c.expiresAt < Date.now() ? 'dead' : ''}"><div class="pct">-${c.percent}%</div><div style="flex:1"><code>${esc(c.code)}</code><small>${esc(d['rw_scope_' + c.scope])} · ${esc(st)}</small></div></div>`;
  }).join('') + `<p class="muted" style="font-size:13px">${esc(d.rw_cp_show)}</p>` : `<p class="muted">${esc(d.rw_coupons_none)}</p>`;
  const hist = r.checkins.length ? r.checkins.slice(0, 8).map(c => `<div class="rw-row"><i class="fa-solid ${c.method === 'qr' ? 'fa-qrcode' : c.method === 'photo' ? 'fa-camera' : 'fa-location-dot'}"></i><div style="flex:1"><b>${esc(c.placeName)}</b><small>${rwTime(c.at)}${c.bonus ? ' · ' + esc(d['rw_bonus_' + c.bonus]) : ''}${c.method === 'test' ? ' · test' : ''}</small></div><span class="plus">+${c.coins}</span></div>`).join('')
    : `<p class="muted">${esc(d.rw_history_none)}</p>`;
  const reason = x => x.reason === 'checkin' ? d.rw_reason_checkin : x.reason === 'revoked' ? d.rw_reason_revoked : d.rw_reason_shop;
  const ledger = r.ledger.slice(0, 8).map(x => `<div class="rw-row"><div style="flex:1"><b>${esc(reason(x))}</b><small>${esc(x.note)} · ${rwTime(x.at)}</small></div><span class="${x.amount < 0 ? 'minus' : 'plus'}">${x.amount > 0 ? '+' : ''}${x.amount}</span></div>`).join('');

  box.innerHTML = `<div class="rw-stats">${stats.map(([i, n, t]) => `<div class="rw-stat"><i class="fa-solid ${i}"></i><b>${n}</b><span>${esc(t)}</span></div>`).join('')}</div>
    <h2 class="section-title" style="margin-top:40px">${esc(d.rw_coll)}</h2><p class="muted" style="margin:-12px 0 20px">${esc(d.rw_coll_d)}</p>
    <div class="rw-coll">${REWARD_BADGES.map(b => badgeHTML(b, r.badges.includes(b.id))).join('')}</div>
    <div class="rw-two">
      <div><h2 class="section-title">${esc(d.rw_shop)}</h2><p class="muted" style="margin:-12px 0 16px">${esc(d.rw_shop_d)}</p><div class="panel-card" style="padding:8px 18px">${shop}</div>
        <h2 class="section-title" style="margin-top:32px">${esc(d.rw_coupons)}</h2><div>${cps}</div></div>
      <div><h2 class="section-title">${esc(d.rw_history)}</h2><div class="panel-card" style="padding:8px 18px">${hist}</div>
        ${ledger ? `<h2 class="section-title" style="margin-top:32px">${esc(d.rw_ledger)}</h2><div class="panel-card" style="padding:8px 18px">${ledger}</div>` : ''}</div>
    </div>
    <h2 class="section-title" style="margin-top:44px">${esc(d.rw_how)}</h2>${how}
    <p class="alert-band warn" style="margin-top:20px"><i class="fa-solid fa-shield-halved"></i> ${esc(d.rw_fair)}</p>` + placesHTML;
}

async function redeemItem(id) {
  const d = T(), it = REWARD_SHOP.find(x => x.id === id); if (!it) return;
  if (!confirm(fmt(d.rw_confirm, { n: L(it.name), c: it.cost }))) return;
  try { await API.redeem(id); renderRewards(); }
  catch (e) { alert(d['rw_err_' + (e.code || e.message)] || d.ck_err_any); }
}

// ---------------- Check-in pəncərəsi ----------------
function openCheckin(catKey, id) {
  if (!isLoggedIn) { afterLogin = () => openCheckin(catKey, id); openAuthModal('login'); return; }
  Object.assign(CK, { catKey, id, qr: null, busy: false });
  renderCheckin();
  document.getElementById('checkinModal').classList.add('active');
}
function openQrCheckin(bizId, token) {
  if (!isLoggedIn) { afterLogin = () => openQrCheckin(bizId, token); openAuthModal('login'); return; }
  Object.assign(CK, { catKey: null, id: null, qr: { bizId, token }, busy: false });
  renderCheckin();
  document.getElementById('checkinModal').classList.add('active');
}
function closeCheckin() { document.getElementById('checkinModal').classList.remove('active'); }

function renderCheckin(msg) {
  const d = T(), box = document.getElementById('checkinBody');
  const it = CK.qr ? null : getEntity(CK.catKey, CK.id);
  const biz = CK.qr ? allBiz.find(b => b.id === CK.qr.bizId) : null;
  const name = it ? L(it.name) : biz ? biz.name : '';
  const hasCoords = CK.qr || (it && it.lat && it.lng);
  box.innerHTML = `<button class="modal-x" onclick="closeCheckin()">✕</button>
    <div class="eyebrow"><i class="fa-solid ${CK.qr ? 'fa-qrcode' : 'fa-location-crosshairs'}"></i> ${esc(CK.qr ? d.ck_qr_title : d.ck_title)}</div>
    <h2 style="color:var(--brand-deep);margin:4px 0 8px">${esc(name)}</h2>
    <p class="muted" style="font-size:14px">${esc(fmt(d.ck_rules, { r: REWARDS.radiusM }))}</p>
    <div id="ckMsg">${msg || ''}</div>
    ${!hasCoords ? `<p class="alert-band warn" style="margin-top:14px"><i class="fa-solid fa-circle-info"></i> ${esc(d.ck_no_coords)}</p>` : `
    <div class="ck-acts">
      ${CK.qr ? '' : `<label class="btn btn-primary"><i class="fa-solid fa-camera"></i> ${esc(d.ck_photo)}<input type="file" accept="image/*" capture="environment" hidden onchange="ckPhoto(this)"></label>`}
      <button class="btn ${CK.qr ? 'btn-primary' : 'btn-ghost'}" onclick="doCheckin('${CK.qr ? 'qr' : 'gps'}')"><i class="fa-solid fa-location-dot"></i> ${esc(CK.qr ? d.ck_btn : d.ck_gps)}</button>
    </div>`}
    ${!API.live ? `<button class="btn btn-ghost btn-sm" style="margin-top:12px" onclick="doCheckin('test')"><i class="fa-solid fa-flask"></i> ${esc(d.ck_test)}</button>` : ''}`;
}

function ckPhoto(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  // Kamera ilə indi çəkilən şəklin vaxtı "indi" olur; qalereyadan köhnə şəkil seçiləndə vaxt köhnə olur.
  // Real rejimdə şəkil serverə yüklənir, EXIF vaxtı və koordinatı orada da yoxlanılır.
  doCheckin('photo', { photoTakenAt: f.lastModified || 0, photo: f });
}

function getPosition() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('NO_GPS'));
    navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }),
      () => rej(new Error('NO_GPS')), { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });
}

async function doCheckin(method, extra) {
  if (CK.busy) return; CK.busy = true;
  const d = T(), msg = h => { const m = document.getElementById('ckMsg'); if (m) m.innerHTML = h; };
  const it = CK.qr ? null : getEntity(CK.catKey, CK.id);
  msg(`<p class="muted" style="margin-top:12px"><i class="fa-solid fa-spinner fa-spin"></i> ${esc(d.ck_wait)}</p>`);
  try {
    let pos = {};
    if (method !== 'test') pos = await getPosition();
    const data = Object.assign({ method, lat: pos.lat, lng: pos.lng, accuracy: pos.accuracy }, extra || {});
    delete data.photo;
    if (CK.qr) Object.assign(data, { bizId: CK.qr.bizId, token: CK.qr.token });
    else Object.assign(data, { placeKey: CK.catKey + '|' + CK.id, placeName: L(it.name), placeLat: it.lat, placeLng: it.lng });
    const res = await API.checkIn(data);
    const nb = res.newBadges.map(id => REWARD_BADGES.find(b => b.id === id)).filter(Boolean);
    document.getElementById('checkinBody').innerHTML = `<button class="modal-x" onclick="closeCheckin()">✕</button>
      <div class="ck-done"><div class="ck-coin"><i class="fa-solid fa-coins"></i></div>
      <h2>${esc(fmt(d.ck_ok, { c: res.coins }))}</h2>
      ${res.bonus ? `<p class="hp-kind" style="display:inline-block;margin:6px 0">${esc(d['rw_bonus_' + res.bonus])}</p>` : ''}
      ${res.checkin.dist != null ? `<p class="muted">${esc(fmt(d.ck_dist, { d: res.checkin.dist }))}</p>` : ''}
      ${nb.length ? `<div style="margin:16px 0"><b>${esc(d.ck_new_badge)}</b><div class="rw-coll" style="justify-content:center;margin-top:10px">${nb.map(b => badgeHTML(b, true)).join('')}</div></div>` : ''}
      <a class="btn btn-primary" href="#/rewards" onclick="closeCheckin()">${esc(d.ck_open_rewards)}</a></div>`;
  } catch (e) {
    const code = e.code || e.message;
    msg(`<p class="alert-band warn" style="margin-top:12px"><i class="fa-solid fa-triangle-exclamation"></i> ${esc(fmt(d['ck_err_' + code] || d.ck_err_any, { d: e.dist || '?', r: REWARDS.radiusM }))}</p>`);
  }
  CK.busy = false;
}
