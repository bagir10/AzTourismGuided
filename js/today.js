// =====================================================================
// "BU GÜN" SƏHİFƏSİ: hava (Open-Meteo), günün tövsiyəsi, açıq məkanlar, tədbirlər, yol xəbərləri
// Ünvanlar: #/today (Şuşa), #/today/xankendi. Bütün saatlar Bakı vaxtı ilədir.
// =====================================================================
const TODAY_CITIES = { susa: { lat: 39.7600, lng: 46.7500 }, xankendi: { lat: 39.8177, lng: 46.7519 } };
const TODAY_WEATHER_TTL = 10 * 60e3, TODAY_REFRESH = 5 * 60e3;

// Günün tövsiyəsi üçün namizədlər: hər gün növbə ilə biri seçilir
const TODAY_PICKS = {
  susa: {
    outdoor: [['parks_susa', 'susa-cidir-duzu'], ['landmarks_susa', 'susa-susa-qalasi'], ['parks_susa', 'susa-xan-bagi-tut-bagi'], ['landmarks_susa', 'susa-gence-qapisi']],
    indoor: [['landmarks_susa', 'susa-bulbulun-evi'], ['landmarks_susa', 'susa-xan-qizi-natevanin-evi'], ['landmarks_susa', 'susa-uzeyir-hacibeylinin-ev-muzeyi']],
    evening: [['restaurants_susa', 'susa-cay-evi'], ['restaurants_susa', 'susa-haycan-kafesi'], ['restaurants_susa', 'susa-dost-qapisi-kafesi']]
  },
  xankendi: {
    outdoor: [['parks_xankendi', 'xankendi-zefer-parki']],
    indoor: [['landmarks_xankendi', 'xankendi-medeniyyet-merkezi'], ['restaurants_xankendi', 'kuore-book-cafe']],
    evening: [['restaurants_xankendi', 'kuore-book-cafe'], ['restaurants_xankendi', 'just-kofee'], ['restaurants_xankendi', 'emioglu-kafesi']]
  }
};
const TODAY_MUSEUMS = TODAY_PICKS.susa.indoor.map(([, id]) => id);
const TODAY_EVENT_ICONS = { concert: 'fa-music', exhibition: 'fa-palette', festival: 'fa-star', other: 'fa-calendar-day' };
const TODAY_ROAD_ICONS = { repair: 'fa-person-digging', closed: 'fa-road-barrier', fog: 'fa-smog', ice: 'fa-snowflake' };
const TODAY_SKY_ICONS = { clear: ['fa-sun', 'fa-moon'], partly: ['fa-cloud-sun', 'fa-cloud-moon'], cloudy: ['fa-cloud'], fog: ['fa-smog'], rain: ['fa-cloud-rain'], freeze: ['fa-cloud-rain'], snow: ['fa-snowflake'], storm: ['fa-cloud-bolt'] };
const TODAY_ADVICE_ICONS = { storm: 'fa-cloud-bolt', ice: 'fa-triangle-exclamation', umbrella: 'fa-umbrella', snow: 'fa-snowflake', fog: 'fa-smog', wind: 'fa-wind', cold: 'fa-mitten', jacket: 'fa-shirt', hot: 'fa-bottle-water', fine: 'fa-circle-check' };

// ---------------- Hesablamalar (DOM-suz, backend/test/api.test.js-də yoxlanılır) ----------------
// Bakı vaxtı: UTC+4, yay vaxtı yoxdur
function bakuTime(ms) {
  const d = new Date(ms + 4 * 3600e3), s = d.toISOString();
  return { date: s.slice(0, 10), time: s.slice(11, 16), hour: d.getUTCHours(), min: d.getUTCHours() * 60 + d.getUTCMinutes(), dow: (d.getUTCDay() + 6) % 7, day: Math.floor(d / 864e5) };
}
// hours: 7 sətir (B.e. → Bazar), "09:00-18:00", bağlı gün "". "10:00-02:00" gecədən keçir.
function placeStatus(hours, ms) {
  if (!Array.isArray(hours) || !hours.some(Boolean)) return { state: 'unknown' };
  const t = bakuTime(ms), toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const parse = i => {
    const [from, to] = String(hours[i] || '').split('-');
    if (!to) return null;
    const a = toMin(from), b = toMin(to);
    return { from, to, a, b: b <= a ? b + 1440 : b };
  };
  const today = parse(t.dow), yesterday = parse((t.dow + 6) % 7);
  if (today && t.min >= today.a && t.min < today.b) return { state: 'open', closes: today.to, allDay: today.a === 0 && today.b === 1440 };
  if (yesterday && t.min < yesterday.b - 1440) return { state: 'open', closes: yesterday.to, allDay: false };
  if (today && t.min < today.a) return { state: 'later', opens: today.from, closes: today.to };
  return { state: 'closed' };
}
// WMO hava kodu → qrup
function skyGroup(code) {
  if (code === 0) return 'clear';
  if (code <= 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ([56, 57, 66, 67].includes(code)) return 'freeze';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return code >= 51 ? 'rain' : 'cloudy';
}
// Open-Meteo cavabı → { now, hours (növbəti 12 saat), rest (günün qalanı, ən azı 6 saat) }
function parseWeather(j, ms) {
  const c = j.current, h = j.hourly, t = bakuTime(ms);
  if (!c || !h || typeof c.temperature_2m !== 'number') throw new Error('weather');
  const from = t.date + 'T' + t.time.slice(0, 2) + ':00';
  const all = h.time.map((time, i) => ({ time, temp: h.temperature_2m[i], code: h.weather_code[i], prob: h.precipitation_probability[i], mm: h.precipitation[i], wind: h.wind_speed_10m[i], gust: h.wind_gusts_10m[i], day: h.is_day[i] }))
    .filter(x => x.time >= from && typeof x.temp === 'number');
  if (!all.length) throw new Error('weather');
  const left = all.filter(x => x.time.startsWith(t.date)).length;
  return {
    now: { time: c.time, temp: c.temperature_2m, feels: c.apparent_temperature, code: c.weather_code, wind: c.wind_speed_10m, gust: c.wind_gusts_10m, day: c.is_day },
    hours: all.slice(0, 12), rest: all.slice(0, Math.max(6, left))
  };
}
// Məsləhət açarları (td_a_*). Ən vacibi birinci
function weatherAdvice(w) {
  const all = [w.now].concat(w.rest), out = [];
  const likely = h => h.prob == null || h.prob >= 40; // cari ölçmədə ehtimal yoxdur
  const has = (...groups) => all.some(h => groups.includes(skyGroup(h.code)) && likely(h));
  const temps = all.map(h => h.temp), min = Math.min(...temps), max = Math.max(...temps);
  const snow = has('snow'), wet = has('rain', 'freeze', 'storm');
  if (has('storm')) out.push('storm');
  if (has('freeze') || ((snow || wet) && min <= 0)) out.push('ice');
  if (wet) out.push('umbrella');
  if (snow) out.push('snow');
  if (has('fog')) out.push('fog');
  if (Math.max(...all.map(h => h.wind || 0)) >= 30 || Math.max(...all.map(h => h.gust || 0)) >= 50) out.push('wind');
  const evening = w.rest.filter(h => Number(h.time.slice(11, 13)) >= 18).map(h => h.temp);
  if (max < 8) out.push('cold');
  else if (evening.length && Math.min(...evening) <= 14 && max - Math.min(...evening) >= 5) out.push('jacket');
  if (max >= 30) out.push('hot');
  return out.length ? out : ['fine'];
}
// "Getməyə dəyərmi?": good | caution | bad. alerts: seçilmiş şəhərin yol xəbərləri (demo sayılmır)
function dayVerdict(w, alerts) {
  const a = weatherAdvice(w), all = [w.now].concat(w.rest);
  if (a.includes('storm') || all.some(h => skyGroup(h.code) === 'freeze' && (h.prob == null || h.prob >= 40)) || all.some(h => h.gust >= 75)) return 'bad';
  if (alerts.some(x => !x.demo) || a.some(k => ['ice', 'umbrella', 'snow', 'fog', 'wind'].includes(k)) || w.now.feels <= -5 || all.some(h => h.temp >= 35)) return 'caution';
  return 'good';
}
// Hansı növ məkan: outdoor | indoor | evening; hava məlumatı yoxdursa null
function pickKind(w) {
  if (!w) return null;
  if (!w.now.day && Number(w.now.time.slice(11, 13)) >= 17) return 'evening';
  const a = weatherAdvice(w);
  return a.some(k => ['storm', 'ice', 'umbrella', 'snow', 'fog', 'wind', 'cold'].includes(k)) ? 'indoor' : 'outdoor';
}

// ---------------- Səhifə ----------------
let todayCity = 'susa', todaySeq = 0, todayFeed = null, todayFeedError = false;
const todayWeather = {}; // şəhər → { at, json } (10 dəqiqəlik keş)
const todayWeatherError = {};
const todayEl = id => document.getElementById(id);
const todayDay = s => s.split('-').reverse().join('.');
const todayAt = v => { const t = bakuTime(typeof v === 'string' ? Date.parse(v) : v); return (t.date === bakuTime(Date.now()).date ? '' : todayDay(t.date).slice(0, 5) + ' ') + t.time; };
const todayHead = (icon, title) => `<h2 class="today-h"><i class="fa-solid ${icon}"></i> ${esc(title)}</h2>`;
const todayLoading = () => `<p class="muted">${esc(T().td_loading)}</p>`;
const todayRetry = text => `<p class="muted">${esc(text)}</p><button class="btn btn-ghost btn-sm" onclick="todayLoad(true)">${esc(T().bd_retry)}</button>`;
const todayWeatherNow = () => {
  const c = todayWeather[todayCity];
  if (!c) return null;
  try { return parseWeather(c.json, Date.now()); } catch (e) { return null; }
};
const todayHere = list => list.filter(x => (x.city === todayCity || x.city === 'both') && Date.parse(x.expiresAt) > Date.now());

function renderToday(city) {
  const d = T(), other = TODAY_CITIES[city] ? city : 'susa';
  todayCity = other;
  todayEl('todayTitle').innerText = d['td_title_' + todayCity];
  todayEl('todayToggle').setAttribute('aria-label', d.td_city);
  todayEl('todayToggle').innerHTML = Object.keys(TODAY_CITIES).map(c => `<a href="#/today/${c}" class="${c === todayCity ? 'on' : ''}" ${c === todayCity ? 'aria-current="page"' : ''}>${esc(cityName(c))}</a>`).join('');
  todayDraw();
  return todayLoad(false);
}
function todayDraw() {
  const t = bakuTime(Date.now());
  todayEl('todayDate').innerText = T().td_days.split(',')[t.dow] + ', ' + todayDay(t.date);
  drawTodayWeather(); drawTodayPick(); drawTodayOpen(); drawTodayRoads(); drawTodayEvents();
}
// Hava və xəbərlər bir-birini gözləmir: hansı gəlirsə, o dərhal göstərilir
async function todayLoad(force) {
  const city = todayCity, seq = ++todaySeq, draw = () => { if (seq === todaySeq && currentPageId === 'p_today') todayDraw(); };
  const cached = todayWeather[city];
  const weather = !force && cached && Date.now() - cached.at < TODAY_WEATHER_TTL ? null : fetchWeather(city).then(json => {
    parseWeather(json, Date.now()); // format yoxlanışı
    todayWeather[city] = { at: Date.now(), json }; todayWeatherError[city] = false;
  }).catch(() => {
    todayWeatherError[city] = true;
    if (cached && Date.now() - cached.at > 2 * 3600e3) delete todayWeather[city]; // çox köhnə proqnoz göstərilmir
  }).then(draw);
  const feed = API.today().then(f => { todayFeed = f; todayFeedError = false; }, () => { todayFeed = null; todayFeedError = true; }).then(draw);
  await Promise.all([weather, feed]);
}
async function fetchWeather(city) {
  const { lat, lng } = TODAY_CITIES[city], q = new URLSearchParams({
    latitude: lat, longitude: lng, timezone: 'Asia/Baku', forecast_days: 2,
    current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,is_day',
    hourly: 'temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,is_day'
  });
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?' + q, { signal: stop.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}

// ---------------- Hava ----------------
const skyIcon = (code, day) => { const i = TODAY_SKY_ICONS[skyGroup(code)]; return i[day ? 0 : i.length - 1]; };
const todayTemp = v => (Math.round(v) || 0) + '°';
function drawTodayWeather() {
  const d = T(), w = todayWeatherNow(), head = todayHead('fa-temperature-half', d.td_weather);
  if (!w) { todayEl('todayWeather').innerHTML = head + (todayWeatherError[todayCity] ? todayRetry(d.td_weather_err) : todayLoading()); return; }
  const verdict = dayVerdict(w, todayFeed ? todayHere(todayFeed.alerts) : []);
  const icon = { good: 'fa-circle-check', caution: 'fa-circle-exclamation', bad: 'fa-circle-xmark' }[verdict];
  todayEl('todayWeather').innerHTML = `
    <div class="today-verdict ${verdict}"><i class="fa-solid ${icon}"></i><div><b>${esc(d['td_v_' + verdict])}</b><small>${esc(todayFeed ? d.td_v_note : d.td_v_note_weather)}</small></div></div>
    <div class="today-now">
      <div class="today-temp"><i class="fa-solid ${skyIcon(w.now.code, w.now.day)}"></i><strong>${todayTemp(w.now.temp)}</strong>
        <div><b>${esc(d['td_s_' + skyGroup(w.now.code)])}</b><small>${esc(fmt(d.td_feels, { t: todayTemp(w.now.feels) }))} · ${esc(fmt(d.td_wind, { n: Math.round(w.now.wind) }))}</small></div></div>
      <ul class="today-advice">${weatherAdvice(w).map(k => `<li><i class="fa-solid ${TODAY_ADVICE_ICONS[k]}"></i> ${esc(d['td_a_' + k])}</li>`).join('')}</ul>
    </div>
    <div class="today-hours" tabindex="0" role="group" aria-label="${esc(d.td_hourly)}">${w.hours.map(h => `<div><small>${h.time.slice(11)}</small><i class="fa-solid ${skyIcon(h.code, h.day)}" title="${esc(d['td_s_' + skyGroup(h.code)])}"></i><b>${todayTemp(h.temp)}</b><small class="rain">${h.prob == null ? '—' : `<i class="fa-solid fa-droplet"></i> ${h.prob}%`}</small></div>`).join('')}</div>
    <p class="today-src">${esc(d.td_source)}: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · ${esc(d.td_updated)}: ${esc(todayAt(w.now.time + ':00+04:00'))}${todayWeatherError[todayCity] ? ' · ' + esc(d.td_stale) : ''}</p>`;
}

// ---------------- Günün tövsiyəsi ----------------
function todayPick(w) {
  const kind = pickKind(w), now = Date.now(), pools = TODAY_PICKS[todayCity];
  const ok = ([c, id]) => { const it = getEntity(c, id); return it && placeStatus(it.hours, now).state !== 'closed'; };
  const list = pools[kind || 'indoor'].filter(ok);
  if (!list.length) return null;
  const [catKey, id] = list[bakuTime(now).day % list.length];
  return { kind: kind || 'unknown', catKey, it: getEntity(catKey, id) };
}
const todayMapUrl = (catKey, id) => '#/map?place=' + encodeURIComponent(catKey + '|' + id);
const todayPlaceUrl = (catKey, id) => `#/place/${catKey}/${id}`;
function drawTodayPick() {
  const d = T(), w = todayWeatherNow(), box = todayEl('todayPick'), head = todayHead('fa-wand-magic-sparkles', d.td_pick);
  if (!w && !todayWeatherError[todayCity]) { box.innerHTML = head + todayLoading(); return; }
  const p = todayPick(w);
  if (!p) { box.innerHTML = head + `<p class="muted">${esc(d.td_pick_none)}</p>`; return; }
  const st = placeStatus(p.it.hours, Date.now());
  box.innerHTML = head + `<div class="today-pick">
      <img src="${esc(itemImg(p.it))}" alt="${esc(L(p.it.name))}" onerror="imgFallback(this,'${esc(p.catKey)}','${esc(p.it.id)}')">
      <div><h3>${esc(L(p.it.name))}</h3><p class="today-why">${esc(d['td_p_' + p.kind])}</p><p class="today-short">${esc(L(p.it.short))}</p>
        <p class="muted">${esc(todayStatusText(st))}</p></div></div>
    <div class="today-act"><a class="btn btn-primary btn-sm" href="${esc(todayMapUrl(p.catKey, p.it.id))}"><i class="fa-solid fa-map-location-dot"></i> ${esc(d.map_show)}</a>
      <a class="btn btn-ghost btn-sm" href="${esc(todayPlaceUrl(p.catKey, p.it.id))}">${esc(d.map_more)}</a></div>`;
}
function todayStatusText(st) {
  const d = T();
  if (st.state === 'open') return st.allDay ? d.td_24h : fmt(d.td_open_until, { t: st.closes });
  return st.state === 'later' ? fmt(d.td_opens_at, { t: st.opens }) : d.td_hours_check;
}

// ---------------- Açıq məkanlar ----------------
function drawTodayOpen() {
  const d = T(), box = todayEl('todayOpen'), now = Date.now(), wasOpen = !!box.querySelector('details[open]');
  const rows = (categoryData['landmarks_' + todayCity] || []).filter(it => TODAY_MUSEUMS.includes(it.id) || (it.hours || []).some(Boolean)).map(it => ({ catKey: 'landmarks_' + todayCity, it, icon: 'fa-landmark' }))
    .concat((categoryData['restaurants_' + todayCity] || []).map(it => ({ catKey: 'restaurants_' + todayCity, it, icon: placeholderKind('restaurants_' + todayCity, it.id) === 'cafe' ? 'fa-mug-hot' : 'fa-utensils' })))
    .map(r => Object.assign(r, { st: placeStatus(r.it.hours, now) }));
  const by = s => rows.filter(r => r.st.state === s);
  const link = r => `<a href="${esc(todayPlaceUrl(r.catKey, r.it.id))}"><i class="fa-solid ${r.icon}"></i> ${esc(L(r.it.name))}</a>`;
  const line = r => `<li>${link(r)}<span class="st-pill ${r.st.state === 'open' ? 'st-paid' : 'st-pending'}">${esc(todayStatusText(r.st))}</span></li>`;
  const open = by('open'), later = by('later'), closed = by('closed'), unknown = by('unknown');
  box.innerHTML = todayHead('fa-door-open', d.td_open) +
    (open.length || later.length ? `<ul class="today-list">${open.concat(later).map(line).join('')}</ul>` : `<p class="muted">${esc(closed.length ? d.td_open_none : d.td_open_nodata)}</p>`) +
    (closed.length ? `<p class="muted today-closed">${esc(d.td_closed_today)}: ${closed.map(r => esc(L(r.it.name))).join(', ')}</p>` : '') +
    (unknown.length ? `<details class="today-unknown" ${wasOpen ? 'open' : ''}><summary>${esc(d.td_unknown)} (${unknown.length})</summary><p class="muted">${esc(d.td_unknown_note)}</p><div class="today-links">${unknown.map(link).join('')}</div></details>` : '');
}

// ---------------- Yol xəbərləri və tədbirlər ----------------
function todayMeta(x) {
  const d = T();
  const src = /^https?:\/\/[^\s"'<>]+$/i.test(x.source) ? `<a href="${esc(x.source)}" target="_blank" rel="noopener">${esc(x.source.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0])}</a>` : esc(x.source);
  return `<p class="today-src">${esc(d.td_source)}: ${src} · ${esc(d.td_updated)}: ${esc(todayAt(x.updatedAt))}</p>`;
}
const todayDemo = x => (x.demo ? ` <span class="st-pill st-pending">${esc(T().demo_tag)}</span>` : '');
// Siyahını çəkir, ya da yüklənmə / xəta / boş vəziyyətini göstərir
function todayFeedBox(id, head, key, empty, html) {
  const list = todayFeed && todayHere(todayFeed[key]);
  todayEl(id).innerHTML = head + (todayFeedError ? todayRetry(T().td_feed_err) : !list ? todayLoading() : list.length ? html(list) : `<p class="muted">${esc(empty)}</p>`);
}
function drawTodayRoads() {
  const d = T();
  todayFeedBox('todayRoads', todayHead('fa-road', d.td_roads), 'alerts', d.td_roads_none, list => list.map(a => `<article class="today-item road ${esc(a.type)}">
      <i class="fa-solid ${TODAY_ROAD_ICONS[a.type] || 'fa-road'}"></i><div><small>${esc(d['td_r_' + a.type])}</small>${todayDemo(a)}<h3>${esc(L(a.title))}</h3>
      ${L(a.desc) ? `<p>${esc(L(a.desc))}</p>` : ''}<p class="muted">${esc(fmt(d.td_valid, { t: todayAt(a.expiresAt) }))}</p>${todayMeta(a)}</div></article>`).join(''));
}
function drawTodayEvents() {
  const d = T(), now = Date.now(), today = bakuTime(now).date;
  const price = e => (e.price == null ? d.td_price_none : Number(e.price) === 0 ? d.td_free : `${d.td_price}: ${e.price} AZN`);
  const time = e => (Date.parse(e.startsAt) <= now ? fmt(d.td_ongoing, { t: todayAt(e.expiresAt) }) : `${todayAt(e.startsAt)} – ${todayAt(e.expiresAt)}`);
  const card = e => `<article class="today-item"><i class="fa-solid ${TODAY_EVENT_ICONS[e.type] || 'fa-calendar-day'}"></i><div><small>${esc(d['td_e_' + e.type])}</small>${todayDemo(e)}<h3>${esc(L(e.title))}</h3>
      <p><i class="fa-regular fa-clock"></i> ${esc(time(e))}</p>${e.venue ? `<p><i class="fa-solid fa-location-dot"></i> ${esc(e.venue)}</p>` : ''}<p><i class="fa-solid fa-ticket"></i> ${esc(price(e))}</p>${todayMeta(e)}</div></article>`;
  todayFeedBox('todayEvents', todayHead('fa-calendar-check', d.td_events), 'events', d.td_events_none, list => {
    const isToday = e => bakuTime(Date.parse(e.startsAt)).date <= today, soon = list.filter(e => !isToday(e));
    return (list.filter(isToday).map(card).join('') || `<p class="muted">${esc(d.td_events_none)}</p>`) + (soon.length ? `<h3 class="today-soon">${esc(d.td_soon)}</h3>` + soon.map(card).join('') : '');
  });
}

// Səhifə açıq qalanda özü yenilənir (səhər açılmış tab da köhnəlmir)
function todayTick() { if (currentPageId === 'p_today' && !document.hidden) { todayDraw(); todayLoad(false); } }
if (typeof document !== 'undefined') {
  setInterval(todayTick, TODAY_REFRESH);
  document.addEventListener('visibilitychange', todayTick);
}
