// Adminin yazdığı məzmun: «Bu gün» xəbərləri, bloq, pop-up kampaniyalar, story-lər
const db = require('../db');
const U = require('../utils');
const { storeImage } = require('./images');

const optTime = (v, name) => U.optNum(v, { min: 0, max: 4102444800000, name }); // 2100-cü ilə qədər
const title = v => { const t = U.tri(v, 300); if (!t.AZ && !t.ENG) U.invalid('Başlıq yazılmalıdır'); return t; };
const needAZ = v => { const t = title(v); if (!t.AZ) U.invalid('AZ başlıq mütləqdir'); return t; };
// Saytda href kimi istifadə olunur, ona görə javascript: və s. qəbul edilmir
function link(v) {
  const s = U.str(v, { max: 300 });
  if (s && !/^(#\/|https?:\/\/)[^\s"'<>\\]*$/i.test(s)) U.invalid('Link #/ və ya https:// ilə başlamalıdır');
  return s;
}

// ---- Xəbərlər ----
function news(b) {
  const expiresAt = Math.floor(U.num(b.expiresAt, { min: 1, max: 4102444800000, name: 'Bitmə vaxtı' }));
  const startAt = optTime(b.startAt, 'Başlama vaxtı');
  if (startAt && startAt >= expiresAt) U.invalid('Bitmə vaxtı başlama vaxtından sonra olmalıdır');
  return {
    cols: { kind: U.oneOf(b.kind, ['event', 'road'], 'kind'), city: U.oneOf(b.city, ['susa', 'xankendi', 'both'], 'city'), expires_at: expiresAt },
    data: { title: needAZ(b.title), desc: U.tri(b.desc, 2000), place: U.str(b.place, { max: 200 }), price: U.str(b.price, { max: 60 }), startAt, source: U.str(b.source, { max: 300, required: true, name: 'Mənbə' }) }
  };
}
const newsObject = r => ({ ...r.data, id: r.id, kind: r.kind, city: r.city, expiresAt: r.expires_at, createdAt: r.created, updatedAt: r.updated });

// ---- Bloq ----
const LETTERS = { ə: 'e', ı: 'i', ö: 'o', ü: 'u', ş: 's', ç: 'c', ğ: 'g' };
const slugify = s => String(s).toLocaleLowerCase('az').replace(/[əıöüşçğ]/g, c => LETTERS[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-$/, '');
function blog(b) {
  const t = title(b.title), body = U.tri(b.body, 60000), date = U.str(b.date, { max: 10 }) || U.todayBaku();
  if (!body.AZ && !body.ENG) U.invalid('Mətn yazılmalıdır');
  if (!U.isDate(date)) U.invalid('Tarix düzgün deyil');
  return {
    cols: { slug: slugify(U.str(b.slug, { max: 200 }) || t.ENG || t.AZ) || 'post', published: b.published === true, date },
    data: { title: t, excerpt: U.tri(b.excerpt, 500), body, cover: storeImage(b.cover), author: U.str(b.author, { max: 100 }), tags: U.list(b.tags, 15).map(x => U.str(x, { max: 40 })).filter(Boolean) }
  };
}
const blogObject = r => ({ ...r.data, id: r.id, slug: r.slug, published: r.published, date: r.date, created: r.created, updated: r.updated });

// ---- Pop-up ----
function popup(b) {
  const start = optTime(b.start, 'Başlama'), end = optTime(b.end, 'Bitmə');
  if (start && end && start >= end) U.invalid('Bitmə tarixi başlamadan sonra olmalıdır');
  return {
    cols: { active: b.active === true },
    data: { title: needAZ(b.title), text: U.tri(b.text, 1000), btn: U.tri(b.btn, 60), link: link(b.link), image: storeImage(b.image), start, end, every: U.oneOf(b.every || 'day', ['day', 'session', 'once'], 'every') }
  };
}
const popupObject = r => ({ ...r.data, id: r.id, active: r.active });

// ---- Story ----
function story(b) {
  const media = U.str(b.media, { max: 6e6, required: true, name: 'Şəkil və ya video' });
  const video = /\.(mp4|webm|mov)(\?[^\s"'<>\\]*)?$/i.test(media);
  if (video && !/^(https?:\/\/|images\/)[^\s"'<>\\]{1,480}$/.test(media)) U.invalid('Video ünvanı düzgün deyil');
  return {
    cols: { active: b.active !== false, sort: Math.trunc(U.num(b.order || 0, { min: -1000, max: 1000, name: 'Sıra' })) },
    data: { group: U.oneOf(b.group || 'custom', ['deals', 'our', 'partners', 'exp', 'transport', 'custom'], 'group'), title: needAZ(b.title), sub: U.tri(b.sub, 200),
      media: video ? media : storeImage(media), mediaType: video ? 'video' : 'image', link: link(b.link) }
  };
}
const storyObject = r => ({ ...r.data, id: r.id, active: r.active, order: r.sort, created: r.created });

const KINDS = {
  news: { table: 'news', prefix: 'n', parse: news, view: newsObject, order: [['updated', false]], updated: true },
  blog: { table: 'blog_posts', prefix: 'bl', parse: blog, view: blogObject, order: [['date', false], ['created', false]], updated: true },
  popups: { table: 'popups', prefix: 'pp', parse: popup, view: popupObject, order: [['created', false]] },
  stories: { table: 'stories', prefix: 'st', parse: story, view: storyObject, order: [['sort', true], ['created', true]] }
};
const select = (k, where = q => q) => db.optional(db.all(() => KINDS[k].order.reduce((q, [c, ascending]) => q.order(c, { ascending }), where(db.from(KINDS[k].table).select('*'))).order('id')), []);
const list = async (k, where) => (await select(k, where)).map(KINDS[k].view);

// Eyni slug və ya eyni anda aktivləşdirilən iki pop-up: unikal indeks bildirir, yenidən cəhd edilir
async function write(k, id, values, attemptWrite) {
  const slug = values.slug;
  for (let i = 0; ; i++) {
    if (k === 'popups' && values.active) await db.run(db.from('popups').update({ active: false }).eq('active', true).neq('id', id));
    try { return await attemptWrite(values); }
    catch (e) {
      if (!db.isDuplicate(e) || i > 4) throw e;
      if (slug) values.slug = `${slug}-${U.uid('').slice(-4)}`;
    }
  }
}
async function create(k, body) {
  const c = KINDS[k], { cols, data } = c.parse(body), now = Date.now(), id = U.uid(c.prefix);
  const row = { id, ...cols, created: now, ...(c.updated ? { updated: now } : {}), data };
  const [saved] = await write(k, id, row, v => db.run(db.from(c.table).insert(v).select('*')));
  return c.view(saved);
}
async function update(k, id, body) {
  const c = KINDS[k];
  const old = (await db.one(db.from(c.table).select('*').eq('id', id))) || U.notFound();
  const { cols, data } = c.parse({ ...c.view(old), ...body });
  const [saved] = await write(k, id, { ...cols, ...(c.updated ? { updated: Date.now() } : {}), data }, v => db.run(db.from(c.table).update(v).eq('id', id).select('*')));
  return saved ? c.view(saved) : U.notFound();
}
async function remove(k, id) {
  const done = await db.run(db.from(KINDS[k].table).delete().eq('id', id).select('id'));
  if (!done.length) U.notFound();
}

// ---- Sayt üçün ----
async function publicNews(city) {
  const rows = await list('news', q => q.gt('expires_at', Date.now()));
  return rows.filter(n => !city || n.city === city || n.city === 'both').sort((a, b) => (a.startAt || a.createdAt) - (b.startAt || b.createdAt));
}
const publicBlog = () => list('blog', q => q.eq('published', true));
async function publicPost(slug) {
  const r = await db.optional(db.one(db.from('blog_posts').select('*').eq('slug', slug).eq('published', true)), null);
  return r ? blogObject(r) : U.notFound();
}
async function publicPopup() {
  const now = Date.now();
  return (await list('popups', q => q.eq('active', true))).find(p => (!p.start || p.start <= now) && (!p.end || p.end >= now)) || null;
}
const publicStories = () => list('stories', q => q.eq('active', true));

module.exports = { kinds: Object.keys(KINDS), list, create, update, remove, publicNews, publicBlog, publicPost, publicPopup, publicStories };
