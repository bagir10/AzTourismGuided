// =====================================================================
// Tələbə yol yoldaşları, birgə səyahət, abunə paketləri, mini-təcrübələr, endirimli turlar
// =====================================================================
let allCompanions = [], allExps = [], mySub = { plan: 'free' };

// ---------------- ENDİRİMLİ TURLAR ----------------
// Tur başlamasına ən çoxu LASTMINUTE_MAX_DAYS gün qalmış endirimə qoyula bilər; vaxtı keçəndə özü yox olur
function dealOf(t) {
  const lm = t && t.lastMinute; if (!lm || !lm.date || !lm.percent) return null;
  const today = todayStr(), max = addDays(today, LASTMINUTE_MAX_DAYS);
  if (lm.date < today || lm.date > max || (lm.seats !== undefined && Number(lm.seats) <= 0)) return null;
  const daysLeft = Math.round((new Date(lm.date + 'T12:00:00') - new Date(today + 'T12:00:00')) / 864e5);
  return { date: lm.date, percent: Number(lm.percent), seats: lm.seats, price: Math.round(t.price * (100 - Number(lm.percent)) / 100), daysLeft };
}
function dealBadge(deal) {
  const d = T();
  return `<span class="deal-badge">-${deal.percent}%</span>`;
}

// ---------------- TƏLƏBƏ YOL YOLDAŞLARI ----------------
function companionAsItem(b) {
  return { id: b.id, bizId: b.id, img: b.cover || '', gallery: b.cover ? [b.cover] : [], name: { AZ: b.name, ENG: b.name, RU: b.name }, short: b.desc || {}, desc: b.desc || {}, phones: b.phone ? [b.phone] : [], student: b };
}
function renderCompanions() {
  const d = T();
  const grid = allCompanions.length ? allCompanions.map(b => {
    const langs = (b.languages || []).map(l => l === 'ENG' ? 'EN' : l).join(' · ');
    return `<div class="item-card comp-card" onclick="startBooking(['companions|${b.id}'])">
      <div class="comp-photo">${b.cover ? `<img src="${esc(b.cover)}" alt="">` : `<span>${esc(b.name.charAt(0))}</span>`}</div>
      <div class="info"><div class="ic-loc"><i class="fa-solid fa-location-dot"></i> ${esc(cityName(b.city))}</div><h4>${esc(b.name)}</h4>
        <p>${esc(b.university || '')}${b.faculty ? ' · ' + esc(b.faculty) : ''}${b.course ? ' · ' + esc(fmt(d.comp_course, { n: b.course })) : ''}</p>
        <p style="margin-top:4px">${esc(L(b.desc))}</p>
        <div class="ic-foot"><span class="chip" style="height:30px;font-size:12px"><i class="fa-solid fa-language"></i> ${esc(langs)}</span><span class="ic-price" style="font-size:14px"><i class="fa-solid fa-hat-cowboy-side"></i> ${esc(d.cap_tip_short)}</span></div>
        <button class="btn btn-primary btn-sm btn-block" style="margin-top:12px">${esc(d.comp_book)}</button></div></div>`;
  }).join('') : `<div class="empty-box" style="grid-column:1/-1">${esc(d.comp_none)}</div>`;
  document.getElementById('compBody').innerHTML = `
    <div class="alert-band warn"><i class="fa-solid fa-circle-info"></i><div><b>${esc(d.comp_warn_t)}</b>${esc(d.comp_warn_d)}</div></div>
    <div class="split-2" style="margin-bottom:28px">
      <div class="panel-card"><h3 style="color:var(--brand-deep)"><i class="fa-solid fa-person-walking-luggage" style="color:var(--brand)"></i> ${esc(d.comp_for_t)}</h3><p class="muted" style="margin-top:6px">${esc(d.comp_for_d)}</p></div>
      <div class="panel-card"><h3 style="color:var(--brand-deep)"><i class="fa-solid fa-graduation-cap" style="color:var(--brand)"></i> ${esc(d.comp_stu_t)}</h3><p class="muted" style="margin-top:6px">${esc(d.comp_stu_d)}</p>
        <a class="btn btn-ghost btn-sm" style="margin-top:12px" href="biznes.html#register-student">${esc(d.comp_join)}</a></div>
    </div>
    <h2 class="section-title">${esc(d.cap_how_t)}</h2>
    <div class="rw-how" style="margin-bottom:34px">${[['fa-shirt', d.cap_s1_t, d.cap_s1_d], ['fa-person-walking', d.cap_s2_t, d.cap_s2_d], ['fa-hat-cowboy-side', d.cap_s3_t, d.cap_s3_d], ['fa-hand-holding-heart', d.cap_s4_t, d.cap_s4_d]]
      .map(([i, t, s], n) => `<div class="rw-step"><span>${n + 1}</span><i class="fa-solid ${i}"></i><b>${esc(t)}</b><p>${esc(s)}</p></div>`).join('')}</div>
    <div class="sec-head"><h2>${esc(d.comp_list)}</h2><span class="chip on" style="cursor:default"><i class="fa-solid fa-hat-cowboy-side"></i> ${esc(d.cap_tip_short)}</span></div>
    <div class="card-grid three">${grid}</div>`;
}

// ---------------- BİRGƏ SƏYAHƏT ----------------
let groupCity = 'all';
async function renderTogether() {
  const d = T(), loc = { AZ: 'az-AZ', ENG: 'en-GB', RU: 'ru-RU' }[currentLang];
  let list = [];
  try { list = await API.groupTrips(); } catch (e) {}
  const shown = list.filter(g => groupCity === 'all' || g.city === groupCity || g.city === 'both');
  const t = todayStr();
  document.getElementById('togetherBody').innerHTML = `
    <div class="alert-band warn"><i class="fa-solid fa-triangle-exclamation"></i><div><b>${esc(d.grp_warn_t)}</b>${esc(d.grp_warn_d)}</div></div>
    <div class="how-steps">${[d.grp_h1, d.grp_h2, d.grp_h3, d.grp_h4].map((s, i) => `<div><b>${i + 1}</b>${esc(s)}</div>`).join('')}</div>
    <div class="split-2" style="align-items:start">
      <div>
        <div class="sec-head"><h2>${esc(d.grp_open)}</h2><div class="chips">${[['all', d.city_all], ['susa', d.city_susa], ['xankendi', d.city_xankendi]].map(([k, x]) => `<button class="chip ${groupCity === k ? 'on' : ''}" onclick="groupCity='${k}'; renderTogether()">${esc(x)}</button>`).join('')}</div></div>
        ${shown.length ? shown.map(g => {
          const per = g.estCost ? Math.round(g.estCost / Math.max(2, g.members.length + (g.status === 'open' ? 1 : 0))) : null;
          const full = g.status === 'full';
          return `<div class="req-card"><div class="req-top"><h4><i class="fa-solid fa-people-group" style="color:var(--brand)"></i> ${esc(cityName(g.city))} · ${esc(g.dateFrom)}${g.dateTo !== g.dateFrom ? ' → ' + esc(g.dateTo) : ''}</h4>
            <span class="st-pill ${full ? 'st-cancelled' : 'st-confirmed'}">${esc(fmt(d.grp_count, { n: g.members.length, m: g.max }))}</span></div>
            <p class="muted" style="margin-top:6px">${esc(d.grp_by)}: ${esc(g.ownerName.split(' ')[0])}${g.estCost ? ' · ' + esc(fmt(d.grp_cost, { t: g.estCost, p: per })) : ''}</p>
            ${g.note ? `<p style="margin-top:6px;font-size:14px">${esc(g.note)}</p>` : ''}
            ${g.isMember ? `<div class="mb-msg"><b>${esc(d.grp_members)}:</b> ${g.members.map(m => esc(m.name) + (m.phone ? ` (<a href="tel:${esc(m.phone.replace(/\s/g, ''))}">${esc(m.phone)}</a>)` : '')).join(', ')}</div>` : ''}
            <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
              ${g.isMember ? `<button class="btn btn-ghost btn-sm" onclick="leaveGroup('${g.id}', ${g.isOwner})">${esc(g.isOwner ? d.grp_cancel : d.grp_leave)}</button>` : (full ? '' : `<button class="btn btn-primary btn-sm" onclick="askJoin('${g.id}')">${esc(d.grp_join)}</button>`)}
            </div></div>`;
        }).join('') : `<div class="empty-box">${esc(d.grp_none)}</div>`}
      </div>
      <div class="panel-card"><h3 style="color:var(--brand-deep);margin-bottom:14px">${esc(d.grp_new)}</h3>
        <div class="form-grid">
          <div class="form-group"><label>${esc(d.rq_city)}</label><select id="gCity"><option value="susa">${esc(d.city_susa)}</option><option value="xankendi">${esc(d.city_xankendi)}</option><option value="both">${esc(d.opt_both)}</option></select></div>
          <div class="form-group"><label>${esc(d.grp_max)}</label><select id="gMax"><option value="2">2</option><option value="3" selected>3</option></select></div>
          <div class="form-group"><label>${esc(d.rq_from)}</label><input type="date" id="gFrom" min="${t}" value="${addDays(t, 7)}"></div>
          <div class="form-group"><label>${esc(d.rq_to)}</label><input type="date" id="gTo" min="${t}" value="${addDays(t, 8)}"></div>
          <div class="form-group"><label>${esc(d.grp_est)}</label><input type="number" id="gCost" min="0" placeholder="300"></div>
          <div class="form-group"><label>${esc(d.bk_phone)}</label><input type="tel" id="gPhone" placeholder="+994" value="${esc(currentUser ? currentUser.phone || '' : '')}"></div>
        </div>
        <div class="form-group"><label>${esc(d.grp_note)}</label><textarea id="gNote" placeholder="${esc(d.grp_note_ph)}"></textarea></div>
        <p class="muted" style="font-size:12px;margin-bottom:10px">${esc(d.grp_phone_note)}</p>
        <p class="err-text" id="gErr"></p>
        <button class="btn btn-primary" onclick="createGroup()"><i class="fa-solid fa-plus"></i> ${esc(d.grp_create)}</button>
      </div>
    </div>`;
}
function createGroup() {
  const d = T(), v = id => document.getElementById(id).value.trim(), err = m => { document.getElementById('gErr').innerText = m; };
  if (!v('gFrom') || !v('gTo') || v('gTo') < v('gFrom') || v('gFrom') < todayStr()) return err(d.rq_err_dates);
  if (!/^\+?[\d\s()-]{9,}$/.test(v('gPhone'))) return err(d.bk_err_phone);
  requireLogin(async () => {
    try { await API.createGroupTrip({ city: v('gCity'), max: Math.min(GROUP_MAX, Number(v('gMax')) || 3), dateFrom: v('gFrom'), dateTo: v('gTo'), estCost: Number(v('gCost')) || null, note: v('gNote'), phone: v('gPhone') }); renderTogether(); }
    catch (e) { err(d.bk_err_send); }
  });
}
let joinId = null;
function askJoin(id) {
  requireLogin(() => {
    const d = T(); joinId = id;
    document.getElementById('joinBody').innerHTML = `<div style="font-size:36px;color:var(--gold)"><i class="fa-solid fa-triangle-exclamation"></i></div><h3>${esc(d.grp_warn_t)}</h3>
      <p class="muted" style="margin:8px 0 14px">${esc(d.grp_warn_d)}</p><ul class="check-list" style="font-size:14px;margin-bottom:14px">${[d.grp_tip1, d.grp_tip2, d.grp_tip3].map(s => `<li>${esc(s)}</li>`).join('')}</ul>
      <div class="form-group"><label>${esc(d.bk_phone)}</label><input type="tel" id="jPhone" placeholder="+994" value="${esc(currentUser.phone || '')}"></div>
      <label class="bk-agree"><input type="checkbox" id="jAgree"> <span>${esc(d.grp_agree)}</span></label><p class="err-text" id="jErr"></p>
      <div style="display:flex;gap:10px"><button class="btn btn-ghost" style="flex:1" onclick="closeModal('joinModal')">${esc(d.btn_no)}</button><button class="btn btn-primary" style="flex:1" onclick="confirmJoin()">${esc(d.grp_join)}</button></div>`;
    document.getElementById('joinModal').classList.add('active');
  });
}
async function confirmJoin() {
  const d = T(), err = m => { document.getElementById('jErr').innerText = m; };
  if (!document.getElementById('jAgree').checked) return err(d.bk_err_agree);
  const ph = document.getElementById('jPhone').value.trim();
  if (!/^\+?[\d\s()-]{9,}$/.test(ph)) return err(d.bk_err_phone);
  try { await API.joinGroupTrip(joinId, ph); closeModal('joinModal'); renderTogether(); } catch (e) { err(e.code === 'FULL' ? d.grp_full : d.bk_err_send); }
}
async function leaveGroup(id, owner) { if (!confirm(owner ? T().grp_cancel_q : T().grp_leave_q)) return; await API.leaveGroupTrip(id).catch(() => {}); renderTogether(); }

// ---------------- ABUNƏ PAKETLƏRİ ----------------
async function renderPlans() {
  const d = T();
  try { mySub = isLoggedIn ? await API.mySubscription() : { plan: 'free' }; } catch (e) {}
  let quota = null; try { if (isLoggedIn) quota = await API.requestQuota(); } catch (e) {}
  const loc = { AZ: 'az-AZ', ENG: 'en-GB', RU: 'ru-RU' }[currentLang];
  const card = (k, feats, hl) => {
    const p = PLANS[k], cur = mySub.plan === k;
    return `<div class="plan-card ${hl ? 'hl' : ''} ${cur ? 'cur' : ''}">${hl ? `<span class="plan-flag">${esc(d.pl_popular)}</span>` : ''}
      <h3>${esc(d['pl_' + k])}</h3><div class="plan-price">${p.price} AZN<small> / ${esc(d.pl_month)}</small></div>
      <ul class="check-list">${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      ${cur ? `<button class="btn btn-ghost btn-block" disabled><i class="fa-solid fa-check"></i> ${esc(d.pl_current)}</button>`
        : p.available ? `<button class="btn ${hl ? 'btn-primary' : 'btn-ghost'} btn-block" onclick="choosePlan('${k}')">${esc(k === 'free' ? d.pl_choose_free : d.pl_choose)}</button>`
        : `<button class="btn btn-ghost btn-block" disabled>${esc(d.pl_soon)}</button>`}</div>`;
  };
  document.getElementById('plansBody').innerHTML = `
    ${isLoggedIn ? `<div class="panel-card" style="margin-bottom:24px;display:flex;gap:16px;align-items:center;flex-wrap:wrap"><i class="fa-solid fa-crown" style="font-size:26px;color:var(--gold)"></i>
      <div style="flex:1"><b>${esc(fmt(d.pl_your, { p: d['pl_' + mySub.plan] }))}</b><br><small class="muted">${mySub.until ? esc(fmt(d.pl_until, { t: new Date(mySub.until).toLocaleDateString(loc) })) + ' · ' : ''}${quota ? esc(fmt(d.pl_quota, { u: quota.used, l: quota.limit === null ? '∞' : quota.limit })) : ''}</small></div></div>` : ''}
    <div class="plan-grid">
      ${card('free', [fmt(d.pl_req, { n: PLANS.free.requestsPerWeek }), d.pl_f2, d.pl_f3])}
      ${card('plus', [d.pl_tbd])}
      ${card('pro', [fmt(d.pl_req, { n: PLANS.pro.requestsPerWeek }), d.pl_p2, d.pl_p3, d.pl_p4], true)}
    </div>
    <p class="muted" style="font-size:13px;margin-top:16px">${esc(API.live ? d.pl_note : d.pl_test)}</p>`;
}
async function choosePlan(k) {
  const d = T();
  requireLogin(async () => {
    if (k === 'free') {
      const q = { AZ: 'Ödənişli paket dərhal dayandırılacaq, qalan günlər qaytarılmır. Davam edilsin?', ENG: 'Your paid plan will end immediately and the remaining days are not refunded. Continue?', RU: 'Платный тариф закончится сразу, оставшиеся дни не возвращаются. Продолжить?' }[currentLang];
      if (!confirm(q)) return;
      try { await (API.live ? API.subscribe('free') : API._testSubscribe('free')); } catch (e) { alert(d.bk_err_send); }
      return renderPlans();
    }
    try {
      const r = await API.subscribe(k);
      if (r && r.paymentUrl) { location.href = r.paymentUrl; return; }
      if (r && r.test && confirm(fmt(d.pl_test_q, { p: d['pl_' + k], a: PLANS[k].price }))) { mySub = await API._testSubscribe(k); alert(d.pl_done); }
      renderPlans();
    } catch (e) { alert(d.bk_err_send); }
  });
}

// ---------------- MİNİ-TƏCRÜBƏLƏR ----------------
function expAsItem(t) { const it = tourAsItem(t); it.exp = t; return it; }
function expCardHTML(t) {
  const d = T(), it = expAsItem(t), k = routeKey('experiences', t.id), fav = favs.includes(k);
  return `<div class="item-card" onclick="location.hash='#/experience/${t.id}'">
      <span class="ic-tag ${t.demo ? 'demo' : ''}">${t.demo ? esc(d.demo_tag) + ' · ' : ''}${esc(fmt(d.ex_hours, { n: String(t.durationH).replace('.', ',') }))}</span>
      <button class="fav-fab ${fav ? 'on' : ''}" style="right:12px" data-fav="${k}" onclick="event.stopPropagation(); toggleFav('${k}')"><i class="fa-${fav ? 'solid' : 'regular'} fa-heart"></i></button>
      <img src="${esc(it.img)}" alt="" loading="lazy" onerror="this.onerror=null;this.src=placeholderFor('${t.nature ? 'parks_susa' : 'restaurants_susa'}','x')">
      <div class="info"><div class="ic-loc"><i class="fa-solid fa-location-dot"></i> ${esc(cityName(t.city))} · <i class="fa-solid fa-language"></i> ${esc(t.language || '')}</div>
        <h4>${esc(L(t.title))}</h4><p>${esc(L(t.desc))}</p>
        <div class="ic-foot"><span class="ic-price">${esc(t.price)} AZN <small>${esc(d.per_person)}</small></span><span class="btn btn-primary btn-sm">${esc(d.bk_book)}</span></div></div></div>`;
}
function renderExperiences() {
  const d = T();
  document.getElementById('expGrid').innerHTML = allExps.length ? allExps.map(expCardHTML).join('') : `<div class="empty-box" style="grid-column:1/-1">${esc(d.tour_none)}</div>`;
  document.getElementById('expDemo').style.display = allExps.some(t => t.demo) ? '' : 'none';
  updateFavUI(); initReveal();
}
function renderExpDetail(id) {
  const d = T(), t = allExps.find(x => x.id === id), box = document.getElementById('expBody');
  if (!t) { box.innerHTML = `<div class="empty-box">${esc(d.tour_none)}</div>`; return; }
  const it = expAsItem(t), k = routeKey('experiences', t.id), host = allBiz.find(b => b.id === t.owner);
  const li = arr => (L(arr) || []).map(x => `<li>${esc(x)}</li>`).join('');
  currentDetail = { catKey: 'experiences', id: t.id };
  box.innerHTML = `<div style="margin-bottom:18px;"><button class="back-btn" onclick="history.length>1?history.back():location.hash='#/experiences'">${esc(d.btn_back)}</button></div>
    ${t.demo ? `<div class="demo-note"><i class="fa-solid fa-flask"></i> ${esc(d.ex_demo)}</div>` : ''}
    <div class="tour-head"><div>
      <img class="detail-hero-img" src="${esc(it.img)}" alt="" onerror="this.onerror=null;this.src=placeholderFor('${t.nature ? 'parks_susa' : 'restaurants_susa'}','x')">
      <h1 style="font-size:clamp(24px,3vw,34px);color:var(--brand-deep);margin:22px 0 8px;">${esc(L(t.title))}</h1>
      <div class="d-loc"><span><i class="fa-solid fa-location-dot"></i> ${esc(cityName(t.city))}</span><span>${esc(fmt(d.ex_hours, { n: String(t.durationH).replace('.', ',') }))}</span><span><i class="fa-solid fa-language"></i> ${esc(t.language || '')}</span></div>
      <p class="d-desc">${esc(L(t.desc))}</p>
      ${t.nature ? `<div class="alert-band" style="margin-top:18px"><i class="fa-solid fa-shield-halved"></i><div><b>${esc(d.ex_nature_t)}</b>${esc(d.ex_nature_d)}</div></div>` : ''}
      <div class="d-block split-2"><div><h3>${esc(d.tour_incl)}</h3><ul class="check-list">${li(t.includes)}</ul></div>
        <div><h3>${esc(d.ex_cancel)}</h3><p class="muted">${esc(L(t.cancel))}</p></div></div>
      <div id="detailReviews" class="reviews"></div>
    </div>
    <aside><div class="tour-price-box"><div class="big">${esc(t.price)} AZN <small>${esc(d.per_person)}</small></div>
      <div class="d-contact" style="margin:16px 0;">
        <span><i class="fa-solid fa-user"></i> <b>${esc(d.ex_host)}:</b> ${esc(host ? host.name : 'AzTourism')}</span>
        <span><i class="fa-regular fa-calendar"></i> <b>${esc(d.tour_schedule)}:</b> ${esc(L(t.schedule))}</span>
        <span><i class="fa-solid fa-location-dot"></i> <b>${esc(d.tour_meeting)}:</b> ${esc(L(t.meeting))}</span>
        <span><i class="fa-solid fa-users"></i> <b>${esc(d.ex_seats)}:</b> ${esc(t.seats || '-')}</span></div>
      <button class="btn btn-primary btn-block" onclick="startBooking(['${k}'])"><i class="fa-solid fa-calendar-check"></i> ${esc(d.bk_book)}</button>
      <p class="muted" style="font-size:12px;margin-top:10px">${esc(d.ex_flow)}</p>
      <button class="btn btn-ghost btn-block" style="margin-top:10px" data-fav="${k}" data-label="1" onclick="toggleFav('${k}')"></button></div></aside></div>`;
  revStars = 0; renderReviews(); updateFavUI();
}
// Rəyi yalnız təcrübədə iştirak edən (rezervi tamamlanmış) istifadəçi yaza bilər
async function canReviewExperience(id) {
  if (!isLoggedIn) return false;
  try { return (await API.myBookings()).some(b => b.place.catKey === 'experiences' && b.place.id === id && b.status === 'completed'); } catch (e) { return false; }
}
