// Axtarış sistemləri və sosial şəbəkələr üçün: /blog/:slug (hazır HTML), /sitemap.xml, /robots.txt.
// Sayt hash ilə işləyir (#/blog/slug), botlar isə hash-dən sonrakı hissəni görmür.
const router = require('express').Router();
const config = require('../config');
const { publicBlog, publicPost } = require('../services/content');

const SITE = 'AzTourism Guide';
const url = p => new URL(p, config.publicUrl + '/').href;
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// </script> və HTML şərhi mətnin içindən çıxa bilməsin
const jsonLd = o => JSON.stringify(o).replace(/</g, '\\u003c');
const postUrl = p => url('blog/' + encodeURIComponent(p.slug));

// js/content.js → blogBodyHTML ilə eyni sadə formatlama: boş sətir = abzas, "## " = alt başlıq, **qalın**, [mətn](link)
function bodyHTML(text) {
  return String(text || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(par => {
    const h = esc(par).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|#\/[^)\s]*)\)/g, (m, t, href) => `<a href="${href[0] === '#' ? esc(url('')) + href : href}">${t}</a>`)
      .replace(/\n/g, '<br>');
    return par.startsWith('## ') ? `<h2>${h.slice(3)}</h2>` : `<p>${h}</p>`;
  }).join('\n');
}
// Qısa təsvir yazılmayıbsa, mətnin əvvəli
function description(p, l) {
  const plain = String(p.body[l] || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|^## /gm, '').replace(/\s+/g, ' ').trim();
  return (p.excerpt && p.excerpt[l]) || (plain.length > 160 ? plain.slice(0, 157).replace(/\s+\S*$/, '') + '…' : plain);
}

function page({ lang = 'az', title, head = '', body }) {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
${head}
<link rel="icon" href="${esc(url('images/logo.png'))}">
<style>body{margin:0;font:17px/1.7 system-ui,sans-serif;color:#1c2a17;background:#fff}main{max-width:760px;margin:0 auto;padding:24px 20px 60px}a{color:#4d7c2a}h1{line-height:1.25}img.cover{width:100%;height:auto;border-radius:16px}small{color:#667}</style>
</head>
<body><main>
<p><a href="${esc(url(''))}">${SITE}</a> › <a href="${esc(url('#/blog'))}">Bloq</a></p>
${body}
</main></body>
</html>
`;
}

router.get('/blog/:slug', async (req, res) => {
  let p;
  try { p = await publicPost(req.params.slug); }
  catch (e) {
    if (e.status !== 404) throw e;
    return res.status(404).type('html').send(page({ title: 'Məqalə tapılmadı · ' + SITE, head: '<meta name="robots" content="noindex">', body: '<h1>Məqalə tapılmadı</h1>' }));
  }
  // Məqalə AZ-dadır; AZ mətni yoxdursa ENG (admin ən azı birini yazmalıdır)
  const l = p.body.AZ ? 'AZ' : 'ENG', lang = l === 'AZ' ? 'az' : 'en';
  const title = p.title[l] || p.title.AZ || p.title.ENG, desc = description(p, l), link = postUrl(p), image = url(p.cover || 'images/hero.jpg');
  const ld = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, description: desc, image: [image], inLanguage: lang,
    datePublished: p.date, dateModified: new Date(p.updated).toISOString(), mainEntityOfPage: { '@type': 'WebPage', '@id': link },
    author: p.author ? { '@type': 'Person', name: p.author } : { '@type': 'Organization', name: SITE },
    publisher: { '@type': 'Organization', name: SITE, logo: { '@type': 'ImageObject', url: url('images/logo.png') } },
    ...(p.tags && p.tags.length ? { keywords: p.tags.join(', ') } : {})
  };
  const og = { 'og:type': 'article', 'og:site_name': SITE, 'og:title': title, 'og:description': desc, 'og:image': image, 'og:url': link, 'og:locale': lang === 'az' ? 'az_AZ' : 'en_GB', 'article:published_time': p.date };
  const head = [
    `<meta name="description" content="${esc(desc)}">`, `<link rel="canonical" href="${esc(link)}">`,
    ...Object.entries(og).map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`),
    '<meta name="twitter:card" content="summary_large_image">', `<script type="application/ld+json">${jsonLd(ld)}</script>`
  ].join('\n');
  const body = `<article>
<h1>${esc(title)}</h1>
<p><small><time datetime="${esc(p.date)}">${esc(p.date)}</time>${p.author ? ' · ' + esc(p.author) : ''}</small></p>
${p.cover ? `<img class="cover" src="${esc(image)}" alt="${esc(title)}">` : ''}
${bodyHTML(p.body[l])}
</article>
<p><a href="${esc(url('#/blog/' + encodeURIComponent(p.slug)))}">Saytda aç</a></p>`;
  res.set('Cache-Control', 'public, max-age=300').type('html').send(page({ lang, title: `${title} · ${SITE}`, head, body }));
});

router.get('/sitemap.xml', async (req, res) => {
  const posts = await publicBlog();
  const entries = [`<url><loc>${esc(url(''))}</loc></url>`, ...posts.map(p => `<url><loc>${esc(postUrl(p))}</loc><lastmod>${new Date(p.updated).toISOString()}</lastmod></url>`)];
  res.set('Cache-Control', 'public, max-age=300').type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`);
});

// /v1 bağlanmır: Google saytı açanda məlumat oradan yüklənir
router.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /admin.html\n\nSitemap: ${url('sitemap.xml')}\n`));

module.exports = router;
