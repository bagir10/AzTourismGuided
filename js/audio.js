// =====================================================================
// SƏSLİ BƏLƏDÇİ: məkanın şəklinə toxunanda 2–3 dəqiqəlik hekayə.
// Səs yazısı (audio fayl) varsa onu, yoxdursa brauzerin danışma funksiyasını (TTS) istifadə edir.
// =====================================================================
const AU = { id: null, cat: null, lang: 'AZ', rate: 1, idx: 0, playing: false, sents: [], audio: null, voices: [] };
const TTS_LANG = { AZ: ['az-AZ', 'az', 'tr-TR', 'tr'], ENG: ['en-GB', 'en-US', 'en'], RU: ['ru-RU', 'ru'] };
if ('speechSynthesis' in window) { const lv = () => { AU.voices = speechSynthesis.getVoices(); }; lv(); speechSynthesis.onvoiceschanged = lv; }

function pickVoice(lang) {
  for (const code of TTS_LANG[lang]) { const v = AU.voices.find(x => x.lang && x.lang.toLowerCase().startsWith(code.toLowerCase())); if (v) return v; }
  return null;
}
function openAudio(catKey, id) {
  const s = STORIES[id]; if (!s) return;
  AU.id = id; AU.cat = catKey || s.cat; AU.lang = s[currentLang] ? currentLang : 'AZ'; AU.idx = 0;
  stopAudio(); buildSentences(); renderAudio();
  document.getElementById('audioModal').classList.add('active');
}
function closeAudio() { stopAudio(); document.getElementById('audioModal').classList.remove('active'); }
function buildSentences() {
  const s = STORIES[AU.id][AU.lang] || STORIES[AU.id].AZ;
  AU.sents = [];
  STORY_PARTS.forEach(([p]) => String(s[p] || '').split(/(?<=[.!?])\s+/).filter(Boolean).forEach(t => AU.sents.push({ part: p, text: t })));
}
function renderAudio() {
  const d = T(), s = STORIES[AU.id], it = getEntity(AU.cat, AU.id);
  const hasFile = s.audio && s.audio[AU.lang];
  const ttsOk = 'speechSynthesis' in window;
  const voice = pickVoice(AU.lang);
  let parts = '';
  STORY_PARTS.forEach(([p, sec]) => {
    const rows = AU.sents.map((x, i) => x.part === p ? `<span class="au-s" data-i="${i}" onclick="auJump(${i})">${esc(x.text)} </span>` : '').join('');
    parts += `<div class="au-part"><div class="au-part-h"><b>${esc(d['au_' + p])}</b><small>${sec < 60 ? sec + ' ' + esc(d.au_sec) : '1 ' + esc(d.au_min)}</small></div><p>${rows}</p></div>`;
  });
  document.getElementById('audioBody').innerHTML = `
    <div class="au-head"><img src="${esc(it ? itemImg(it) : '')}" alt="" onerror="imgFallback(this,'${AU.cat}','${AU.id}')"><div style="flex:1;min-width:0">
      <div class="eyebrow"><i class="fa-solid fa-headphones"></i> ${esc(d.au_title)}</div><h3>${esc(it ? L(it.name) : '')}</h3>
      ${s.verified ? '' : `<span class="lvl caution">${esc(d.au_draft)}</span>`}</div><button class="back-btn" onclick="closeAudio()">✕</button></div>
    <div class="au-controls">
      <button class="au-btn" onclick="auBack()" title="-10"><i class="fa-solid fa-rotate-left"></i><small>10</small></button>
      <button class="au-play" id="auPlay" onclick="auToggle()"><i class="fa-solid fa-play"></i></button>
      <select id="auRate" onchange="auRate(this.value)">${[0.75, 1, 1.25, 1.5].map(r => `<option value="${r}" ${AU.rate === r ? 'selected' : ''}>${r}×</option>`).join('')}</select>
      <div class="seg">${['AZ', 'ENG', 'RU'].map(l => `<button class="${AU.lang === l ? 'on' : ''}" onclick="auLang('${l}')">${l === 'ENG' ? 'EN' : l}</button>`).join('')}</div>
    </div>
    <div class="off-bar"><div id="auProg"></div></div>
    ${!hasFile && (!ttsOk || !voice) ? `<p class="demo-note" style="margin-top:10px">${esc(ttsOk ? d.au_novoice : d.au_notts)}</p>` : (!hasFile ? `<p class="muted" style="font-size:12px;margin-top:8px">${esc(d.au_tts_note)}</p>` : '')}
    <div class="au-text" id="auText">${parts}</div>
    ${s.next ? (() => { const n = getEntity(s.next[0], s.next[1]); return n ? `<div class="au-next"><span>${esc(d.au_next)}:</span> <a onclick="closeAudio(); location.hash='#/place/${s.next[0]}/${s.next[1]}'">${esc(L(n.name))} →</a>${STORIES[s.next[1]] ? ` <button class="btn btn-ghost btn-sm" onclick="openAudio('${s.next[0]}','${s.next[1]}')"><i class="fa-solid fa-headphones"></i></button>` : ''}</div>` : ''; })() : ''}`;
  auMark();
}
function auMark() {
  document.querySelectorAll('.au-s').forEach(el => el.classList.toggle('on', Number(el.dataset.i) === AU.idx && (AU.playing || AU.idx > 0)));
  const p = document.getElementById('auProg'); if (p) p.style.width = (AU.sents.length ? AU.idx / AU.sents.length * 100 : 0) + '%';
  const b = document.getElementById('auPlay'); if (b) b.innerHTML = `<i class="fa-solid ${AU.playing ? 'fa-pause' : 'fa-play'}"></i>`;
  const cur = document.querySelector('.au-s.on'); if (cur && AU.playing) cur.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function speakFrom(i) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  if (i >= AU.sents.length) { AU.playing = false; AU.idx = AU.sents.length; auMark(); return; }
  AU.idx = i; AU.playing = true; auMark();
  const u = new SpeechSynthesisUtterance(AU.sents[i].text);
  const v = pickVoice(AU.lang); if (v) u.voice = v;
  u.lang = TTS_LANG[AU.lang][0]; u.rate = AU.rate;
  u.onend = () => { if (AU.playing && AU.idx === i) speakFrom(i + 1); };
  speechSynthesis.speak(u);
}
function stopAudio() {
  AU.playing = false;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (AU.audio) { AU.audio.pause(); }
}
function auToggle() {
  const s = STORIES[AU.id], file = s.audio && s.audio[AU.lang];
  if (file) {
    if (!AU.audio || AU.audio.dataset.src !== file) { AU.audio = new Audio(file); AU.audio.dataset.src = file; AU.audio.ontimeupdate = auFileSync; AU.audio.onended = () => { AU.playing = false; auMark(); }; }
    AU.audio.playbackRate = AU.rate;
    if (AU.playing) { AU.audio.pause(); AU.playing = false; } else { AU.audio.play().catch(() => {}); AU.playing = true; }
    auMark(); return;
  }
  if (AU.playing) { stopAudio(); auMark(); }
  else speakFrom(AU.idx >= AU.sents.length ? 0 : AU.idx);
}
// Səs faylı ilə mətnin təxmini sinxronu (hissə müddətlərinə görə)
function auFileSync() {
  const a = AU.audio; if (!a || !a.duration) return;
  AU.idx = Math.min(AU.sents.length - 1, Math.floor(a.currentTime / a.duration * AU.sents.length)); auMark();
}
function auBack() {
  if (AU.audio && STORIES[AU.id].audio && STORIES[AU.id].audio[AU.lang]) { AU.audio.currentTime = Math.max(0, AU.audio.currentTime - 10); return; }
  // TTS: təxminən 10 saniyə ≈ 25 söz geri
  let words = 0, i = AU.idx;
  while (i > 0 && words < 25) { i--; words += AU.sents[i].text.split(/\s+/).length; }
  if (AU.playing) speakFrom(i); else { AU.idx = i; auMark(); }
}
function auJump(i) { if (AU.playing) speakFrom(i); else { AU.idx = i; auMark(); } }
function auRate(r) { AU.rate = Number(r); if (AU.audio) AU.audio.playbackRate = AU.rate; if (AU.playing && !(STORIES[AU.id].audio && STORIES[AU.id].audio[AU.lang])) speakFrom(AU.idx); }
function auLang(l) { const was = AU.playing; stopAudio(); AU.lang = l; AU.idx = 0; buildSentences(); renderAudio(); if (was) auToggle(); }
