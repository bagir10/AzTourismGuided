// =====================================================================
// NƏQLİYYAT (8 nəfərlik Vitalar) və BLOQ
// =====================================================================

// ---------------- Nəqliyyat ----------------
let trCity = 'all';
const telHref = p => 'tel:' + String(p || '').replace(/[^\d+]/g, '');
const waHref = p => 'https://wa.me/' + String(p || '').replace(/\D/g, '');
function renderTransport(q) {
  const d = T();
  if (q && q.get('city')) trCity = q.get('city');
  const list = allTransport.filter(b => trCity === 'all' || b.city === trCity);
  const cards = list.map(b => `<div class="tr-card">
      <div class="tr-photo">${b.cover ? `<img src="${esc(b.cover)}" alt="${esc(b.vehicle || b.name)}" loading="lazy">` : `<i class="fa-solid fa-van-shuttle"></i>`}
        <span class="tr-seats"><i class="fa-solid fa-user-group"></i> ${esc(b.seats || 8)} ${esc(d.tr_seats)}</span>${b.demo ? `<span class="tr-demo">DEMO</span>` : ''}</div>
      <div class="tr-info"><h3>${esc(b.vehicle || d.tr_vehicle)}</h3><div class="tr-name"><i class="fa-solid fa-id-badge"></i> ${esc(b.contactName || b.name)}</div>
        <p class="tr-route"><i class="fa-solid fa-route"></i> ${esc(L(b.route || {}) || cityName(b.city))}</p>
        ${L(b.desc || {}) ? `<p class="muted" style="font-size:13.5px">${esc(L(b.desc))}</p>` : ''}
        <div class="tr-acts">${b.phone ? `<a class="btn btn-primary btn-sm" href="${telHref(b.phone)}"><i class="fa-solid fa-phone"></i> ${esc(b.phone)}</a>` : ''}
          ${(b.whatsapp || b.phone) ? `<a class="btn btn-ghost btn-sm tr-wa" target="_blank" rel="noopener" href="${waHref(b.whatsapp || b.phone)}"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>` : ''}</div></div></div>`).join('');
  document.getElementById('transportBody').innerHTML = `
    <div class="chips" style="margin-bottom:22px">${[['all', d.city_all], ['susa', d.city_susa], ['xankendi', d.city_xankendi]].map(([k, t]) => `<button class="chip ${trCity === k ? 'on' : ''}" onclick="trCity='${k}'; renderTransport()">${esc(t)}</button>`).join('')}</div>
    ${list.some(b => b.demo) ? `<div class="demo-note" style="margin-bottom:18px"><i class="fa-solid fa-flask"></i> ${esc(d.tr_demo)}</div>` : ''}
    <div class="tr-grid">${cards || `<div class="empty-box" style="grid-column:1/-1">${esc(d.tr_none)}</div>`}</div>
    <div class="cta-band" style="margin-top:40px"><div><h2>${esc(d.tr_join_t)}</h2><p>${esc(d.tr_join_d)}</p></div><div class="btns"><a class="btn btn-light" href="biznes.html#register-transport">${esc(d.tr_join)}</a></div></div>`;
}

// ---------------- Bloq ----------------
let blogCache = null, blogTag = '';
async function loadBlog(force) { if (!blogCache || force) { try { blogCache = await API.publicBlog(); } catch (e) { blogCache = []; } } return blogCache; }
const fmtDate = s => { if (!s) return ''; const dt = new Date(s + (s.length === 10 ? 'T12:00:00' : '')); return dt.toLocaleDateString({ AZ: 'az-AZ', ENG: 'en-GB', RU: 'ru-RU' }[currentLang], { day: 'numeric', month: 'long', year: 'numeric' }); };
function blogCard(p) {
  return `<a class="blog-card" href="#/blog/${esc(p.slug)}"><div class="blog-img" style="background-image:url('${esc(p.cover || 'images/hero.jpg')}')"></div>
    <div class="blog-txt"><small>${esc(fmtDate(p.date))}${p.author ? ' · ' + esc(p.author) : ''}</small><h3>${esc(L(p.title))}</h3><p>${esc(L(p.excerpt || {}))}</p>
    ${(p.tags || []).length ? `<div class="blog-tags">${p.tags.slice(0, 3).map(t => `<span>#${esc(t)}</span>`).join('')}</div>` : ''}</div></a>`;
}
async function renderBlog() {
  const d = T(), posts = await loadBlog(true);
  setSeo(d.blog_title + ' · AzTourism Guide', d.blog_desc);
  const tags = [...new Set(posts.flatMap(p => p.tags || []))];
  const list = posts.filter(p => !blogTag || (p.tags || []).includes(blogTag));
  document.getElementById('blogBody').innerHTML = (tags.length ? `<div class="chips" style="margin-bottom:22px"><button class="chip ${!blogTag ? 'on' : ''}" onclick="blogTag=''; renderBlog()">${esc(d.all_places)}</button>${tags.map(t => `<button class="chip ${blogTag === t ? 'on' : ''}" onclick="blogTag='${esc(t)}'; renderBlog()">#${esc(t)}</button>`).join('')}</div>` : '') +
    (list.length ? `<div class="blog-grid">${list.map(blogCard).join('')}</div>` : `<div class="empty-box"><i class="fa-solid fa-pen-nib"></i> ${esc(d.blog_none)}</div>`);
}
// Sadə formatlama: boş sətir = yeni abzas, "## " = alt başlıq, **qalın**, [mətn](link)
function blogBodyHTML(txt) {
  return String(txt || '').split(/\n\s*\n/).map(par => {
    let h = esc(par.trim());
    if (!h) return '';
    h = h.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|#\/[^)\s]*)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');
    if (/^## /.test(par.trim())) return `<h2>${h.replace(/^## /, '')}</h2>`;
    return `<p>${h}</p>`;
  }).join('');
}
async function renderBlogPost(slug) {
  const d = T(), posts = await loadBlog(), p = posts.find(x => x.slug === slug);
  const box = document.getElementById('blogPostBody');
  if (!p) { box.innerHTML = `<div class="empty-box">${esc(d.blog_404)}</div><a class="btn btn-ghost" href="#/blog">← ${esc(d.blog_title)}</a>`; return; }
  setSeo(L(p.title) + ' · AzTourism Guide', L(p.excerpt || {}) || L(p.title), p.cover, {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: L(p.title), datePublished: p.date, author: { '@type': 'Person', name: p.author || 'AzTourism Guide' }, image: p.cover || undefined, description: L(p.excerpt || {}) });
  const more = posts.filter(x => x !== p).slice(0, 3);
  box.innerHTML = `<a class="back-link" href="#/blog"><i class="fa-solid fa-arrow-left"></i> ${esc(d.blog_title)}</a>
    <article class="blog-post"><small class="muted">${esc(fmtDate(p.date))}${p.author ? ' · ' + esc(p.author) : ''}</small><h1>${esc(L(p.title))}</h1>
      ${p.cover ? `<img class="blog-cover" src="${esc(p.cover)}" alt="${esc(L(p.title))}">` : ''}
      <div class="blog-content">${blogBodyHTML(L(p.body || {}))}</div>
      ${(p.tags || []).length ? `<div class="blog-tags">${p.tags.map(t => `<span>#${esc(t)}</span>`).join('')}</div>` : ''}</article>
    ${more.length ? `<h2 class="section-title" style="margin-top:50px">${esc(d.blog_more)}</h2><div class="blog-grid">${more.map(blogCard).join('')}</div>` : ''}`;
}
async function renderBlogTeaser() {
  const sec = document.getElementById('blogTeaserSec'); if (!sec) return;
  const posts = await loadBlog(true);
  // Ana səhifədə bloq həmişə görünür; məqalə yoxdursa qısa bildiriş
  sec.style.display = '';
  document.getElementById('blogTeaser').innerHTML = posts.length ? posts.slice(0, 3).map(blogCard).join('')
    : `<div class="empty-box" style="grid-column:1/-1"><i class="fa-solid fa-pen-nib"></i> ${esc(T().blog_none)}</div>`;
}
// SEO: səhifə başlığı, təsvir, sosial şəbəkə kartı və strukturlaşdırılmış data
const SEO_DEFAULT = { title: document.title, desc: (document.querySelector('meta[name="description"]') || {}).content || '' };
function setMeta(attr, key, val) {
  let m = document.querySelector(`meta[${attr}="${key}"]`);
  if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.appendChild(m); }
  m.setAttribute('content', val || '');
}
function setSeo(title, desc, image, jsonld) {
  document.title = title || SEO_DEFAULT.title;
  setMeta('name', 'description', desc || SEO_DEFAULT.desc);
  setMeta('property', 'og:title', title || SEO_DEFAULT.title); setMeta('property', 'og:description', desc || SEO_DEFAULT.desc);
  if (image) setMeta('property', 'og:image', image);
  let s = document.getElementById('ldjson');
  if (jsonld) { if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ldjson'; document.head.appendChild(s); } s.textContent = JSON.stringify(jsonld); }
  else if (s) s.remove();
}
function resetSeo() { setSeo(SEO_DEFAULT.title, SEO_DEFAULT.desc); }
