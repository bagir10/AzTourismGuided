// =====================================================================
// YOL YOLDAŞI: elanlar, "Qoşulmaq istəyirəm" müraciətləri, elan forması
// Ünvanlar: #/buddy (bütün elanlar), #/buddy/mine (elanlarım), #/buddy/sent (müraciətlərim)
// =====================================================================
const BUDDY_CITIES = ['Bakı', 'Sumqayıt', 'Gəncə', 'Mingəçevir', 'Şəki', 'Lənkəran', 'Quba', 'Şirvan', 'Bərdə', 'Ağdam', 'Füzuli', 'Naxçıvan'];
const BUDDY_TRANSPORT = { car: 'fa-car', bus: 'fa-bus', share: 'fa-people-arrows', any: 'fa-shuffle' };
let buddyTab = 'all', buddyList = [], buddySeq = 0;
const buddyF = { city: 'all', from: '', to: '', transport: 'all', budget: 'all' };

const buddyBudget = p => (p.budget === 'amount' ? '≈ ' + p.budgetAmount + ' AZN' : T()['bd_b_' + p.budget]);
const buddyPeople = n => fmt(T().bd_people_n, { n: n > 1 ? '1–' + n : 1 });
const buddyDate = s => s.split('-').reverse().join('.');
const buddyError = e => T()['bd_err_' + String(e.code || '').toLowerCase()] || (e.code === 'VALIDATION' ? e.message : T().bk_err_send);

async function renderBuddy(tab) {
  buddyTab = ['mine', 'sent'].includes(tab) ? tab : 'all';
  const d = T(), seq = ++buddySeq, body = document.getElementById('buddyBody');
  document.getElementById('buddyTabs').innerHTML = [['all', d.bd_tab_all, 'fa-list'], ['mine', d.bd_tab_mine, 'fa-bullhorn'], ['sent', d.bd_tab_sent, 'fa-paper-plane']]
    .map(([k, t, i]) => `<a class="tab ${buddyTab === k ? 'on' : ''}" href="#/buddy${k === 'all' ? '' : '/' + k}"><i class="fa-solid ${i}"></i> ${esc(t)}</a>`).join('');
  if (buddyTab !== 'all' && !isLoggedIn) {
    body.innerHTML = `<div class="empty-box">${esc(d.bd_login)}<br><br><button class="btn btn-primary" onclick="requireLogin(router)">${esc(d.btn_login)}</button></div>`;
    return;
  }
  try {
    const data = buddyTab === 'all' ? await API.buddies() : await API.myBuddies();
    if (seq !== buddySeq) return; // bu arada başqa tab açılıb
    if (buddyTab === 'all') { buddyList = data; body.innerHTML = buddyFilters() + '<div class="card-grid three" id="buddyGrid"></div>'; renderBuddyGrid(); }
    else body.innerHTML = buddyTab === 'mine' ? buddyMine(data.posts) : buddySent(data.requests);
  } catch (e) {
    if (seq === buddySeq) body.innerHTML = `<div class="empty-box">${esc(d.bd_err_load)}<br><br><button class="btn btn-ghost" onclick="renderBuddy(buddyTab)">${esc(d.bd_retry)}</button></div>`;
  }
}

// ---------------- Bütün elanlar ----------------
function buddyFilters() {
  const d = T();
  const sel = (k, label, opts) => `<div class="form-group"><label for="bf_${k}">${esc(label)}</label><select id="bf_${k}" onchange="buddyF.${k}=this.value; renderBuddyGrid()">${opts.map(([v, t]) => `<option value="${v}" ${buddyF[k] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  const date = (k, label) => `<div class="form-group"><label for="bf_${k}">${esc(label)}</label><input type="date" id="bf_${k}" min="${todayStr()}" value="${esc(buddyF[k])}" onchange="buddyF.${k}=this.value; renderBuddyGrid()"></div>`;
  return `<div class="panel-card buddy-filters">
    ${sel('city', d.bd_city, [['all', d.bd_any], ['susa', d.city_susa], ['xankendi', d.city_xankendi], ['both', d.bd_both]])}
    ${date('from', d.bd_f_from)}${date('to', d.bd_f_to)}
    ${sel('transport', d.bd_transport, [['all', d.bd_any]].concat(Object.keys(BUDDY_TRANSPORT).map(k => [k, d['bd_t_' + k]])))}
    ${sel('budget', d.bd_budget, [['all', d.bd_any], ['low', d.bd_b_low], ['mid', d.bd_b_mid], ['amount', d.bd_b_amount], ['any', d.bd_b_any]])}
  </div>`;
}
// Şuşa (və ya Xankəndi) seçiləndə hər iki şəhərə gedənlər də görünür
function buddyMatch(p) {
  const f = buddyF;
  return (f.city === 'all' || p.city === f.city || (f.city !== 'both' && p.city === 'both'))
    && (!f.from || p.dateFrom >= f.from) && (!f.to || p.dateFrom <= f.to)
    && (f.transport === 'all' || p.transport === f.transport) && (f.budget === 'all' || p.budget === f.budget);
}
function renderBuddyGrid() {
  const d = T(), list = buddyList.filter(buddyMatch);
  document.getElementById('buddyGrid').innerHTML = list.length ? list.map(p => buddyCard(p, buddyJoinButton(p))).join('')
    : `<div class="empty-box" style="grid-column:1/-1">${esc(buddyList.length ? d.bd_none_filter : d.bd_none)}<br><br><button class="btn btn-primary" onclick="openBuddyForm()">${esc(d.bd_new)}</button></div>`;
}
function buddyJoinButton(p) {
  const d = T();
  if (p.mine) return `<a class="btn btn-ghost btn-sm" href="#/buddy/mine">${esc(d.bd_manage)}</a>`;
  if (p.myRequest) return `<a class="st-pill ${buddyPill(p.myRequest)}" href="#/buddy/sent">${esc(d['bd_st_' + p.myRequest])}</a>`;
  if (p.taken >= p.people) return `<span class="st-pill st-cancelled">${esc(d.bd_full)}</span>`;
  return `<button class="btn btn-primary btn-sm" onclick="openBuddyJoin('${esc(p.id)}')">${esc(d.bd_join)}</button>`;
}
const buddyPill = s => ({ pending: 'st-pending', accepted: 'st-paid', declined: 'st-cancelled' }[s]);

function buddyCard(p, action) {
  const d = T(), name = p.author.name || '?';
  return `<article class="buddy-card">
    <div class="buddy-top"><div class="buddy-av" aria-hidden="true">${esc(name.trim().charAt(0).toUpperCase())}</div><b>${esc(name)}</b>${p.demo ? `<span class="st-pill st-pending">${esc(d.demo_tag)}</span>` : ''}</div>
    <h4>${esc(p.fromCity)} <i class="fa-solid fa-arrow-right"></i> ${esc(p.city === 'both' ? d.bd_both : cityName(p.city))}</h4>
    <ul class="buddy-meta">
      <li><i class="fa-regular fa-calendar"></i> ${esc(buddyDate(p.dateFrom))} · ${esc(fmt(d.days_n, { n: p.days }))}</li>
      <li><i class="fa-solid fa-user-group"></i> ${esc(buddyPeople(p.people))}${p.taken ? ' · ' + esc(fmt(d.bd_taken, { n: p.taken })) : ''}</li>
      <li><i class="fa-solid ${BUDDY_TRANSPORT[p.transport]}"></i> ${esc(d['bd_t_' + p.transport])}</li>
      <li><i class="fa-solid fa-wallet"></i> ${esc(buddyBudget(p))}</li>
    </ul>
    <p>${esc(p.note)}</p>
    ${action ? `<div class="buddy-act">${action}</div>` : ''}</article>`;
}
function buddyContact(c) {
  const d = T(), wa = c.phone && waLink(c.phone);
  return `<div class="buddy-contact"><b><i class="fa-solid fa-address-card"></i> ${esc(d.bd_contact)}: ${esc(c.name)}</b>
    ${c.phone ? `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}"><i class="fa-solid fa-phone"></i> ${esc(c.phone)}</a>` : ''}
    ${wa ? `<a href="${esc(wa)}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>` : ''}
    <a href="mailto:${esc(c.email)}"><i class="fa-solid fa-envelope"></i> ${esc(c.email)}</a></div>`;
}

// ---------------- Elanlarım və gələn müraciətlər ----------------
function buddyMine(posts) {
  const d = T();
  if (!posts.length) return `<div class="empty-box">${esc(d.bd_mine_empty)}<br><br><button class="btn btn-primary" onclick="openBuddyForm()">${esc(d.bd_new)}</button></div>`;
  return posts.map(p => {
    const open = p.status === 'open' && !p.past, id = esc(p.id);
    const state = p.past ? ['st-cancelled', d.bd_past] : open ? ['st-paid', d.bd_open] : ['st-cancelled', d.bd_closed];
    const reqs = p.requests.map(r => `<div class="buddy-req"><div class="req-top"><b>${esc(r.name)}</b><span class="st-pill ${buddyPill(r.status)}">${esc(d['bd_st_' + r.status])}</span></div><p>${esc(r.message)}</p>
      ${r.contact ? buddyContact(r.contact) : ''}
      ${r.status === 'pending' ? `<div class="buddy-act">${open && p.taken < p.people ? `<button class="btn btn-primary btn-sm" onclick="buddyDo(() => API.answerBuddy('${esc(r.id)}', 'accept'))">${esc(d.bd_accept)}</button>` : ''}
        <button class="btn btn-ghost btn-sm" onclick="buddyDo(() => API.answerBuddy('${esc(r.id)}', 'decline'))">${esc(d.bd_decline)}</button></div>` : ''}</div>`).join('');
    return `<div class="buddy-own"><div>${buddyCard(p, `<span class="st-pill ${state[0]}">${esc(state[1])}</span>
        ${p.past ? '' : `<button class="btn btn-ghost btn-sm" onclick="buddyDo(() => API.setBuddyStatus('${id}', '${p.status === 'open' ? 'closed' : 'open'}'))">${esc(p.status === 'open' ? d.bd_mark_closed : d.bd_reopen)}</button>`}
        <button class="btn btn-ghost btn-sm buddy-del" onclick="if (confirm(T().bd_del_q)) buddyDo(() => API.deleteBuddy('${id}'))"><i class="fa-solid fa-trash"></i> ${esc(d.bd_del)}</button>`)}</div>
      <div class="panel-card"><h3>${esc(d.bd_incoming)} (${p.requests.length})</h3>${reqs || `<p class="muted">${esc(d.bd_incoming_empty)}</p>`}</div></div>`;
  }).join('');
}

// ---------------- Göndərdiyim müraciətlər ----------------
function buddySent(requests) {
  const d = T();
  if (!requests.length) return `<div class="empty-box">${esc(d.bd_sent_empty)}<br><br><a class="btn btn-primary" href="#/buddy">${esc(d.bd_tab_all)}</a></div>`;
  return requests.map(r => `<div class="buddy-own"><div>${buddyCard(r.post, '')}</div>
    <div class="panel-card"><div class="req-top"><h3>${esc(d.bd_my_msg)}</h3><span class="st-pill ${buddyPill(r.status)}">${esc(d['bd_st_' + r.status])}</span></div><p>${esc(r.message)}</p>
      ${r.contact ? buddyContact(r.contact) : r.status === 'pending' ? `<p class="muted">${esc(d.bd_wait)}</p>` : ''}
      ${r.status === 'declined' ? '' : `<div class="buddy-act"><button class="btn btn-ghost btn-sm" onclick="if (confirm(T().bd_withdraw_q)) buddyDo(() => API.withdrawBuddy('${esc(r.id)}'))">${esc(d.bd_withdraw)}</button></div>`}</div></div>`).join('');
}
async function buddyDo(fn) {
  try { await fn(); } catch (e) { alert(buddyError(e)); }
  renderBuddy(buddyTab);
}

// ---------------- Formalar ----------------
function buddyModal(html) {
  document.getElementById('buddyModalBox').innerHTML = html;
  document.getElementById('buddyModal').classList.add('active');
}
const buddyModalHead = t => `<div class="req-top"><h3>${esc(t)}</h3><button class="back-btn" onclick="closeModal('buddyModal')" aria-label="${esc(T().map_close)}">✕</button></div>`;
const buddyPhoneField = () => `<div class="form-group"><label for="bdPhone">${esc(T().bd_phone)}</label><input id="bdPhone" type="tel" maxlength="30" placeholder="+994" value="${esc((currentUser && currentUser.phone) || '')}"><small class="muted">${esc(T().bd_phone_hint)}</small></div>`;

function openBuddyForm() {
  if (!isLoggedIn) return requireLogin(() => { router(); openBuddyForm(); });
  const d = T(), t = todayStr(), opts = list => list.map(([v, x]) => `<option value="${v}">${esc(x)}</option>`).join('');
  buddyModal(`${buddyModalHead(d.bd_form_t)}
    <div class="form-grid" style="margin-top:16px">
      <div class="form-group"><label for="bdFrom">${esc(d.bd_from_city)}</label><input id="bdFrom" list="bdCities" maxlength="60" placeholder="Bakı"><datalist id="bdCities">${BUDDY_CITIES.map(c => `<option value="${c}">`).join('')}</datalist></div>
      <div class="form-group"><label for="bdCity">${esc(d.bd_city)}</label><select id="bdCity">${opts([['both', d.bd_both], ['susa', d.city_susa], ['xankendi', d.city_xankendi]])}</select></div>
      <div class="form-group"><label for="bdDate">${esc(d.bd_start)}</label><input type="date" id="bdDate" min="${t}" max="${addDays(t, 365)}" value="${addDays(t, 7)}"></div>
      <div class="form-group"><label for="bdDays">${esc(d.bd_days)}</label><input type="number" id="bdDays" min="1" max="30" value="3"></div>
      <div class="form-group"><label for="bdPeople">${esc(d.bd_people)}</label><select id="bdPeople">${opts([1, 2, 3, 4, 5, 6, 8, 10].map(n => [n, buddyPeople(n)]))}</select></div>
      <div class="form-group"><label for="bdTransport">${esc(d.bd_transport)}</label><select id="bdTransport">${opts(Object.keys(BUDDY_TRANSPORT).map(k => [k, d['bd_t_' + k]]))}</select></div>
      <div class="form-group"><label for="bdBudget">${esc(d.bd_budget)}</label><select id="bdBudget" onchange="document.getElementById('bdAmountBox').hidden = this.value !== 'amount'">${opts(['any', 'low', 'mid', 'amount'].map(k => [k, d['bd_b_' + k]]))}</select></div>
      <div class="form-group" id="bdAmountBox" hidden><label for="bdAmount">${esc(d.bd_b_amount)}</label><input type="number" id="bdAmount" min="1" max="100000" placeholder="250"></div>
    </div>
    <div class="form-group"><label for="bdNote">${esc(d.bd_note)}</label><textarea id="bdNote" maxlength="1000" placeholder="${esc(d.bd_note_ph)}"></textarea></div>
    ${buddyPhoneField()}
    <p class="err-text" id="bdErr" role="alert"></p>
    <button class="btn btn-primary btn-block" id="bdSend" onclick="sendBuddyPost()">${esc(d.bd_publish)}</button>`);
}
function sendBuddyPost() {
  const d = T(), v = id => document.getElementById(id).value.trim();
  const data = { city: v('bdCity'), fromCity: v('bdFrom'), dateFrom: v('bdDate'), days: Number(v('bdDays')), people: Number(v('bdPeople')), transport: v('bdTransport'),
    budget: v('bdBudget'), budgetAmount: v('bdBudget') === 'amount' ? Number(v('bdAmount')) : null, note: v('bdNote'), phone: v('bdPhone') };
  if (!data.fromCity || !data.note) return buddyFormError(d.auth_err_fields);
  if (!data.dateFrom || data.dateFrom < todayStr()) return buddyFormError(d.rq_err_dates);
  if (!(data.days >= 1 && data.days <= 30)) return buddyFormError(d.bd_err_days);
  if (data.budget === 'amount' && !(data.budgetAmount >= 1)) return buddyFormError(d.bd_err_amount);
  buddySubmit(data.phone, () => API.createBuddy(data), 'mine');
}
function openBuddyJoin(id) {
  if (!isLoggedIn) return requireLogin(async () => {
    await renderBuddy('all'); // girişdən sonra öz elanı və ya əvvəlki müraciəti ola bilər
    const p = buddyList.find(x => x.id === id);
    if (p && !p.mine && !p.myRequest) openBuddyJoin(id);
  });
  const d = T(), p = buddyList.find(x => x.id === id); if (!p) return;
  buddyModal(`${buddyModalHead(d.bd_join)}
    <p class="muted" style="margin:8px 0 16px">${esc(p.author.name)} · ${esc(p.fromCity)} → ${esc(p.city === 'both' ? d.bd_both : cityName(p.city))} · ${esc(buddyDate(p.dateFrom))}</p>
    <div class="form-group"><label for="bdMsg">${esc(d.bd_msg)}</label><textarea id="bdMsg" maxlength="500" placeholder="${esc(d.bd_msg_ph)}"></textarea></div>
    ${buddyPhoneField()}
    <p class="err-text" id="bdErr" role="alert"></p>
    <button class="btn btn-primary btn-block" id="bdSend" onclick="sendBuddyJoin('${esc(id)}')">${esc(d.bd_send)}</button>`);
}
function sendBuddyJoin(id) {
  const message = document.getElementById('bdMsg').value.trim(), phone = document.getElementById('bdPhone').value.trim();
  if (!message) return buddyFormError(T().auth_err_fields);
  buddySubmit(phone, () => API.joinBuddy(id, { message, phone }), 'sent');
}
const buddyFormError = m => { document.getElementById('bdErr').innerText = m; };
async function buddySubmit(phone, fn, tab) {
  if (phone && !/^\+?[\d\s()-]{9,}$/.test(phone)) return buddyFormError(T().bk_err_phone);
  const btn = document.getElementById('bdSend');
  btn.disabled = true; buddyFormError('');
  try {
    await fn();
    closeModal('buddyModal');
    if (location.hash === '#/buddy/' + tab) renderBuddy(tab); else location.hash = '#/buddy/' + tab;
  } catch (e) { buddyFormError(buddyError(e)); btn.disabled = false; }
}
