// =====================================================================
// Tur paketi forması — admin.html və biznes.html birlikdə istifadə edir.
// TourForm.open(tour | null, asAdmin, onSaved)
// =====================================================================
const TourForm = {
  asAdmin: false, editing: null, onSaved: null,
  esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  // Proqram sətri: "09:30 | məkan-id" (məkan id-si Kəşf et kartlarındakı id-dir; boş da ola bilər)
  findPlace(id) {
    for (const k of Object.keys(categoryData)) { const it = (categoryData[k] || []).find(x => x.id === id); if (it) return [k, it]; }
    return null;
  },
  ensureModal() {
    if (document.getElementById('tourModal')) return;
    const e = TourForm.esc;
    const tri = (lbl, id, area) => `<div class="lang-h">${lbl}</div><div class="grid3">${['AZ', 'ENG', 'RU'].map(l => `<div><label>${l}</label>${area ? `<textarea id="${id}${l}"></textarea>` : `<input id="${id}${l}">`}</div>`).join('')}</div>`;
    const m = document.createElement('div');
    m.className = 'modal'; m.id = 'tourModal';
    m.innerHTML = `<div class="modal-box"><h2 id="tfTitle">Tur paketi</h2>
      ${tri('Ad *', 'tfName')}${tri('Təsvir', 'tfDesc', true)}
      <div class="grid3">
        <div><label>Şəhər</label><select id="tfCity"><option value="susa">Şuşa</option><option value="xankendi">Xankəndi</option><option value="both">Xankəndi + Şuşa</option></select></div>
        <div><label>Müddət (gün)</label><input id="tfDays" type="number" min="1" value="1"></div>
        <div><label>Qiymət (AZN / nəfər) *</label><input id="tfPrice" type="number" min="0"></div>
        <div><label>Saat (məs. 09:30–17:00)</label><input id="tfHours"></div>
        <div><label>Cədvəl (məs. Hər gün)</label><input id="tfSched"></div>
        <div><label>Görüş yeri</label><input id="tfMeet"></div>
      </div>
      <div class="grid2">
        <div><label>Qiymətə daxildir (hər sətirdə bir)</label><textarea id="tfIncl"></textarea></div>
        <div><label>Daxil deyil (hər sətirdə bir)</label><textarea id="tfExcl"></textarea></div>
      </div>
      <label>Proqram (hər sətir: <b>vaxt | məkan-id</b>, məs. <code>09:30 | susa-susa-qalasi</code>)</label><textarea id="tfProg" style="min-height:110px"></textarea>
      <p class="side-note" id="tfProgInfo"></p>
      <label>Örtük şəkli (yol, məs. images/tur-1.jpg; boşdursa proqramdakı ilk məkanın şəkli)</label><input id="tfCover">
      <label style="display:flex;gap:8px;align-items:center;margin-top:14px;"><input type="checkbox" id="tfActive" style="width:auto;" checked> Saytda göstər (aktiv)</label>
      <div class="err" id="tfErr"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end;"><button class="btn ghost" onclick="TourForm.close()">Ləğv et</button><button class="btn" onclick="TourForm.save()">Yadda saxla</button></div></div>`;
    document.body.appendChild(m);
    document.getElementById('tfProg').addEventListener('input', TourForm.checkProg);
  },
  checkProg() {
    const lines = document.getElementById('tfProg').value.split('\n').map(s => s.trim()).filter(Boolean);
    const bad = lines.filter(l => { const id = (l.split('|')[1] || '').trim(); return id && !TourForm.findPlace(id); });
    document.getElementById('tfProgInfo').innerText = bad.length ? 'Tapılmayan məkan id-ləri: ' + bad.map(l => l.split('|')[1].trim()).join(', ') : (lines.length ? lines.length + ' addım' : '');
  },
  open(t, asAdmin, onSaved) {
    TourForm.ensureModal();
    TourForm.asAdmin = !!asAdmin; TourForm.editing = t || null; TourForm.onSaved = onSaved;
    const set = (id, v) => { document.getElementById(id).value = v == null ? '' : v; };
    document.getElementById('tfTitle').innerText = t ? 'Redaktə: ' + (t.title.AZ || '') : 'Yeni tur paketi';
    ['AZ', 'ENG', 'RU'].forEach(l => { set('tfName' + l, t && t.title[l]); set('tfDesc' + l, t && t.desc && t.desc[l]); });
    set('tfCity', t ? t.city : 'susa'); set('tfDays', t ? t.days : 1); set('tfPrice', t ? t.price : ''); set('tfHours', t && t.hours);
    set('tfSched', t && t.schedule && t.schedule.AZ); set('tfMeet', t && t.meeting && t.meeting.AZ);
    set('tfIncl', t && t.includes && (t.includes.AZ || []).join('\n')); set('tfExcl', t && t.excludes && (t.excludes.AZ || []).join('\n'));
    set('tfProg', t && (t.program || []).map(p => p[0] + ' | ' + p[2]).join('\n')); set('tfCover', t && t.cover);
    document.getElementById('tfActive').checked = !t || t.active !== false;
    document.getElementById('tfErr').innerText = '';
    TourForm.checkProg();
    document.getElementById('tourModal').classList.add('on');
  },
  close() { document.getElementById('tourModal').classList.remove('on'); },
  async save() {
    const v = id => document.getElementById(id).value.trim();
    const lines = id => v(id).split('\n').map(s => s.trim()).filter(Boolean);
    const err = m => { document.getElementById('tfErr').innerText = m; };
    if (!v('tfNameAZ')) return err('AZ adı mütləqdir.');
    if (!(Number(v('tfPrice')) >= 0) || v('tfPrice') === '') return err('Qiymət yazılmalıdır.');
    const tri = p => { const o = {}; ['AZ', 'ENG', 'RU'].forEach(l => { o[l] = v(p + l) || v(p + 'AZ'); }); return o; };
    const same = s => ({ AZ: s, ENG: s, RU: s });
    const keep = (field, az) => { const old = TourForm.editing && TourForm.editing[field]; return old && old.AZ === az ? old : same(az); };
    const keepArr = (field, arr) => { const old = TourForm.editing && TourForm.editing[field]; return old && JSON.stringify(old.AZ) === JSON.stringify(arr) ? old : same(arr); };
    const program = lines('tfProg').map(l => { const [time, id] = l.split('|').map(s => (s || '').trim()); const f = id && TourForm.findPlace(id); return f ? [time, f[0], id] : null; }).filter(Boolean);
    const tour = Object.assign({}, TourForm.editing || {}, {
      title: tri('tfName'), desc: tri('tfDesc'), city: v('tfCity'), days: Number(v('tfDays')) || 1, price: Number(v('tfPrice')), hours: v('tfHours'),
      schedule: keep('schedule', v('tfSched')), meeting: keep('meeting', v('tfMeet')), includes: keepArr('includes', lines('tfIncl')), excludes: keepArr('excludes', lines('tfExcl')),
      program, cover: v('tfCover'), active: document.getElementById('tfActive').checked
    });
    try { await API.saveTour(tour, TourForm.asAdmin); } catch (e) { return err('Xəta: ' + e.message); }
    TourForm.close();
    if (TourForm.onSaved) TourForm.onSaved();
  }
};
