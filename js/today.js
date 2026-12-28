// =====================================================================
// «BU GÜN ŞUŞADA / XANKƏNDİDƏ»: hava (Open-Meteo, avtomatik), məsləhət, tədbirlər,
// açıq məkanlar, yol xəbərləri, günün tövsiyəsi
// =====================================================================
let todayCity = 'susa';
const WX = { // WMO hava kodları
  0: ['fa-sun', 'clear'], 1: ['fa-sun', 'clear'], 2: ['fa-cloud-sun', 'cloudy'], 3: ['fa-cloud', 'overcast'], 45: ['fa-smog', 'fog'], 48: ['fa-smog', 'fog'],
  51: ['fa-cloud-rain', 'drizzle'], 53: ['fa-cloud-rain', 'drizzle'], 55: ['fa-cloud-rain', 'drizzle'], 56: ['fa-icicles', 'freezing'], 57: ['fa-icicles', 'freezing'],
  61: ['fa-cloud-showers-heavy', 'rain'], 63: ['fa-cloud-showers-heavy', 'rain'], 65: ['fa-cloud-showers-heavy', 'rain'], 66: ['fa-icicles', 'freezing'], 67: ['fa-icicles', 'freezing'],
  71: ['fa-snowflake', 'snow'], 73: ['fa-snowflake', 'snow'], 75: ['fa-snowflake', 'snow'], 77: ['fa-snowflake', 'snow'], 80: ['fa-cloud-showers-heavy', 'rain'], 81: ['fa-cloud-showers-heavy', 'rain'],
  82: ['fa-cloud-showers-heavy', 'rain'], 85: ['fa-snowflake', 'snow'], 86: ['fa-snowflake', 'snow'], 95: ['fa-cloud-bolt', 'storm'], 96: ['fa-cloud-bolt', 'storm'], 99: ['fa-cloud-bolt', 'storm']
};
const wxOf = c => WX[c] || ['fa-cloud', 'cloudy'];

async function getWeather(city) {
  const key = 'azt_wx_' + city;
  try { const c = JSON.parse(localStorage.getItem(key)); if (c && Date.now() - c.at < 30 * 60000) return c; } catch (e) {}
  const p = CITY_CENTERS[city];
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lng}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min&timezone=Asia%2FBaku&forecast_days=2`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('wx');
  const j = await r.json();
  const data = { at: Date.now(), current: j.current, hourly: j.hourly, daily: j.daily };
  try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
  return data;
}

// Hava məlumatından qısa məsləhətlər
function weatherAdvice(w) {
  const d = T(), out = [];
  const now = new Date(), hrs = w.hourly.time.map((t, i) => ({ h: new Date(t), t: w.hourly.temperature_2m[i], p: w.hourly.precipitation_probability[i], c: w.hourly.weather_code[i] }));
  const today = hrs.filter(x => x.h.toDateString() === now.toDateString());
  const evening = today.filter(x => x.h.getHours() >= 18 && x.h.getHours() <= 22);
  const rest = today.filter(x => x.h >= now);
  const minEve = evening.length ? Math.min(...evening.map(x => x.t)) : null;
  const maxP = rest.length ? Math.max(...rest.map(x => x.p || 0)) : 0;
  if (minEve !== null && minEve < 12) out.push(['fa-shirt', fmt(d.adv_cold, { t: Math.round(minEve) })]);
  if (maxP >= 50) out.push(['fa-umbrella', fmt(d.adv_rain, { p: maxP })]);
  if (rest.some(x => [45, 48].includes(x.c))) out.push(['fa-smog', d.adv_fog]);
  if (rest.some(x => wxOf(x.c)[1] === 'snow' || wxOf(x.c)[1] === 'freezing') || (rest.length && Math.min(...rest.map(x => x.t)) <= 0)) out.push(['fa-icicles', d.adv_ice]);
  if (w.current.wind_speed_10m >= 30) out.push(['fa-wind', d.adv_wind]);
  if (w.current.temperature_2m >= 28) out.push(['fa-bottle-water', d.adv_hot]);
  if (!out.length) out.push(['fa-person-hiking', d.adv_good]);
  return { tips: out, rainy: maxP >= 50 || ['rain', 'storm', 'snow', 'freezing', 'drizzle'].includes(wxOf(w.current.weather_code)[1]), cold: w.current.temperature_2m < 5, fog: [45, 48].includes(w.current.weather_code) };
}

// İş saatı həftənin günlərinə görə fərqli ola bilər: 7 sətirlik siyahı (B.e. → Bazar)
const hoursToday = hours => (Array.isArray(hours) ? hours[(new Date().getDay() + 6) % 7] || '' : hours);
// İş saatı: "09:00-18:00" (hər gün) və ya "10:00-02:00" (gecəyarıdan sonra)
function openState(hours) {
  hours = hoursToday(hours);
  if (!hours || typeof hours !== 'string') return null;
  if (/^(24\/7|00:00\s*[–-]\s*24:00)$/.test(hours.trim())) return { open: true, until: '24:00', from: '00:00' };
  const m = hours.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/); if (!m) return null;
  const now = new Date(), cur = now.getHours() * 60 + now.getMinutes();
  const a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4];
  const open = b > a ? (cur >= a && cur < b) : (cur >= a || cur < b);
  return { open, until: m[3].padStart(2, '0') + ':' + m[4], from: m[1].padStart(2, '0') + ':' + m[2] };
}

async function renderToday(city) {
  todayCity = city === 'xankendi' ? 'xankendi' : 'susa';
  const d = T(), box = document.getElementById('todayBody');
  const loc = { AZ: 'az-AZ', ENG: 'en-GB', RU: 'ru-RU' }[currentLang];
  const other = todayCity === 'susa' ? 'xankendi' : 'susa';
  document.getElementById('todayTitle').innerText = todayCity === 'susa' ? d.today_susa : d.today_xankendi;
  document.getElementById('todayDate').innerText = fmtToday();
  document.getElementById('todaySwitch').innerHTML = `<a class="btn btn-light btn-sm" href="#/today/${other}"><i class="fa-solid fa-arrow-right-arrow-left"></i> ${esc(other === 'susa' ? d.today_susa : d.today_xankendi)}</a>`;
  box.innerHTML = `<div class="today-grid"><div class="panel-card wx-card" id="wxCard"><p class="muted">…</p></div><div class="panel-card" id="tipCard"><p class="muted">…</p></div></div>
    <div class="today-grid" style="margin-top:22px"><div><h2 class="section-title">${esc(d.today_events)}</h2><div id="evList"></div></div><div><h2 class="section-title">${esc(d.today_roads)}</h2><div id="roadList"></div></div></div>
    <h2 class="section-title" style="margin-top:34px">${esc(d.today_open)}</h2><div id="openList"></div>`;

  // Tədbirlər və yol xəbərləri (admin paneldən)
  let news = [];
  try { news = await API.publicNews(todayCity); } catch (e) {}
  const upd = n => `<small class="news-meta">${n.source ? esc(d.news_source) + ': ' + esc(n.source) + ' · ' : ''}${esc(d.news_updated)}: ${esc(new Date(n.updatedAt || n.createdAt).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' }))}</small>`;
  const evs = news.filter(n => n.kind === 'event'), roads = news.filter(n => n.kind === 'road');
  document.getElementById('evList').innerHTML = evs.length ? evs.map(n => `<div class="news-item"><div class="news-ic"><i class="fa-solid fa-music"></i></div><div><b>${esc(L(n.title))}</b>
      <p>${n.startAt ? '<i class="fa-regular fa-clock"></i> ' + esc(new Date(n.startAt).toLocaleString(loc, { weekday: 'short', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })) + ' · ' : ''}${n.place ? '<i class="fa-solid fa-location-dot"></i> ' + esc(n.place) + ' · ' : ''}${esc(n.price ? n.price : d.ev_free)}</p>${upd(n)}</div></div>`).join('')
    : `<div class="empty-box small">${esc(d.today_no_events)}</div>`;
  document.getElementById('roadList').innerHTML = roads.length ? roads.map(n => `<div class="news-item road"><div class="news-ic"><i class="fa-solid fa-road-barrier"></i></div><div><b>${esc(L(n.title))}</b>${n.desc ? `<p>${esc(L(n.desc))}</p>` : ''}${upd(n)}</div></div>`).join('')
    : `<div class="empty-box small"><i class="fa-solid fa-circle-check" style="color:var(--brand)"></i> ${esc(d.today_no_roads)}</div>`;

  // Hazırda açıq məkanlar (iş saatı daxil edilmiş məkanlar)
  const withHours = [];
  CAT_TYPES.forEach(c => (categoryData[c.k + '_' + todayCity] || []).forEach(it => { const s = openState(it.hours); if (s) withHours.push({ c: c.k + '_' + todayCity, it, s }); }));
  const openNow = withHours.filter(x => x.s.open);
  document.getElementById('openList').innerHTML = openNow.length ? `<div class="card-grid">${openNow.slice(0, 12).map(x => cardHTML(x.c, x.it).replace('<div class="ic-foot">', `<div class="open-tag"><i class="fa-solid fa-door-open"></i> ${esc(fmt(d.open_until, { t: x.s.until }))}</div><div class="ic-foot">`)).join('')}</div>`
    : `<div class="empty-box">${esc(withHours.length ? d.today_all_closed : d.today_no_hours)}</div>`;
  updateRouteUI(); updateFavUI();

  // Hava
  try {
    const w = await getWeather(todayCity), adv = weatherAdvice(w), cur = w.current, [icon, kind] = wxOf(cur.weather_code);
    const now = new Date(), hrs = w.hourly.time.map((t, i) => ({ h: new Date(t), t: w.hourly.temperature_2m[i], p: w.hourly.precipitation_probability[i], c: w.hourly.weather_code[i] })).filter(x => x.h >= new Date(now.getTime() - 36e5)).slice(0, 12);
    document.getElementById('wxCard').innerHTML = `<div class="wx-now"><i class="fa-solid ${icon}"></i><div><div class="wx-t">${Math.round(cur.temperature_2m)}°</div><div>${esc(d['wx_' + kind])} · ${esc(fmt(d.wx_feels, { t: Math.round(cur.apparent_temperature) }))}</div>
        <small class="muted">${esc(fmt(d.wx_minmax, { a: Math.round(w.daily.temperature_2m_min[0]), b: Math.round(w.daily.temperature_2m_max[0]) }))} · ${esc(d.wx_wind)} ${Math.round(cur.wind_speed_10m)} km/s</small></div></div>
      <div class="wx-hours">${hrs.map(x => `<div><small>${String(x.h.getHours()).padStart(2, '0')}:00</small><i class="fa-solid ${wxOf(x.c)[0]}"></i><b>${Math.round(x.t)}°</b><small>${x.p || 0}%</small></div>`).join('')}</div>
      <div class="wx-tips">${adv.tips.map(([i, t]) => `<div><i class="fa-solid ${i}"></i> ${esc(t)}</div>`).join('')}</div>
      <small class="news-meta">${esc(d.wx_source)} · ${esc(d.news_updated)}: ${esc(new Date(w.at).toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }))}</small>`;
    renderTip(adv);
  } catch (e) {
    document.getElementById('wxCard').innerHTML = `<p class="muted"><i class="fa-solid fa-cloud"></i> ${esc(d.wx_fail)}</p>`;
    renderTip({ unknown: true });
  }
}

// Günün tövsiyəsi: havaya uyğun məkan
const TIP_PLACES = {
  susa: { indoor: [['landmarks_susa', 'susa-uzeyir-hacibeylinin-ev-muzeyi'], ['landmarks_susa', 'susa-bulbulun-evi'], ['landmarks_susa', 'susa-yuxari-govher-aga-mescidi']], outdoor: [['parks_susa', 'susa-cidir-duzu'], ['landmarks_susa', 'susa-susa-qalasi'], ['landmarks_susa', 'susa-isa-bulagi']] },
  xankendi: { indoor: [['landmarks_xankendi', 'xankendi-medeniyyet-merkezi'], ['landmarks_xankendi', 'xankendi-konqres-merkezi']], outdoor: [['parks_xankendi', 'xankendi-zefer-parki'], ['landmarks_xankendi', 'qirxqiz-dagi']] }
};
function renderTip(adv) {
  const d = T(), indoor = adv.rainy || adv.cold || adv.fog;
  const list = TIP_PLACES[todayCity][indoor ? 'indoor' : 'outdoor'];
  const pick = list[new Date().getDate() % list.length], it = getEntity(pick[0], pick[1]);
  if (!it) { document.getElementById('tipCard').innerHTML = ''; return; }
  document.getElementById('tipCard').innerHTML = `<div class="eyebrow">${esc(d.today_tip)}</div><h3 style="font-size:20px;color:var(--brand-deep)">${esc(L(it.name))}</h3>
    <p class="muted" style="margin:4px 0 12px">${esc(adv.unknown ? d.tip_unknown : indoor ? d.tip_indoor : d.tip_outdoor)}</p>
    <img src="${esc(itemImg(it))}" alt="" style="width:100%;height:190px;object-fit:cover;border-radius:16px" onerror="imgFallback(this,'${pick[0]}','${pick[1]}')">
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><a class="btn btn-primary btn-sm" href="#/place/${pick[0]}/${pick[1]}">${esc(d.a_open)}</a>
    ${STORIES[pick[1]] ? `<button class="btn btn-ghost btn-sm" onclick="openAudio('${pick[0]}','${pick[1]}')"><i class="fa-solid fa-headphones"></i> ${esc(d.au_listen)}</button>` : ''}</div>`;
}

// Ana səhifədəki kiçik "Bu gün" kartları
async function renderTodayTeaser() {
  const box = document.getElementById('todayTeaser'); if (!box) return;
  const d = T();
  const card = (city, w) => `<a class="today-teaser" href="#/today/${city}"><div><small>${esc(d.today_short)}</small><b>${esc(cityName(city))}</b></div>
    ${w ? `<div class="tt-wx"><i class="fa-solid ${wxOf(w.current.weather_code)[0]}"></i> ${Math.round(w.current.temperature_2m)}°</div>` : '<div class="tt-wx"><i class="fa-solid fa-calendar-day"></i></div>'}<i class="fa-solid fa-chevron-right"></i></a>`;
  box.innerHTML = card('susa') + card('xankendi');
  const ws = await Promise.all(['susa', 'xankendi'].map(c => getWeather(c).catch(() => null)));
  if (document.getElementById('todayTeaser')) box.innerHTML = card('susa', ws[0]) + card('xankendi', ws[1]);
}

// Tarixi brauzerin dil dəstəyindən asılı olmadan yaz
function fmtToday() {
  const n = new Date();
  const M = { AZ: ['yanvar','fevral','mart','aprel','may','iyun','iyul','avqust','sentyabr','oktyabr','noyabr','dekabr'], ENG: ['January','February','March','April','May','June','July','August','September','October','November','December'], RU: ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'] };
  const W = { AZ: ['bazar','bazar ertəsi','çərşənbə axşamı','çərşənbə','cümə axşamı','cümə','şənbə'], ENG: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], RU: ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'] };
  const l = M[currentLang] ? currentLang : 'AZ';
  return l === 'ENG' ? `${W[l][n.getDay()]}, ${M[l][n.getMonth()]} ${n.getDate()}` : `${n.getDate()} ${M[l][n.getMonth()]}, ${W[l][n.getDay()]}`;
}
