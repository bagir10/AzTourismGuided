// =====================================================================
// Tur paketləri, fərdi səyahət (3 şirkətdən təklif + Sİ planlayıcı),
// şəxsi kabinet, xəritə, təhlükəsizlik.
// =====================================================================

// ---------------- TUR PAKETLƏR ----------------
let tourTab = 'co', tourCityF = 'all';
function renderTours(q) {
  const d = T();
  if (q && q.get('city')) tourCityF = q.get('city') || 'all';
  if (q && q.get('tab')) tourTab = q.get('tab');
  document.getElementById('tourTabs').innerHTML = [['co', d.tours_tab_co, 'fa-briefcase'], ['our', d.tours_tab_our, 'fa-sun'], ['deals', d.tours_tab_deals, 'fa-tags']]
    .map(([k, t, i]) => `<button class="tab ${tourTab === k ? 'on' : ''}" onclick="tourTab='${k}'; renderTours()"><i class="fa-solid ${i}"></i> ${esc(t)}</button>`).join('');
  document.getElementById('tourCity').innerHTML = [['all', d.city_all], ['xankendi', d.city_xankendi], ['susa', d.city_susa]]
    .map(([k, t]) => `<button class="chip ${tourCityF === k ? 'on' : ''}" onclick="tourCityF='${k}'; renderTours()">${esc(t)}</button>`).join('');
  const cityOk = t => tourCityF === 'all' || t.city === tourCityF || t.city === 'both';
  const list = tourTab === 'deals' ? allTours.filter(t => dealOf(t) && cityOk(t)).sort((a, b) => dealOf(a).date.localeCompare(dealOf(b).date))
    : allTours.filter(t => (tourTab === 'our') === (t.owner === 'azturizm') && cityOk(t));
  const demo = document.getElementById('tourDemo');
  demo.style.display = list.some(t => t.demo) || tourTab === 'deals' ? '' : 'none';
  demo.innerHTML = tourTab === 'deals' ? `<i class="fa-solid fa-tags"></i> ${esc(fmt(d.deals_info, { n: LASTMINUTE_MAX_DAYS }))}${list.some(t => t.demo) ? ' ' + esc(d.tours_demo) : ''}` : `<i class="fa-solid fa-flask"></i> ${esc(d.tours_demo)}`;
  document.getElementById('tourGrid').innerHTML = list.length ? list.map(tourCardHTML).join('') : `<div class="empty-box" style="grid-column:1/-1">${esc(tourTab === 'deals' ? d.deals_none : d.tour_none)}</div>`;
  updateFavUI(); initReveal();
}

function renderTourDetail(id) {
  const d = T(), t = allTours.find(x => x.id === id), box = document.getElementById('tourBody');
  if (!t) { box.innerHTML = `<div class="empty-box">${esc(d.tour_none)}</div>`; return; }
  const it = tourAsItem(t), k = routeKey('tours', t.id), deal = dealOf(t);
  const biz = allBiz.find(b => b.id === t.owner);
  const owner = t.owner === 'azturizm' ? 'AzTourism Guide' : (biz ? biz.name : '');
  const prog = (t.program || []).map(([time, c, pid]) => { const p = getEntity(c, pid); return p ? `<li><b>${esc(time)}</b><a onclick="location.hash='#/place/${c}/${pid}'">${esc(L(p.name))}</a></li>` : ''; }).join('');
  const li = arr => (L(arr) || []).map(x => `<li>${esc(x)}</li>`).join('');
  const wa = biz && waLink(biz.phone);
  box.innerHTML = `<div style="margin-bottom:18px;"><button class="back-btn" onclick="history.length>1?history.back():location.hash='#/tours'">${esc(d.btn_back)}</button></div>
    ${t.demo ? `<div class="demo-note"><i class="fa-solid fa-flask"></i> ${esc(d.tours_demo)}</div>` : ''}
    <div class="tour-head">
      <div>
        <img class="detail-hero-img" src="${esc(it.img)}" alt="" onerror="this.onerror=null;this.src=placeholderFor('landmarks_susa','x')">
        <h1 style="font-size:clamp(24px,3vw,34px);color:var(--brand-deep);margin:22px 0 8px;">${esc(L(t.title))}</h1>
        <div class="d-loc"><span><i class="fa-solid fa-location-dot"></i> ${esc(cityName(t.city))}</span><span>${esc(fmt(d.days_n, { n: t.days }))}</span><span>${esc(d.tour_by)}: ${esc(owner)}</span></div>
        <p class="d-desc">${esc(L(t.desc))}</p>
        ${prog ? `<div class="d-block"><h3>${esc(d.tour_program)}</h3><ul class="timeline">${prog}</ul></div>` : ''}
        <div class="d-block split-2">
          <div><h3>${esc(d.tour_incl)}</h3><ul class="check-list">${li(t.includes)}</ul></div>
          <div><h3>${esc(d.tour_excl)}</h3><ul class="check-list no">${li(t.excludes)}</ul></div>
        </div>
      </div>
      <aside><div class="tour-price-box">
        <div class="big">${deal ? `<s class="old-price">${esc(t.price)}</s> ${esc(deal.price)}` : esc(t.price)} AZN <small>${esc(d.per_person)}</small></div>
        ${deal ? `<div class="deal-row" style="margin-top:8px">${dealBadge(deal)} <span>${esc(fmt(d.deal_date, { t: deal.date }))}</span>${deal.seats ? `<span>· ${esc(fmt(d.deal_seats, { n: deal.seats }))}</span>` : ''}</div>` : ''}
        <div class="d-contact" style="margin:16px 0;">
          <span><i class="fa-regular fa-calendar"></i> <b>${esc(d.tour_schedule)}:</b> ${esc(L(t.schedule))}</span>
          ${t.hours ? `<span><i class="fa-regular fa-clock"></i> <b>${esc(d.tour_hours)}:</b> ${esc(t.hours)}</span>` : ''}
          <span><i class="fa-solid fa-location-dot"></i> <b>${esc(d.tour_meeting)}:</b> ${esc(L(t.meeting))}</span>
        </div>
        <button class="btn btn-primary btn-block" onclick="startBooking(['${k}'])"><i class="fa-solid fa-calendar-check"></i> ${esc(d.tour_book)}</button>
        <div style="display:flex;gap:8px;margin-top:10px;">
          <button class="btn btn-ghost" style="flex:1" data-fav="${k}" data-label="1" onclick="toggleFav('${k}')"></button>
          ${wa ? `<a class="btn btn-ghost" style="flex:1" target="_blank" rel="noopener" href="${wa}?text=${encodeURIComponent(fmt(d.wa_msg, { p: L(t.title) }))}"><i class="fa-brands fa-whatsapp"></i> ${esc(d.tour_ask)}</a>` : `<button class="btn btn-ghost" style="flex:1" onclick="openSupport()"><i class="fa-solid fa-headset"></i> ${esc(d.tour_ask)}</button>`}
        </div>
      </div></aside>
    </div>`;
  updateFavUI();
}

// ---------------- FƏRDİ SƏYAHƏT ----------------
let customTab = 'req';
function renderCustom(q) {
  const d = T();
  document.getElementById('customTabs').innerHTML = [['req', d.custom_tab_req, 'fa-paper-plane'], ['ai', d.custom_tab_ai, 'fa-robot']]
    .map(([k, t, i]) => `<button class="tab ${customTab === k ? 'on' : ''}" onclick="customTab='${k}'; renderCustom()"><i class="fa-solid ${i}"></i> ${esc(t)}</button>`).join('');
  document.getElementById('customReq').style.display = customTab === 'req' ? '' : 'none';
  document.getElementById('customAi').style.display = customTab === 'ai' ? '' : 'none';
  if (customTab === 'ai') { renderAiGate(); return; }
  const g = k => (q && q.get(k)) || '';
  const t = todayStr();
  const ints = [['history', d.int_history], ['nature', d.int_nature], ['food', d.int_food], ['music', d.int_music], ['photo', d.int_photo], ['family', d.int_family]];
  document.getElementById('customReq').innerHTML = `
    <div class="how-steps">${[d.how1, d.how2, d.how3, d.how4].map((s, i) => `<div><b>${i + 1}</b>${esc(s)}</div>`).join('')}</div>
    <div id="quotaLine"></div>
    <div class="panel-card">
      <div class="form-grid three">
        <div class="form-group"><label>${esc(d.rq_city)}</label><select id="rqCity"><option value="both">${esc(d.opt_both)}</option><option value="xankendi" ${g('city') === 'xankendi' ? 'selected' : ''}>${esc(d.city_xankendi)}</option><option value="susa" ${g('city') === 'susa' ? 'selected' : ''}>${esc(d.city_susa)}</option></select></div>
        <div class="form-group"><label>${esc(d.rq_from)}</label><input type="date" id="rqFrom" min="${t}" value="${esc(g('from') || addDays(t, 7))}"></div>
        <div class="form-group"><label>${esc(d.rq_to)}</label><input type="date" id="rqTo" min="${t}" value="${esc(g('to') || addDays(t, 9))}"></div>
        <div class="form-group"><label>${esc(d.rq_people)}</label><input type="number" id="rqPeople" min="1" max="100" value="${esc(g('people') || 2)}"></div>
        <div class="form-group"><label>${esc(d.rq_budget)}</label><input type="number" id="rqBudget" min="0" placeholder="500"></div>
        <div class="form-group"><label>${esc(d.rq_stay)}</label><select id="rqStay"><option value="hotel">${esc(d.stay_hotel)}</option><option value="guesthouse">${esc(d.stay_guest)}</option><option value="none">${esc(d.stay_none)}</option></select></div>
      </div>
      <div class="form-group"><label>${esc(d.rq_interests)}</label><div class="chips" id="rqInts">${ints.map(([k, t]) => `<button class="chip" data-v="${k}" onclick="this.classList.toggle('on')">${esc(t)}</button>`).join('')}</div></div>
      <label class="bk-agree" style="margin-bottom:16px"><input type="checkbox" id="rqTransport"> <span>${esc(d.rq_transport)}</span></label>
      <div class="form-group"><label>${esc(d.rq_note)}</label><textarea id="rqNote" placeholder="${esc(d.rq_note_ph)}"></textarea></div>
      <div class="form-grid three">
        <div class="form-group"><label>${esc(d.auth_name)}</label><input id="rqName" value="${esc(currentUser ? currentUser.name : '')}"></div>
        <div class="form-group"><label>${esc(d.bk_phone)}</label><input id="rqPhone" type="tel" value="${esc(currentUser ? currentUser.phone || '' : '')}" placeholder="+994"></div>
        <div class="form-group"><label>${esc(d.auth_email)}</label><input id="rqEmail" type="email" value="${esc(currentUser ? currentUser.email : '')}"></div>
      </div>
      <p class="err-text" id="rqErr"></p>
      <button class="btn btn-primary" onclick="sendTripRequest()"><i class="fa-solid fa-paper-plane"></i> ${esc(d.rq_send)}</button>
    </div>`;
  if (isLoggedIn) API.requestQuota().then(qt => { const el = document.getElementById('quotaLine'); if (el) el.innerHTML = `<p class="quota-line"><i class="fa-solid fa-gauge"></i> ${esc(fmt(d.pl_quota, { u: qt.used, l: qt.limit === null ? '∞' : qt.limit }))} · ${esc(d['pl_' + qt.plan])} · <a href="#/plans">${esc(d.nav_plans)}</a></p>`; }).catch(() => {});
}
// Sİ ilə saatbasaat marşrut: yalnız Pro paketdə
async function renderAiGate() {
  const d = T();
  try { mySub = isLoggedIn ? await API.mySubscription() : { plan: 'free' }; } catch (e) {}
  const ok = (PLANS[mySub.plan] || {}).aiRoute;
  document.getElementById('aiLock').innerHTML = ok ? `<p class="quota-line"><i class="fa-solid fa-crown" style="color:var(--gold)"></i> ${esc(d.ai_pro_on)}</p>`
    : `<div class="lock-card"><i class="fa-solid fa-lock"></i><div style="flex:1"><b>${esc(d.ai_lock_t)}</b><p class="muted">${esc(d.ai_lock_d)}</p></div><a class="btn btn-primary" href="#/plans">${esc(d.ai_lock_btn)}</a></div>`;
  document.getElementById('aiForm').classList.toggle('locked', !ok);
}
async function sendTripRequest() {
  const d = T(), v = id => document.getElementById(id).value.trim(), err = m => { document.getElementById('rqErr').innerText = m; };
  const from = v('rqFrom'), to = v('rqTo'), people = Number(v('rqPeople'));
  if (!from || !to || to < from || from < todayStr()) return err(d.rq_err_dates);
  if (!(people >= 1)) return err(d.rq_err_people);
  if (!v('rqName') || !v('rqPhone') || !v('rqEmail')) return err(d.auth_err_fields);
  if (!/^\+?[\d\s()-]{9,}$/.test(v('rqPhone'))) return err(d.bk_err_phone);
  const data = { city: v('rqCity'), dateFrom: from, dateTo: to, days: Math.round((new Date(to) - new Date(from)) / 864e5) + 1, people, budget: Number(v('rqBudget')) || null,
    stay: v('rqStay'), transport: document.getElementById('rqTransport').checked, interests: [...document.querySelectorAll('#rqInts .chip.on')].map(b => b.dataset.v),
    note: v('rqNote'), contact: { name: v('rqName'), phone: v('rqPhone'), email: v('rqEmail').toLowerCase() }, lang: currentLang };
  requireLogin(async () => {
    try {
      const r = await API.createTripRequest(data);
      if (!r.sentTo.length) return err(d.rq_none_co);
      alert(fmt(d.rq_sent, { n: r.sentTo.length }));
      location.hash = '#/account/requests';
    } catch (e) { if (e.code === 'LIMIT') { document.getElementById('rqErr').innerHTML = esc(d.rq_limit) + ` <a href="#/plans">${esc(d.nav_plans)} →</a>`; } else err(d.bk_err_send); }
  });
}

// Sİ planlayıcı (saytdakı məkanlardan avtomatik plan)
let lastPlan = [];
const PLAN_WORDS = {
  cultural: /məscid|saray|qala|qapı|muzey|ev|mədəniyyət|konqres|universitet|büst|türbə|mədrəsə|karvansara|zəfər/,
  archaeological: /kurqan|qala|qapı|karvansara|bürc|hamam|saray|anbar|mədrəsə|bulaq/,
  nature: /park|bağ|düz|bulaq|dağ|zəfər/
};
function generateRoutes() {
  const d = T(), val = id => document.getElementById(id).value;
  if (!(PLANS[mySub.plan] || {}).aiRoute) { location.hash = '#/plans'; return; }
  const from = val('aiFrom').trim() || 'Bakı', to = val('aiTo');
  const days = Math.max(1, Math.min(7, parseInt(val('aiDays'), 10) || 1));
  const people = Math.max(1, parseInt(val('aiPeople'), 10) || 1);
  const re = PLAN_WORDS[val('aiType')] || PLAN_WORDS.cultural;
  const budget = parseInt(val('aiBudget'), 10) || 0;
  const start = val('aiStart') || addDays(todayStr(), 7);
  const cities = to === 'both' ? ['xankendi', 'susa'] : [to];
  const pool = {};
  cities.forEach(c => {
    const sights = [].concat((categoryData['parks_' + c] || []).map(it => ({ catKey: 'parks_' + c, it })), (categoryData['landmarks_' + c] || []).map(it => ({ catKey: 'landmarks_' + c, it })));
    const score = s => (re.test(String(s.it.name.AZ).toLocaleLowerCase('az')) ? 1000 : 0) + Math.min(999, L(s.it.desc).length / 2) + (STORIES[s.it.id] ? 300 : 0);
    pool[c] = { sights: sights.sort((a, b) => score(b) - score(a)), food: (categoryData['restaurants_' + c] || []).map(it => ({ catKey: 'restaurants_' + c, it })),
      hotel: [].concat((categoryData['guesthouses_' + c] || []).map(it => ({ catKey: 'guesthouses_' + c, it })), (categoryData['hotels_' + c] || []).map(it => ({ catKey: 'hotels_' + c, it }))) };
  });
  const take = arr => arr.length ? arr.shift() : null;
  // Saatbasaat cədvəl: hara getməli, harada dayanmalı, harada yemək yeməli, harada qalmalı
  const SLOTS = [['09:00', 'sight', 90], ['10:45', 'sight', 75], ['12:30', 'food', 75], ['14:00', 'sight', 90], ['15:45', 'sight', 60], ['17:00', 'break', 45], ['19:00', 'food', 90], ['21:00', 'stay', 0]];
  const plan = [];
  for (let i = 0; i < days; i++) {
    const c = cities[cities.length > 1 ? (i < Math.ceil(days / 2) ? 0 : 1) : 0], p = pool[c];
    let fi = i * 2;
    const stops = SLOTS.map(([time, kind, min]) => {
      if (kind === 'sight') return { time, kind, min, s: take(p.sights) };
      if (kind === 'food') { const s = p.food[fi++ % Math.max(1, p.food.length)]; return { time, kind, min, s: s || null }; }
      if (kind === 'stay') return { time, kind, min, s: p.hotel[0] || null };
      return { time, kind, min, s: null };
    }).filter(x => x.s || x.kind === 'break');
    plan.push({ city: c, date: addDays(start, i), stops });
  }
  lastPlan = plan;
  const kindLbl = { sight: d.hp_visit, food: d.hp_eat, stay: d.hp_stay, break: d.hp_break };
  const box = document.getElementById('aiResult');
  box.innerHTML = `<div class="plan-summary"><span>${esc(d.plan_from)}: ${esc(from)}</span><span>${esc(cities.map(cityName).join(' + '))}</span><span>${days} ${esc(d.plan_days)}</span><span>${people} ${esc(d.plan_people)}</span>${budget ? `<span>${budget} AZN</span>` : ''}</div>` +
    plan.map((day, i) => `<div class="plan-day"><h3><span>${esc(d.plan_day)} ${i + 1}</span>${esc(cityName(day.city))} · ${esc(day.date)}</h3>` +
      day.stops.map(x => x.kind === 'break' ? `<div class="plan-stop plain"><div class="plan-time">${esc(x.time)}</div><div><b>${esc(d.hp_break)}</b><small>${esc(d.hp_break_d)}</small></div></div>`
        : `<div class="plan-stop" onclick="location.hash='#/place/${x.s.catKey}/${x.s.it.id}'"><div class="plan-time">${esc(x.time)}<small>${x.min ? esc(fmt(d.hp_min, { n: x.min })) : ''}</small></div>
        <img src="${esc(itemImg(x.s.it))}" alt="" onerror="imgFallback(this,'${x.s.catKey}','${x.s.it.id}')"><div style="flex:1"><span class="hp-kind ${x.kind}">${esc(kindLbl[x.kind])}</span><b>${esc(L(x.s.it.name))}</b><small>${esc(L(x.s.it.short))}</small></div>
        ${STORIES[x.s.it.id] ? `<button class="au-badge static" onclick="event.stopPropagation(); openAudio('${x.s.catKey}','${x.s.it.id}')"><i class="fa-solid fa-headphones"></i></button>` : ''}</div>`).join('') + `</div>`).join('') +
    `<p class="muted" style="margin:4px 0 14px;">${esc(d.plan_note)}</p>
     <div class="plan-actions"><button class="btn btn-primary" onclick="bookPlan()"><i class="fa-solid fa-calendar-check"></i> ${esc(d.hp_book)}</button>
     <button class="btn btn-ghost" onclick="addStops(lastPlan.flatMap(day => day.stops.filter(x => x.s).map(x => [x.s.catKey, x.s.it.id])))">${esc(d.plan_add)}</button>
     <button class="btn btn-ghost" onclick="resetAI()">${esc(d.plan_again)}</button></div>`;
  document.getElementById('aiForm').style.display = 'none';
  box.style.display = 'block';
}
// Marşrutdakı restoran və qalacaq yerlərə rezerv (tarix və saat plandan götürülür)
function bookPlan() {
  const keys = [], presets = {};
  lastPlan.forEach(day => day.stops.forEach(x => {
    if (!x.s || !bookType(x.s.catKey)) return;
    const k = routeKey(x.s.catKey, x.s.it.id);
    if (x.kind === 'stay') { if (!presets[k]) { keys.push(k); presets[k] = { date: day.date, dateTo: addDays(lastPlan[lastPlan.length - 1].date, 1) }; } }
    else if (!presets[k]) { keys.push(k); presets[k] = { date: day.date, time: x.time }; }
  }));
  startBooking(keys, presets);
}
function resetAI() { document.getElementById('aiForm').style.display = ''; document.getElementById('aiResult').style.display = 'none'; }

// ---------------- ŞƏXSİ KABİNET ----------------
let accTab = 'overview';
const ACC_TABS = [['overview', 'acc_overview', 'fa-gauge'], ['rewards', 'acc_rewards', 'fa-coins'], ['bookings', 'acc_bookings', 'fa-calendar-check'], ['requests', 'acc_requests', 'fa-paper-plane'], ['favs', 'acc_favs', 'fa-heart'],
  ['groups', 'acc_groups', 'fa-people-group'], ['tickets', 'acc_tickets', 'fa-headset'], ['plan', 'acc_plan', 'fa-crown'], ['profile', 'acc_profile', 'fa-user-pen'], ['settings', 'acc_settings', 'fa-sliders']];
async function renderAccount() {
  const d = T(), box = document.getElementById('accountBody');
  if (!isLoggedIn) {
    if (accTab === 'settings' || accTab === 'favs') return renderAccountGuestTab(box);
    box.innerHTML = `<div class="acc-guest panel-card"><div class="icon"><i class="fa-solid fa-user"></i></div><h2 style="color:var(--brand-deep)">${esc(d.acc_guest_t)}</h2>
      <p class="muted" style="margin-top:6px">${esc(d.acc_guest_d)}</p><ul>${[d.acc_g1, d.acc_g2, d.acc_g3, d.acc_g4].map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn btn-primary" onclick="openAuthModal('register')">${esc(d.btn_register)}</button><button class="btn btn-ghost" onclick="openAuthModal('login')">${esc(d.btn_login)}</button></div>
      <hr style="border:none;border-top:1px solid var(--border-color);margin:26px 0 18px">
      <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap"><a class="chip" href="#/account/favs"><i class="fa-regular fa-heart"></i> ${esc(d.acc_favs)}</a><a class="chip" href="#/account/settings"><i class="fa-solid fa-sliders"></i> ${esc(d.acc_settings)}</a><a class="chip" href="biznes.html"><i class="fa-solid fa-briefcase"></i> ${esc(d.biz_login)}</a></div></div>`;
    return;
  }
  const ini = esc((currentUser.name || '?').charAt(0).toUpperCase());
  const [bookings, reqs, tickets] = await Promise.all([API.myBookings().catch(() => []), API.myTripRequests().catch(() => []), API.myTickets().catch(() => [])]);
  const cnt = { bookings: bookings.length, requests: reqs.length, favs: favs.length, tickets: tickets.length };
  box.innerHTML = `<div class="acc-grid"><aside class="acc-side"><div class="acc-user"><div class="av">${ini}</div><div><b>${esc(currentUser.name)}</b><small>${esc(currentUser.email)}</small></div></div>
    <nav class="acc-nav">${ACC_TABS.map(([k, t, i]) => `<a href="#/account/${k}" class="${accTab === k ? 'on' : ''}"><i class="fa-solid ${i}"></i> ${esc(d[t])}${cnt[k] ? `<span class="cnt">${cnt[k]}</span>` : ''}</a>`).join('')}
      <a onclick="openRoute()"><i class="fa-solid fa-route"></i> ${esc(d.acc_route)}${routeItems.length ? `<span class="cnt">${routeItems.length}</span>` : ''}</a>
      ${isAdmin() ? `<a href="admin.html"><i class="fa-solid fa-user-shield"></i> ${esc(d.admin_panel)}</a>` : ''}
      <hr><a onclick="logoutUser()" style="color:var(--coral)"><i class="fa-solid fa-right-from-bracket" style="color:var(--coral)"></i> ${esc(d.btn_exit)}</a></nav></aside>
    <section id="accMain"></section></div>`;
  const main = document.getElementById('accMain');
  const head = (t, s) => `<h2 class="section-title">${esc(t)}</h2>${s ? `<p class="muted" style="margin:-12px 0 20px">${esc(s)}</p>` : ''}`;
  if (accTab === 'overview') {
    const next = bookings.find(b => ['pending', 'confirmed', 'paid'].includes(b.status));
    const openReq = reqs.find(r => r.status === 'open');
    main.innerHTML = head(fmt(d.acc_hello, { n: currentUser.name.split(' ')[0] }), d.acc_hello_d) +
      `<div class="acc-tiles">${[['bookings', 'fa-calendar-check', d.acc_bookings, cnt.bookings], ['requests', 'fa-paper-plane', d.acc_requests, cnt.requests], ['favs', 'fa-heart', d.acc_favs, cnt.favs], ['route', 'fa-route', d.acc_route, routeItems.length]]
        .map(([k, i, t, n]) => `<div class="acc-tile" onclick="${k === 'route' ? 'openRoute()' : `location.hash='#/account/${k}'`}"><i class="fa-solid ${i}"></i><b>${n}</b><span>${esc(t)}</span></div>`).join('')}</div>` +
      (openReq ? `<div class="req-card"><div class="req-top"><h4><i class="fa-solid fa-paper-plane" style="color:var(--brand)"></i> ${esc(openReq.code)} · ${esc(cityName(openReq.city))}</h4><span class="st-pill st-pending">${esc(d.rq_status_open)}</span></div>
        <p class="muted" style="margin-top:6px">${esc(d.offers_t)}: ${openReq.offers.length}/${openReq.sentTo.length}</p><a class="btn btn-ghost btn-sm" style="margin-top:10px" href="#/account/requests">${esc(d.offers_t)} →</a></div>` : '') +
      (next ? `<div class="req-card"><div class="req-top"><h4><i class="fa-solid fa-calendar-check" style="color:var(--brand)"></i> ${esc(next.place.name)}</h4><span class="st-pill st-${next.status}">${esc(d['st_' + next.status])}</span></div>
        <p class="muted" style="margin-top:6px">${esc(next.date)} ${esc(next.time || '')} · ${esc(next.code)}</p><a class="btn btn-ghost btn-sm" style="margin-top:10px" href="#/account/bookings">${esc(d.acc_bookings)} →</a></div>` : '') +
      `<div class="cta-band" style="padding:30px 32px;margin-top:10px"><div><h2 style="font-size:22px">${esc(d.custom_band_t)}</h2><p>${esc(d.custom_band_d)}</p></div><a class="btn btn-light" href="#/custom">${esc(d.custom_band_btn)}</a></div>`;
  } else if (accTab === 'bookings') {
    main.innerHTML = head(d.acc_bookings) + '<div id="accBookings"></div>';
    renderBookingsInto(document.getElementById('accBookings'));
  } else if (accTab === 'requests') {
    main.innerHTML = head(d.acc_requests) + renderRequests(reqs);
  } else if (accTab === 'favs') {
    main.innerHTML = head(d.acc_favs) + favsGrid();
    updateRouteUI(); updateFavUI();
  } else if (accTab === 'tickets') {
    const loc = { AZ: 'az-AZ', ENG: 'en-GB', RU: 'ru-RU' }[currentLang];
    main.innerHTML = head(d.acc_tickets) + (tickets.length ? tickets.map(t => `<div class="req-card"><div class="req-top"><h4>${esc(t.code)}</h4><span class="st-pill ${t.status === 'open' ? 'st-pending' : t.status === 'answered' ? 'st-confirmed' : 'st-cancelled'}">${esc(d['tk_' + t.status])}</span></div>
      <p class="muted" style="margin-top:6px">${esc(new Date(t.createdAt).toLocaleString(loc))}</p><p style="margin-top:8px">${esc(t.message)}</p>
      ${(t.replies || []).map(r => `<div class="mb-msg"><i class="fa-solid fa-headset"></i> ${esc(r.text)}</div>`).join('')}</div>`).join('')
      : `<div class="empty-box">${esc(d.tk_empty)}<br><br><button class="btn btn-primary" onclick="openSupport('operator')">${esc(d.q_operator)}</button></div>`);
  } else if (accTab === 'profile') {
    main.innerHTML = head(d.acc_profile) + `<div class="panel-card"><div class="form-grid">
        <div class="form-group"><label>${esc(d.auth_name)}</label><input id="pfName" value="${esc(currentUser.name)}"></div>
        <div class="form-group"><label>${esc(d.bk_phone)}</label><input id="pfPhone" type="tel" value="${esc(currentUser.phone || '')}" placeholder="+994"></div>
        <div class="form-group"><label>${esc(d.auth_email)}</label><input value="${esc(currentUser.email)}" disabled></div></div>
        <span class="err-text" id="pfMsg" style="color:var(--brand)"></span><br><button class="btn btn-primary" onclick="saveProfile()">${esc(d.acc_save)}</button></div>
      <div class="panel-card" style="margin-top:20px"><h3 style="margin-bottom:14px">${esc(d.acc_pass_t)}</h3><div class="form-grid">
        <div class="form-group"><label>${esc(d.acc_pass_old)}</label><input id="pfOld" type="password" autocomplete="current-password"></div>
        <div class="form-group"><label>${esc(d.acc_pass_new)}</label><input id="pfNew" type="password" autocomplete="new-password"></div></div>
        <span class="err-text" id="pfPassMsg"></span><br><button class="btn btn-ghost" onclick="changePass()">${esc(d.acc_pass_t)}</button></div>
      <div style="margin-top:20px"><button class="btn btn-ghost btn-sm" style="color:var(--coral)" onclick="openDeleteAccountModal()"><i class="fa-solid fa-trash"></i> ${esc(d.btn_delete_acc)}</button></div>`;
  } else if (accTab === 'groups') {
    const gs = (await API.groupTrips().catch(() => [])).filter(g => g.isMember);
    main.innerHTML = head(d.acc_groups) + (gs.length ? gs.map(g => `<div class="req-card"><div class="req-top"><h4>${esc(cityName(g.city))} · ${esc(g.dateFrom)} → ${esc(g.dateTo)}</h4><span class="st-pill st-confirmed">${esc(fmt(d.grp_count, { n: g.members.length, m: g.max }))}</span></div>
      <div class="mb-msg"><b>${esc(d.grp_members)}:</b> ${g.members.map(m => esc(m.name) + (m.phone ? ' (' + esc(m.phone) + ')' : '')).join(', ')}</div></div>`).join('') + `<a class="btn btn-ghost btn-sm" href="#/together">${esc(d.nav_together)} →</a>`
      : `<div class="empty-box">${esc(d.grp_none_mine)}<br><br><a class="btn btn-primary" href="#/together">${esc(d.nav_together)}</a></div>`);
  } else if (accTab === 'plan') {
    location.hash = '#/plans'; return;
  } else if (accTab === 'rewards') {
    location.hash = '#/rewards'; return;
  } else if (accTab === 'settings') {
    main.innerHTML = head(d.acc_settings) + settingsCard();
  }
}
function renderAccountGuestTab(box) {
  const d = T();
  box.innerHTML = `<div style="margin-bottom:18px"><a class="back-btn" href="#/account">${esc(d.btn_back)}</a></div>` +
    (accTab === 'favs' ? `<h2 class="section-title">${esc(d.acc_favs)}</h2>` + favsGrid() : `<h2 class="section-title">${esc(d.acc_settings)}</h2>` + settingsCard());
  updateRouteUI(); updateFavUI();
}
function favsGrid() {
  const d = T();
  const items = favs.map(k => { const [c, id] = k.split('|'); if (c === 'tours') { const t = allTours.find(x => x.id === id); return t ? tourCardHTML(t) : ''; } const it = getEntity(c, id); return it ? cardHTML(c, it) : ''; }).filter(Boolean);
  return items.length ? `<div class="card-grid three">${items.join('')}</div>` : `<div class="empty-box">${esc(d.favs_empty)}<br><br><a class="btn btn-primary" href="#/explore">${esc(d.nav_explore)}</a></div>`;
}
function settingsCard() {
  const d = T(), dark = document.body.classList.contains('dark-theme');
  return `<div class="panel-card">
    <div class="set-row"><div><b>${esc(d.acc_lang)}</b><small>${esc(d.acc_lang_d)}</small></div><div class="seg">${['AZ', 'ENG', 'RU'].map(l => `<button class="${currentLang === l ? 'on' : ''}" onclick="selectLanguage('${l}')">${l === 'ENG' ? 'English' : l === 'RU' ? 'Русский' : 'Azərbaycan'}</button>`).join('')}</div></div>
    <div class="set-row"><div><b>${esc(d.acc_theme)}</b><small>${esc(d.acc_theme_d)}</small></div><div class="seg"><button class="${dark ? '' : 'on'}" onclick="setTheme('light'); renderAccount()"><i class="fa-solid fa-sun"></i> ${esc(d.theme_light)}</button><button class="${dark ? 'on' : ''}" onclick="setTheme('dark'); renderAccount()"><i class="fa-solid fa-moon"></i> ${esc(d.theme_dark)}</button></div></div>
    <div class="set-row"><div><b>${esc(d.help_center)}</b><small>${esc(d.prep6_d)}</small></div><button class="btn btn-ghost btn-sm" onclick="openSupport()">${esc(d.help_badge)}</button></div>
    <div class="set-row"><div><b>${esc(d.acc_biz_t)}</b><small>${esc(d.acc_biz_d)}</small></div><a class="btn btn-primary btn-sm" href="biznes.html">${esc(d.acc_biz_btn)}</a></div>
  </div>`;
}
async function saveProfile() {
  const d = T();
  try { currentUser = await API.updateMe({ name: document.getElementById('pfName').value.trim() || currentUser.name, phone: document.getElementById('pfPhone').value.trim() }); document.getElementById('pfMsg').innerText = d.acc_saved; renderHeaderUser(); }
  catch (e) { document.getElementById('pfMsg').innerText = d.bk_err_send; }
}
async function changePass() {
  const d = T(), m = document.getElementById('pfPassMsg'), n = document.getElementById('pfNew').value;
  if (n.length < 6) { m.innerText = d.auth_err_pass; return; }
  try { await API.changePassword(document.getElementById('pfOld').value, n); m.style.color = 'var(--brand)'; m.innerText = d.acc_pass_ok; }
  catch (e) { m.style.color = ''; m.innerText = e.code === 'WRONG_PASSWORD' ? d.auth_err_wrong : d.bk_err_send; }
}

// Sorğular və gələn təkliflər (müqayisə)
function renderRequests(reqs) {
  const d = T(), loc = { AZ: 'az-AZ', ENG: 'en-GB', RU: 'ru-RU' }[currentLang];
  if (!reqs.length) return `<div class="empty-box">${esc(d.mb_empty)}<br><br><a class="btn btn-primary" href="#/custom">${esc(d.custom_band_btn)}</a></div>`;
  return reqs.map(r => {
    const min = r.offers.length ? Math.min(...r.offers.map(o => o.price)) : null;
    const st = { open: ['st-pending', d.rq_status_open], accepted: ['st-paid', d.rq_status_accepted], cancelled: ['st-cancelled', d.rq_status_cancelled] }[r.status] || ['', r.status];
    const cells = r.sentTo.map(s => {
      const o = r.offers.find(x => x.bizId === s.bizId);
      if (!o) return `<div class="offer waiting"><i class="fa-regular fa-hourglass-half" style="font-size:22px"></i><b>${esc(s.bizName)}</b><span>${esc(d.offers_wait)}</span></div>`;
      const cls = o.status === 'accepted' ? 'chosen' : (r.status === 'open' && o.price === min && r.offers.length > 1 ? 'best' : '');
      return `<div class="offer ${cls}" data-best="${esc(d.offers_best)}"><h5>${esc(o.bizName)}${o.demo ? ` <span class="lvl caution">${esc(d.demo_tag)}</span>` : ''}</h5><div class="price">${esc(o.price)} AZN</div>
        <p>${esc(o.desc)}</p>${(o.includes || []).length ? `<ul class="check-list" style="font-size:13px">${o.includes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${o.bizPhone ? `<p><i class="fa-solid fa-phone"></i> <a href="tel:${esc(o.bizPhone.replace(/\s/g, ''))}">${esc(o.bizPhone)}</a></p>` : ''}
        ${r.status === 'open' ? `<button class="btn btn-primary btn-sm" onclick="pickOffer('${r.id}','${o.id}','${esc(o.bizName).replace(/'/g, '')}',${o.price})">${esc(d.offer_pick)}</button>`
          : `<span class="st-pill ${o.status === 'accepted' ? 'st-paid' : 'st-cancelled'}">${esc(o.status === 'accepted' ? d.offer_chosen : d.offer_declined)}</span>`}</div>`;
    }).join('');
    return `<div class="req-card"><div class="req-top"><h4>${esc(r.code)} · ${esc(cityName(r.city))}</h4><span class="st-pill ${st[0]}">${esc(st[1])}</span></div>
      <p class="muted" style="margin-top:6px">${esc(r.dateFrom)} → ${esc(r.dateTo)} · ${esc(r.people)} ${esc(d.plan_people)}${r.budget ? ' · ' + esc(r.budget) + ' AZN' : ''} · ${esc(new Date(r.createdAt).toLocaleDateString(loc))}</p>
      ${r.note ? `<p style="margin-top:6px;font-size:14px">${esc(r.note)}</p>` : ''}
      <h5 style="margin-top:14px;color:var(--brand-deep)">${esc(d.offers_t)} (${r.offers.length}/${r.sentTo.length})</h5>
      <div class="offer-grid">${cells}</div>
      ${r.status === 'open' ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">${!API.live && r.offers.length < r.sentTo.length ? `<button class="btn btn-ghost btn-sm" onclick="demoOffers('${r.id}')"><i class="fa-solid fa-flask"></i> ${esc(d.rq_demo_btn)}</button>` : ''}
        <button class="btn btn-ghost btn-sm" onclick="cancelReq('${r.id}')">${esc(d.rq_cancel)}</button></div>` : ''}
      ${r.status === 'accepted' ? `<a class="btn btn-primary btn-sm" style="margin-top:14px" href="#/account/bookings">${esc(d.acc_bookings)} →</a>` : ''}</div>`;
  }).join('');
}
async function demoOffers(id) { await API._demoOffers(id); renderAccount(); }
async function cancelReq(id) { if (!confirm(T().mb_cancel_q)) return; await API.cancelTripRequest(id).catch(() => {}); renderAccount(); }
async function pickOffer(reqId, offerId, company, price) {
  const d = T();
  if (!confirm(fmt(d.offer_pick_q, { c: company, p: price }))) return;
  try { await API.acceptOffer(reqId, offerId); alert(d.offer_done); location.hash = '#/account/bookings'; } catch (e) { alert(d.bk_err_send); }
}

// ---------------- TƏHLÜKƏSİZLİK ----------------
