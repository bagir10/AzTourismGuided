// =====================================================================
// REZERVASİYA VƏ ÖDƏNİŞ (server: js/api.js; API_BASE boşdursa test rejimi)
// =====================================================================
const BOOK_TYPE = { restaurants: 'restaurant', hotels: 'hotel', guesthouses: 'hotel', beauty: 'beauty', tours: 'tour', experiences: 'experience', companions: 'companion' };
const bookType = catKey => BOOK_TYPE[String(catKey).split('_')[0]] || null;
let bk = null, payBannerHTML = '';
const todayStr = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

// WhatsApp yalnız mobil nömrələr üçün (Azərbaycan mobil prefiksləri)
function waLink(phone) {
  const dg = String(phone || '').replace(/\D/g, '').replace(/^0/, '');
  const m = dg.match(/^994(\d{2})\d{7}$/);
  return m && ['10', '50', '51', '55', '60', '70', '77', '99'].includes(m[1]) ? 'https://wa.me/' + dg : null;
}
function contactChips(it, place) {
  const d = T(), p = (it.phones || [])[0];
  if (!p) return it.instagram ? `<a href="https://instagram.com/${esc(it.instagram)}" target="_blank" rel="noopener" onclick="event.stopPropagation()"><i class="fa-brands fa-instagram"></i> Instagram</a>` : '';
  const wa = waLink(p);
  const msg = encodeURIComponent(fmt(d.wa_msg, { p: L(it.name) }));
  return `<a href="tel:${esc(p.replace(/\s/g, ''))}" onclick="event.stopPropagation()"><i class="fa-solid fa-phone"></i> ${esc(d.bk_call)}</a>` +
    (wa ? `<a class="wa" href="${wa}?text=${msg}" target="_blank" rel="noopener" onclick="event.stopPropagation()"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>` : '');
}

// Marşrut panelinin siyahısı: hər məkanda əlaqə düymələri, altda "Rezerv et"
renderRouteList = function () {
  const box = document.getElementById('routeList');
  if (!box) return;
  const d = T();
  const rows = routeItems.map(findRouteItem).filter(Boolean);
  box.innerHTML = rows.length ? rows.map(({ catKey, it }) => {
    const nm = L(it.name);
    const tag = bookType(catKey) ? '' : `<span>${esc(d.bk_free)}</span>`;
    return `<div class="route-row">
      <img src="${itemImg(it)}" alt="" onerror="imgFallback(this,'${catKey}','${it.id}')">
      <div class="route-info" onclick="closeRoute(); location.hash='${catKey === 'tours' ? '#/tour/' + it.id : '#/place/' + catKey + '/' + it.id}'"><b>${esc(nm)}</b><small>${esc(routeTypeLabel(catKey))}</small>
        <div class="route-acts">${contactChips(it)}${tag}</div></div>
      <button class="route-x" onclick="toggleRoute('${catKey}','${it.id}')">✕</button></div>`;
  }).join('') : `<div class="route-empty"><p>${d.route_empty}</p><button class="btn btn-primary" onclick="closeRoute(); location.hash='#/explore'">${d.nav_explore}</button></div>`;
  // Marşrutdan sonrakı addım: rezervsiz məkanlar üçün də nə etmək olar
  if (rows.length) {
    const free = rows.filter(r => !bookType(r.catKey));
    const city = (rows.map(r => String(r.catKey).split('_')[1]).find(c => c === 'susa' || c === 'xankendi')) || 'susa';
    const story = rows.find(r => typeof STORIES !== 'undefined' && STORIES[r.it.id]);
    const hasStay = rows.some(r => /^(hotels|guesthouses)_/.test(r.catKey)), hasFood = rows.some(r => /^restaurants_/.test(r.catKey));
    const a = (icon, t, s, on) => `<button class="rn-item" onclick="${on}"><i class="fa-solid ${icon}"></i><span><b>${esc(t)}</b><small>${esc(s)}</small></span></button>`;
    box.innerHTML += `<div class="route-next"><h4>${esc(d.rn_title)}</h4><p>${esc(free.length === rows.length ? d.rn_free : d.rn_mixed)}</p>
      ${a('fa-paper-plane', d.rn_offer_t, d.rn_offer_d, "routeToRequest()")}
      ${a('fa-hat-cowboy-side', d.rn_comp_t, d.rn_comp_d2, "closeRoute(); location.hash='#/companions'")}
      ${story ? a('fa-headphones', d.rn_audio_t, d.rn_audio_d, `closeRoute(); openAudio('${story.catKey}','${story.it.id}')`) : ''}
      ${a('fa-map-location-dot', d.rn_map_t, d.rn_map_d, "closeRoute(); location.hash='#/map'")}
      ${!hasFood ? a('fa-utensils', d.rn_food_t, d.rn_food_d, `closeRoute(); location.hash='#/explore?cat=restaurants&city=${city}'`) : ''}
      ${!hasStay ? a('fa-bed', d.rn_stay_t, d.rn_stay_d, `closeRoute(); location.hash='#/explore?cat=hotels&city=${city}'`) : ''}
    </div>`;
  }
  const n = rows.filter(r => bookType(r.catKey)).length;
  const acts = document.querySelector('.route-actions');
  let btn = document.getElementById('routeBookBtn');
  if (!btn && acts) {
    btn = document.createElement('button');
    btn.id = 'routeBookBtn'; btn.className = 'btn-action-lg btn-green bk-main';
    btn.onclick = () => { closeRoute(); startBooking(); };
    acts.insertBefore(btn, acts.firstChild);
  }
  if (btn) { btn.style.display = n ? '' : 'none'; btn.innerHTML = `<i class="fa-solid fa-calendar-check"></i> ${esc(d.bk_book)} (${n})`; }
};

function startBooking(keys, presets) {
  keys = (keys || routeItems).filter(k => { const r = findRouteItem(k); return r && bookType(r.catKey); });
  if (!keys.length) return;
  if (!isLoggedIn) { afterLogin = () => startBooking(keys, presets); openAuthModal('login'); return; }
  const ret = location.hash;
  const t = todayStr();
  bk = {
    step: 1, sending: false, err: '', pay: 'venue', agree: false,
    items: keys.map(k => { const [catKey, id] = k.split('|'); const type = bookType(catKey);
      const it = findItem(catKey, id), deal = it && it.tour ? dealOf(it.tour) : null;
      const base = { catKey, id, type, on: true, date: deal ? deal.date : (type === 'tour' || type === 'experience' || type === 'companion') ? addDays(t, 1) : t,
        time: type === 'hotel' || type === 'tour' || type === 'companion' ? '' : type === 'experience' ? '11:00' : '19:00', dateTo: type === 'hotel' ? addDays(t, 1) : '', days: 1,
        guests: type === 'companion' ? 1 : 2, roomType: 'standard', service: '', note: '' };
      // Ana səhifədəki axtarışda seçilmiş tarix və adam sayı
      const sp = typeof searchPrefs === 'function' ? searchPrefs() : {};
      if (sp.from && sp.from >= t && !deal) { base.date = sp.from; if (type === 'hotel') base.dateTo = sp.to && sp.to > sp.from ? sp.to : addDays(sp.from, 1); }
      if (Number(sp.guests) > 0 && type !== 'companion') base.guests = Number(sp.guests);
      return Object.assign(base, (presets && presets[routeKey(catKey, id)]) || {}); }),
    contact: { name: currentUser.name || '', phone: currentUser.phone || '', email: currentUser.email || '' },
    made: []
  };
  bk.ret = ret;
  if (location.hash === '#/book') renderBooking(); else location.hash = '#/book';
}
function bookBack() {
  if (bk && bk.step > 1 && bk.step < 4) { bk.step--; bk.err = ''; renderBooking(); window.scrollTo(0, 0); }
  else location.hash = (bk && bk.ret) || '#/';
}
function bkSet(i, f, v) { if (i < 0) bk.contact[f] = v; else bk.items[i][f] = v; }

function renderBooking() {
  const d = T();
  document.getElementById('bkSteps').innerHTML = [d.bk_s1, d.bk_s2, d.bk_s3, d.bk_s4].map((s, i) =>
    `<div class="bk-step ${i + 1 === bk.step ? 'on' : i + 1 < bk.step ? 'done' : ''}"><b>${i + 1 < bk.step ? '✓' : i + 1}</b>${esc(s)}</div>`).join('');
  const test = API.live ? '' : `<div class="bk-test"><i class="fa-solid fa-flask"></i> ${esc(d.bk_testmode)}</div>`;
  const box = document.getElementById('bkBody');
  const nav = (next) => `<div class="bk-err">${esc(bk.err)}</div><div class="bk-nav"><button class="btn-action-lg btn-outline" onclick="bookBack()">${esc(d.btn_back)}</button>${next}</div>`;

  if (bk.step === 1) {
    const skip = routeItems.map(findRouteItem).filter(r => r && !bookType(r.catKey)).map(r => L(r.it.name));
    box.innerHTML = test + bk.items.map((x, i) => {
      const it = findItem(x.catKey, x.id); if (!it) return '';
      const f = (lbl, html, wide) => `<div class="form-group${wide ? ' wide' : ''}"><label class="lbl">${esc(lbl)}</label>${html}</div>`;
      const inp = (fld, type, extra) => `<input type="${type}" value="${esc(x[fld])}" ${extra || ''} oninput="bkSet(${i},'${fld}',this.value)">`;
      let fields = '';
      if (x.type === 'hotel') {
        fields = f(d.bk_checkin, inp('date', 'date', `min="${todayStr()}"`)) + f(d.bk_checkout, inp('dateTo', 'date', `min="${todayStr()}"`)) +
          f(d.bk_guests, inp('guests', 'number', 'min="1" max="50"')) +
          f(d.bk_room, `<select onchange="bkSet(${i},'roomType',this.value)">${['standard', 'double', 'family', 'suite'].map(r => `<option value="${r}" ${x.roomType === r ? 'selected' : ''}>${esc(d['room_' + r])}</option>`).join('')}</select>`);
      } else if (x.type === 'tour') {
        const deal = dealOf(it.tour);
        fields = f(d.bk_date, inp('date', 'date', `min="${todayStr()}"`)) + f(d.bk_guests, inp('guests', 'number', 'min="1" max="50"')) +
          `<div class="form-group"><label class="lbl">${esc(d.mb_amount)}</label><input disabled value="${esc(it.tour.price)} AZN ${esc(d.per_person)}"></div>` +
          (deal ? `<div class="form-group"><label class="lbl">${esc(d.tours_tab_deals)}</label><input disabled value="-${deal.percent}% · ${esc(deal.date)} → ${deal.price} AZN"></div>` : '<div></div>');
      } else if (x.type === 'experience') {
        fields = f(d.bk_date, inp('date', 'date', `min="${todayStr()}"`)) + f(d.bk_time, inp('time', 'time')) + f(d.bk_guests, inp('guests', 'number', `min="1" max="${it.exp.seats || 50}"`)) +
          `<div class="form-group"><label class="lbl">${esc(d.mb_amount)}</label><input disabled value="${esc(it.exp.price)} AZN ${esc(d.per_person)}"></div>`;
      } else if (x.type === 'companion') {
        fields = f(d.bk_date, inp('date', 'date', `min="${todayStr()}"`)) + f(d.comp_days, inp('days', 'number', 'min="1" max="14"')) + f(d.bk_guests, inp('guests', 'number', 'min="1" max="10"')) +
          `<div class="form-group"><label class="lbl">${esc(d.mb_amount)}</label><input disabled value="${esc(d.cap_tip_short)}"></div>`;
      } else {
        fields = f(d.bk_date, inp('date', 'date', `min="${todayStr()}"`)) + f(d.bk_time, inp('time', 'time')) +
          f(x.type === 'beauty' ? d.bk_people1 : d.bk_guests, inp('guests', 'number', 'min="1" max="50"')) +
          (x.type === 'beauty' ? f(d.bk_service, inp('service', 'text', `placeholder="${esc(d.bk_service_ph)}"`)) : '<div></div>');
      }
      fields += f(d.bk_note, `<input type="text" value="${esc(x.note)}" placeholder="${esc(d.bk_note_ph)}" oninput="bkSet(${i},'note',this.value)">`, true);
      return `<div class="bk-card ${x.on ? '' : 'off'}"><div class="bk-card-head"><img src="${itemImg(it)}" alt="" onerror="imgFallback(this,'${x.catKey}','${x.id}')">
        <div><h4>${esc(L(it.name))}</h4><small>${esc(routeTypeLabel(x.catKey))}</small></div>
        ${bk.items.length > 1 ? `<label><input type="checkbox" ${x.on ? 'checked' : ''} onchange="bk.items[${i}].on=this.checked; renderBooking()"> ${esc(d.bk_include)}</label>` : ''}</div>
        <div class="bk-fields">${fields}</div></div>`;
    }).join('') + (skip.length ? `<p class="bk-skip"><i class="fa-solid fa-circle-info"></i> ${esc(d.bk_skip)} ${esc(skip.join(', '))}</p>` : '') +
      nav(`<button class="btn-action-lg btn-green" onclick="bookNext()">${esc(d.bk_next)}</button>`);
  } else if (bk.step === 2) {
    const c = bk.contact;
    const f = (lbl, fld, type, ac) => `<div class="form-group"><label class="lbl">${esc(lbl)}</label><input type="${type}" autocomplete="${ac}" value="${esc(c[fld])}" oninput="bkSet(-1,'${fld}',this.value)"></div>`;
    box.innerHTML = test + `<div class="bk-card"><h4 style="margin-bottom:12px;color:var(--text-main);">${esc(d.bk_contact_t)}</h4><div class="bk-fields" style="grid-template-columns:repeat(3,1fr);">` +
      f(d.auth_name, 'name', 'text', 'name') + f(d.bk_phone, 'phone', 'tel', 'tel') + f(d.auth_email, 'email', 'email', 'email') +
      `</div><p style="font-size:13px;color:var(--text-sub);">${esc(d.bk_contact_d)}</p></div>` +
      nav(`<button class="btn-action-lg btn-green" onclick="bookNext()">${esc(d.bk_next)}</button>`);
  } else if (bk.step === 3) {
    const on = bk.items.filter(x => x.on);
    const opt = (v, t, s) => `<label class="${bk.pay === v ? 'on' : ''}"><input type="radio" name="bkpay" ${bk.pay === v ? 'checked' : ''} onchange="bk.pay='${v}'; renderBooking()"><div><b>${esc(t)}</b><small>${esc(s)}</small></div></label>`;
    box.innerHTML = test + `<div class="bk-pay">${opt('venue', d.pay_venue_t, d.pay_venue_d)}${opt('online', d.pay_online_t, d.pay_online_d)}</div>
      <div class="bk-info"><b>${esc(d.bk_how_t)}</b><ol>${(bk.pay === 'online' ? [d.bk_how1, d.bk_how2, d.bk_how3o, d.bk_how4o] : [d.bk_how1, d.bk_how2, d.bk_how3v]).map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
      <div class="bk-card"><h4 style="margin-bottom:8px;color:var(--text-main);">${esc(d.bk_summary)}</h4><ul class="bk-sum">${on.map(x => { const it = findItem(x.catKey, x.id), est = bkEstimate(x); return `<li><span>${esc(L(it.name))}${est ? ` · <b>${esc(est)} AZN</b>` : ''}</span><small>${esc(bkWhen(x))}</small></li>`; }).join('')}
        <li><span>${esc(d.bk_contact_t)}</span><small>${esc(bk.contact.name)} · ${esc(bk.contact.phone)}</small></li></ul></div>
      <label class="bk-agree"><input type="checkbox" ${bk.agree ? 'checked' : ''} onchange="bk.agree=this.checked"> <span>${esc(d.bk_agree)}</span></label>` +
      nav(`<button class="btn-action-lg btn-green" id="bkSend" onclick="bookSubmit()" ${bk.sending ? 'disabled' : ''}>${esc(bk.sending ? d.bk_sending : d.bk_send)}</button>`);
  } else {
    box.innerHTML = `<div class="bk-card bk-done"><div class="ok"><i class="fa-solid fa-check"></i></div><h3>${esc(d.bk_done_t)}</h3>
      <p>${esc(bk.pay === 'online' ? d.bk_done_online : d.bk_done_venue)}</p>
      <div class="bk-codes">${bk.made.map(b => `<span>${esc(b.code)} · ${esc(b.place.name)}</span>`).join('')}</div>
      <div class="bk-nav" style="justify-content:center;"><button class="btn btn-primary" onclick="location.hash='#/account/bookings'">${esc(d.mb_title)}</button>
      <a class="btn btn-ghost" href="#/">${esc(d.nav_home)}</a></div></div>`;
  }
}

// Təxmini məbləğ (son məbləği məkan / şirkət təsdiqləyir)
function bkEstimate(x) {
  const it = findItem(x.catKey, x.id); if (!it) return null;
  const g = Number(x.guests) || 1;
  if (it.tour) { const deal = dealOf(it.tour); return (deal && deal.date === x.date ? deal.price : it.tour.price) * g; }
  if (it.exp) return it.exp.price * g;
  if (it.student) return null; // bəxşiş: turist özü qərar verir
  return null;
}
function bkWhen(x) {
  const d = T();
  if (x.type === 'hotel') return `${x.date} → ${x.dateTo || ''} · ${x.guests} ${d.plan_people}${x.roomType ? ' · ' + d['room_' + x.roomType] : ''}`;
  if (x.type === 'tour') return `${x.date}${x.dateTo ? ' → ' + x.dateTo : ''} · ${x.guests} ${d.plan_people}`;
  if (x.type === 'companion') return `${x.date} · ${x.days || 1} ${d.plan_days} · ${x.guests} ${d.plan_people}`;
  return `${x.date} ${x.time} · ${x.guests} ${d.plan_people}${x.service ? ' · ' + x.service : ''}`;
}

function bookNext() {
  const d = T();
  bk.err = '';
  if (bk.step === 1) {
    const on = bk.items.filter(x => x.on);
    if (!on.length) bk.err = d.bk_err_none;
    else for (const x of on) {
      const nm = L(findItem(x.catKey, x.id).name);
      if (!x.date || x.date < todayStr()) { bk.err = nm + ': ' + d.bk_err_date; break; }
      if (x.type === 'hotel' && (!x.dateTo || x.dateTo <= x.date)) { bk.err = nm + ': ' + d.bk_err_out; break; }
      if (['restaurant', 'beauty', 'experience'].includes(x.type) && !x.time) { bk.err = nm + ': ' + d.bk_err_time; break; }
      if (!(Number(x.guests) >= 1)) { bk.err = nm + ': ' + d.bk_err_guests; break; }
    }
  } else if (bk.step === 2) {
    const c = bk.contact;
    if (!c.name.trim() || !c.phone.trim() || !c.email.trim()) bk.err = d.auth_err_fields;
    else if (!/^\+?[\d\s()-]{9,}$/.test(c.phone.trim())) bk.err = d.bk_err_phone;
    else if (!/^\S+@\S+\.\S+$/.test(c.email.trim())) bk.err = d.auth_err_email;
  }
  if (!bk.err) bk.step++;
  renderBooking();
  if (!bk.err) window.scrollTo(0, 0);
  else { const e = document.querySelector('.bk-err'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
}

async function bookSubmit() {
  const d = T();
  if (!bk.agree) { bk.err = d.bk_err_agree; return renderBooking(); }
  bk.sending = true; bk.err = ''; renderBooking();
  try {
    const items = bk.items.filter(x => x.on).map(x => ({
      place: (() => { const it = findItem(x.catKey, x.id); const own = it.tour && it.tour.owner !== 'azturizm' ? it.tour.owner : undefined; return { catKey: x.catKey, id: x.id, name: it.name.AZ, type: x.type, bizId: it.bizId || own, estAmount: bkEstimate(x) || undefined }; })(), days: Number(x.days) || undefined,
      date: x.date, time: x.time, dateTo: x.dateTo, guests: Number(x.guests), roomType: x.type === 'hotel' ? x.roomType : '', service: x.service.trim(), note: x.note.trim()
    }));
    const c = { name: bk.contact.name.trim(), phone: bk.contact.phone.trim(), email: bk.contact.email.trim().toLowerCase() };
    bk.made = await API.createBookings({ items, contact: c, paymentMethod: bk.pay, lang: currentLang });
    bk.step = 4;
  } catch (e) {
    bk.err = d.bk_err_send + (e.message ? ' (' + e.message + ')' : '');
  }
  bk.sending = false;
  renderBooking(); window.scrollTo(0, 0);
}

// ---- Rezervlərim (kabinetdə) ----
async function renderBookingsInto(box) {
  const d = T();
  box.innerHTML = payBannerHTML + `<p class="mb-empty">…</p>`;
  let list = [];
  try { list = await API.myBookings(); } catch (e) { box.innerHTML = `<p class="mb-empty">${esc(d.bk_err_send)}</p>`; return; }
  const test = API.live ? '' : `<div class="bk-test"><i class="fa-solid fa-flask"></i> ${esc(d.mb_testmode)}</div>`;
  const banner = payBannerHTML; payBannerHTML = '';
  if (!list.length) { box.innerHTML = banner + test + `<div class="mb-empty"><p>${esc(d.mb_empty)}</p><br><a class="btn btn-primary" href="#/explore">${esc(d.nav_explore)}</a></div>`; return; }
  const loc = { AZ: 'az-AZ', ENG: 'en-GB', RU: 'ru-RU' }[currentLang];
  box.innerHTML = banner + test + list.map(b => {
    const it = findItem(b.place.catKey, b.place.id) || { id: b.place.id, name: { AZ: b.place.name }, phones: [] };
    const link = b.place.catKey === 'tours' ? `#/tour/${b.place.id}` : b.place.catKey === 'experiences' ? `#/experience/${b.place.id}` : b.place.catKey === 'companions' ? '#/companions' : b.place.catKey === 'offer' ? '#/account/requests' : `#/place/${b.place.catKey}/${b.place.id}`;
    const x = { type: b.place.type, date: b.date, dateTo: b.dateTo, time: b.time, guests: b.guests, roomType: b.roomType || '', service: b.service };
    const pay = b.payment || {};
    const amount = pay.amount ? `<br>${esc(d.mb_amount)}: <b>${esc(pay.amount)} ${esc(pay.currency || 'AZN')}</b>` : '';
    const canPay = b.status === 'confirmed' && pay.method === 'online' && pay.status !== 'paid' && pay.amount;
    const canCancel = ['pending', 'confirmed'].includes(b.status) && pay.status !== 'paid';
    return `<div class="mb-item"><img src="${esc(itemImg(it))}" alt="" onclick="location.hash='${link}'" onerror="imgFallback(this,'${b.place.catKey}','${b.place.id}')">
      <div class="mb-main"><div class="mb-top"><h4 onclick="location.hash='${link}'">${esc(b.place.catKey === 'offer' ? b.place.name : L(it.name))}</h4><span class="st-pill st-${esc(b.status)}">${esc(d['st_' + b.status] || b.status)}</span></div>
      <div class="mb-meta">${esc(d.mb_code)}: <b>${esc(b.code)}</b> · ${esc(new Date(b.createdAt).toLocaleDateString(loc))}<br>${esc(bkWhen(x))}<br>
        ${esc(d.mb_paymethod)}: <b>${esc(pay.method === 'online' ? d.pay_online_t : pay.method === 'tip' ? d.cap_tip_short : d.pay_venue_t)}</b>${pay.status === 'paid' ? ' · ' + esc(d.st_paid) : ''}${amount}</div>
      ${b.venueMessage ? `<div class="mb-msg"><i class="fa-solid fa-store"></i> ${esc(b.venueMessage)}</div>` : ''}
      <div class="mb-acts">${canPay ? `<button class="btn btn-primary btn-sm" onclick="payBooking('${b.id}')"><i class="fa-solid fa-credit-card"></i> ${esc(d.mb_pay)} ${esc(pay.amount)} ${esc(pay.currency || 'AZN')}</button>` : ''}
        ${canCancel ? `<button class="btn btn-ghost btn-sm" onclick="cancelMyBooking('${b.id}')">${esc(d.mb_cancel)}</button>` : ''}
        <span class="route-acts" style="margin:0;align-items:center;">${contactChips(it)}</span></div></div></div>`;
  }).join('');
}
function openMyBookings(banner) { payBannerHTML = banner || ''; if (location.hash === '#/account/bookings') router(); else location.hash = '#/account/bookings'; }

async function cancelMyBooking(id) {
  if (!confirm(T().mb_cancel_q)) return;
  try { await API.cancelBooking(id); } catch (e) { alert(T().bk_err_send); }
  openMyBookings();
}

async function payBooking(id) {
  const d = T();
  try {
    const r = await API.startPayment(id);
    if (r && r.paymentUrl) { location.href = r.paymentUrl; return; } // real bank səhifəsi
    if (r && r.test) {
      const b = await API.getBooking(id);
      if (!confirm(fmt(d.pay_test_q, { a: b.payment.amount, c: b.payment.currency || 'AZN' }))) return;
      await API._testPay(id);
      openMyBookings(`<div class="pay-banner ok"><i class="fa-solid fa-circle-check"></i> ${esc(d.pay_ok)}</div>`);
    }
  } catch (e) {
    openMyBookings(`<div class="pay-banner bad"><i class="fa-solid fa-circle-xmark"></i> ${esc(d.pay_fail)}</div>`);
  }
}

// Bank ödəniş səhifəsindən qayıdış: index.html?payment=success|fail&booking=ID
function handlePaymentReturn() {
  const q = new URLSearchParams(location.search);
  const st = q.get('payment');
  if (!st) return;
  const d = T(), ok = st === 'success';
  // Abunə paketinin ödənişindən qayıdış: ?payment=success&plan=pro
  if (q.get('plan')) { history.replaceState(null, '', location.pathname + '#/plans'); router(); alert(ok ? d.pl_done : d.pay_fail); return; }
  history.replaceState(null, '', location.pathname + '#/account/bookings');
  openMyBookings(`<div class="pay-banner ${ok ? 'ok' : 'bad'}"><i class="fa-solid ${ok ? 'fa-circle-check' : 'fa-circle-xmark'}"></i> ${esc(ok ? d.pay_ok : d.pay_fail)}</div>`);
}

// Marşrutu tur şirkətlərinə sorğu kimi göndərmək: Fərdi səyahət formu marşrutla doldurulur
function routeToRequest() {
  const rows = routeItems.map(findRouteItem).filter(Boolean);
  const names = rows.map(r => L(r.it.name)).join(', ');
  const cities = new Set(rows.map(r => String(r.catKey).split('_')[1]));
  closeRoute(); customTab = 'req'; location.hash = '#/custom';
  setTimeout(() => {
    const note = document.getElementById('rqNote'); if (note && !note.value) note.value = T().rn_note + ' ' + names;
    const city = document.getElementById('rqCity'); if (city) city.value = cities.has('susa') && cities.has('xankendi') ? 'both' : cities.has('xankendi') ? 'xankendi' : 'susa';
    if (note) note.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 350);
}
