// Yol yoldaşı: elanlar və qoşulma müraciətləri.
// Əlaqə məlumatı (telefon, e-poçt) yalnız qəbul olunmuş müraciətin iki tərəfinə açılır.
const db = require('../db');
const U = require('../utils');
const { notify } = require('./notify');

const MAX_OPEN = 5;

// Mətndə e-poçt və ya telefon (9+ rəqəm) varsa. Tam tarixlər telefon sayılmır.
function hasContact(text) {
  const s = String(text).replace(/\b\d{1,2}[./-]\d{1,2}[./-]20\d{2}\b|\b20\d{2}-\d{2}-\d{2}\b/g, ' | ');
  return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(s) || /\d(?:[\s().+-]*\d){8,}/.test(s);
}
function openText(v, opts) {
  const s = U.str(v, opts);
  if (hasContact(s)) U.fail(400, 'CONTACT_IN_TEXT', 'Mətndə telefon və ya e-poçt yazmayın: əlaqə məlumatı müraciət qəbul olunandan sonra görünür');
  return s;
}
const phone = v => {
  const s = U.str(v, { max: 30 });
  if (s && !/^\+?[\d\s()-]{9,}$/.test(s)) U.invalid('Telefon düzgün deyil');
  return s;
};
const publicName = u => (u && !hasContact(u.name) ? u.name : 'İstifadəçi');

// Ünvan uzunluğu limitinə görə id-lər hissə-hissə oxunur
async function byIds(table, cols, column, ids) {
  const list = [...new Set(ids)], out = [];
  for (let i = 0; i < list.length; i += 100) out.push(...await db.all(() => db.from(table).select(cols).in(column, list.slice(i, i + 100)).order('id')));
  return out;
}
const usersById = async ids => new Map((await byIds('users', 'id,name,email,phone,blocked', 'id', ids)).map(u => [u.id, u]));
const requestsOf = posts => byIds('buddy_requests', '*', 'post_id', posts.map(p => p.id));

const taken = (p, reqs) => reqs.filter(r => r.post_id === p.id && r.status === 'accepted').length;
const isPast = p => p.date_from < U.todayBaku();
// Açıq görünüş: müəllifin id-si, e-poçtu və telefonu buraya düşmür
function view(p, author, reqs) {
  return {
    id: p.id, city: p.city, fromCity: p.from_city, dateFrom: p.date_from, days: p.days, people: p.people, taken: taken(p, reqs),
    transport: p.transport, budget: p.budget, budgetAmount: p.budget_amount, note: p.note, status: p.status, createdAt: p.created,
    author: { name: publicName(author) }
  };
}
const contactOf = (u, phoneNo) => ({ name: u.name, email: u.email, phone: phoneNo || u.phone || '' });

async function list(user) {
  const posts = await db.all(() => db.from('buddy_posts').select('*').eq('status', 'open').order('created', { ascending: false }).order('id'));
  const active = posts.filter(p => !isPast(p));
  const [reqs, users] = await Promise.all([requestsOf(active), usersById(active.map(p => p.user_id))]);
  return active.filter(p => users.has(p.user_id) && !users.get(p.user_id).blocked).map(p => {
    const my = user && reqs.find(r => r.post_id === p.id && r.user_id === user.id);
    return { ...view(p, users.get(p.user_id), reqs), mine: !!user && p.user_id === user.id, myRequest: my ? my.status : null };
  });
}

async function mine(user) {
  const newest = table => db.all(() => db.from(table).select('*').eq('user_id', user.id).order('created', { ascending: false }).order('id'));
  const [posts, sent] = await Promise.all([newest('buddy_posts'), newest('buddy_requests')]);
  const targets = await byIds('buddy_posts', '*', 'id', sent.map(r => r.post_id));
  const reqs = await requestsOf(posts.concat(targets));
  const users = await usersById(reqs.map(r => r.user_id).concat(targets.map(p => p.user_id)));
  const incoming = p => reqs.filter(r => r.post_id === p.id && users.has(r.user_id) && !users.get(r.user_id).blocked).sort((a, b) => b.created - a.created).map(r => {
    const u = users.get(r.user_id);
    return { id: r.id, name: publicName(u), message: r.message, status: r.status, createdAt: r.created, contact: r.status === 'accepted' ? contactOf(u, r.phone) : null };
  });
  return {
    posts: posts.map(p => ({ ...view(p, user, reqs), past: isPast(p), requests: incoming(p) })),
    requests: sent.map(r => {
      const p = targets.find(x => x.id === r.post_id), u = p && users.get(p.user_id);
      return u && { id: r.id, message: r.message, status: r.status, createdAt: r.created, post: view(p, u, reqs), contact: r.status === 'accepted' ? contactOf(u, p.phone) : null };
    }).filter(Boolean)
  };
}

async function create(user, b) {
  const today = U.todayBaku(), limit = new Date(Date.now() + 366 * 864e5).toISOString().slice(0, 10);
  if (!U.isDate(b.dateFrom) || b.dateFrom < today || b.dateFrom > limit) U.invalid('Başlama tarixi düzgün deyil');
  const whole = (v, max, name) => Math.floor(U.num(v, { min: 1, max, name }));
  const budget = U.oneOf(b.budget, ['low', 'mid', 'any', 'amount'], 'budget');
  const p = {
    id: U.uid('bp'), user_id: user.id,
    city: U.oneOf(b.city, ['susa', 'xankendi', 'both'], 'city'),
    from_city: U.safeName(openText(b.fromCity, { max: 60, required: true, name: 'Çıxış şəhəri' })),
    date_from: b.dateFrom, days: whole(b.days, 30, 'days'), people: whole(b.people, 10, 'people'),
    transport: U.oneOf(b.transport, ['car', 'bus', 'share', 'any'], 'transport'),
    budget, budget_amount: budget === 'amount' ? whole(b.budgetAmount, 100000, 'Büdcə') : null,
    note: openText(b.note, { max: 1000, required: true, name: 'Açıqlama' }),
    phone: phone(b.phone), status: 'open', created: Date.now()
  };
  await checkOpenLimit(user);
  await db.run(db.from('buddy_posts').insert(p));
  return { ...view(p, user, []), mine: true, myRequest: null };
}
async function checkOpenLimit(user) {
  const open = await db.run(db.from('buddy_posts').select('id,date_from').eq('user_id', user.id).eq('status', 'open'));
  if (open.filter(p => !isPast(p)).length >= MAX_OPEN) U.fail(409, 'TOO_MANY', `Eyni anda ən çox ${MAX_OPEN} açıq elan ola bilər`);
}

const findPost = async id => (await db.one(db.from('buddy_posts').select('*').eq('id', id))) || U.notFound();
async function ownPost(user, id) {
  const p = await findPost(id);
  return p.user_id === user.id ? p : U.notFound();
}
async function setStatus(user, id, status) {
  const p = await ownPost(user, id);
  U.oneOf(status, ['open', 'closed'], 'status');
  if (status === 'open' && p.status !== 'open') await checkOpenLimit(user);
  await db.run(db.from('buddy_posts').update({ status }).eq('id', id));
  return { id, status };
}
async function remove(user, id) {
  await ownPost(user, id);
  await db.run(db.from('buddy_posts').delete().eq('id', id)); // müraciətlər foreign key ilə silinir
}

function mustBeJoinable(p, reqs) {
  if (p.status !== 'open' || isPast(p)) U.fail(409, 'NOT_OPEN', 'Elan artıq bağlanıb');
  if (taken(p, reqs) >= p.people) U.fail(409, 'FULL', 'Boş yer qalmayıb');
}
async function join(user, id, b) {
  const p = await findPost(id);
  if (p.user_id === user.id) U.fail(403, 'OWN_POST', 'Bu sizin elanınızdır');
  const owner = (await usersById([p.user_id])).get(p.user_id);
  if (!owner || owner.blocked) U.notFound();
  mustBeJoinable(p, await requestsOf([p]));
  const r = { id: U.uid('br'), post_id: id, user_id: user.id, message: openText(b.message, { max: 500, required: true, name: 'Mesaj' }), phone: phone(b.phone), status: 'pending', created: Date.now() };
  try { await db.run(db.from('buddy_requests').insert(r)); }
  catch (e) { if (db.isDuplicate(e)) U.fail(409, 'ALREADY', 'Bu elana artıq müraciət etmisiniz'); throw e; }
  await notify(owner.email, 'buddy.request', { postId: id, name: publicName(user) });
  return { id: r.id, status: r.status };
}
async function answer(user, reqId, action) {
  const r = (await db.one(db.from('buddy_requests').select('*').eq('id', reqId))) || U.notFound();
  const p = await ownPost(user, r.post_id);
  if (action === 'accept') mustBeJoinable(p, await requestsOf([p]));
  const status = action === 'accept' ? 'accepted' : 'declined';
  const done = await db.run(db.from('buddy_requests').update({ status }).eq('id', reqId).eq('status', 'pending').select('id'));
  if (!done.length) U.fail(409, 'NOT_PENDING', 'Müraciətə artıq cavab verilib');
  const u = (await usersById([r.user_id])).get(r.user_id);
  if (u) await notify(u.email, 'buddy.' + status, { postId: p.id });
  return { id: reqId, status, contact: status === 'accepted' && u ? contactOf(u, r.phone) : null };
}
// Rədd olunmuş müraciət silinmir, yoxsa eyni elana təkrar-təkrar yazmaq olardı
async function withdraw(user, reqId) {
  const done = await db.run(db.from('buddy_requests').delete().eq('id', reqId).eq('user_id', user.id).in('status', ['pending', 'accepted']).select('id'));
  if (!done.length) U.notFound();
}

// ---- Admin (moderasiya) ----
async function adminList() {
  const posts = await db.all(() => db.from('buddy_posts').select('*').order('created', { ascending: false }).order('id'));
  const [reqs, users] = await Promise.all([requestsOf(posts), usersById(posts.map(p => p.user_id))]);
  return posts.map(p => {
    const u = users.get(p.user_id) || {};
    return { ...view(p, u, reqs), author: { name: u.name || '', email: u.email || '' }, past: isPast(p), requestCount: reqs.filter(r => r.post_id === p.id).length };
  });
}
async function adminRemove(id) {
  const p = await findPost(id);
  await db.run(db.from('buddy_posts').delete().eq('id', id));
  const u = (await usersById([p.user_id])).get(p.user_id);
  if (u) await notify(u.email, 'buddy.removed', { postId: id });
}

module.exports = { list, mine, create, setStatus, remove, join, answer, withdraw, adminList, adminRemove, hasContact };
