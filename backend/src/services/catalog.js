// Məkan, biznes və tur məlumatlarının ortaq oxunması
const fs = require('fs');
const path = require('path');
const config = require('../config');
const db = require('../db');
const { districtOf } = require('../districts');
const { todayBaku, addDays } = require('../utils');
const { LASTMINUTE_MAX_DAYS } = require('../rules');

function bizObject(row, { isPublic = false } = {}) {
  if (!row) return null;
  const b = { ...row.data, id: row.id, type: row.type, status: row.status, email: row.email, created: row.created };
  // Tələbə bileti faylının adı heç vaxt göndərilmir: yalnız olub-olmadığı (admin faylı ayrıca yoldan alır)
  delete b.ticketFile;
  if (row.type === 'student') b.ticket = !!row.data.ticketFile;
  // Sürücünün adı elanda göstərilir
  if (isPublic) { delete b.email; delete b.ticket; if (b.type !== 'transport') delete b.contactName; }
  return b;
}
const approvedBusinesses = () => db.all(() => db.from('businesses').select('*').eq('status', 'approved').order('created').order('id'));
const publicByType = async type => (await approvedBusinesses()).filter(r => r.type === type).map(r => bizObject(r, { isPublic: true }));
const findBusiness = id => db.one(db.from('businesses').select('*').eq('id', id));

function tourObject(row) {
  return row ? { ...row.data, id: row.id, owner: row.owner, created: row.created } : null;
}
const findTour = async id => tourObject(await db.one(db.from('tours').select('*').eq('id', id)));
async function listTours(owner) {
  const rows = await db.all(() => {
    const q = db.from('tours').select('*').order('created').order('id');
    return owner ? q.eq('owner', owner) : q;
  });
  return rows.map(tourObject);
}
async function publicTours() {
  const [biz, tours] = await Promise.all([approvedBusinesses(), listTours()]);
  const ok = new Set(biz.map(b => b.id));
  return tours.filter(t => t.active && (t.owner === 'azturizm' || ok.has(t.owner)));
}

// Şəkil faylı bu serverdədirmi? Yoxdursa sayt boş yerə 404 almır, "Şəkil tezliklə" kartını göstərir.
// Sayt başqa yerdən paylanırsa bilmək olmur, ona görə var sayılır.
function hasImage(src) {
  if (!config.serveFrontend || !/^(\.\/)?images\//.test(src)) return true;
  return fs.existsSync(path.join(config.frontendDir, src));
}
// { "hotels_susa": [ ... ] }
async function placesByCategory({ includeHidden = false, district } = {}) {
  const rows = await db.all(() => {
    const q = db.from('places').select('*').order('seq');
    return includeHidden ? q : q.eq('hidden', false);
  });
  const out = {};
  for (const r of rows) {
    if (district && districtOf(r) !== district) continue;
    const p = { ...r.data, id: r.id, district: districtOf(r) };
    if (r.hidden) p.hidden = true;
    if (!hasImage(p.img || `images/${r.id}-1.jpg`)) p.noPhoto = true;
    // Admin siyahını olduğu kimi görür ki, redaktədə heç nə itməsin
    if (!includeHidden && Array.isArray(p.gallery)) p.gallery = p.gallery.filter(g => hasImage(String(g)));
    (out[r.cat_key] = out[r.cat_key] || []).push(p);
  }
  return out;
}
async function findPlace(catKey, id) {
  const r = await db.one(db.from('places').select('*').eq('cat_key', catKey).eq('id', id).eq('hidden', false));
  return r ? { ...r.data, id: r.id } : null;
}

// Tur başlamağa ən çoxu 3 gün qalmış endirimdə olan qiymət; endirim yoxdursa null
function dealOf(t) {
  const d = t.lastMinute, today = todayBaku();
  if (!d || !d.percent || d.date < today || d.date > addDays(today, LASTMINUTE_MAX_DAYS)) return null;
  return { date: d.date, price: Math.round(t.price * (100 - d.percent) / 100) };
}

module.exports = { dealOf, bizObject, approvedBusinesses, publicByType, findBusiness, tourObject, findTour, listTours, publicTours, placesByCategory, findPlace };
