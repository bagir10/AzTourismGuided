// Məkan, biznes və tur məlumatlarının ortaq oxunması
const db = require('../db');

function bizObject(row, { isPublic = false } = {}) {
  if (!row) return null;
  const b = { ...row.data, id: row.id, type: row.type, status: row.status, email: row.email, created: row.created };
  // ticket: tələbə bileti, yalnız adminə görünür. Sürücünün adı isə elanda göstərilir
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

// { "hotels_susa": [ ... ] }
async function placesByCategory({ includeHidden = false } = {}) {
  const rows = await db.all(() => {
    const q = db.from('places').select('*').order('seq');
    return includeHidden ? q : q.eq('hidden', false);
  });
  const out = {};
  for (const r of rows) (out[r.cat_key] = out[r.cat_key] || []).push({ ...r.data, id: r.id, ...(r.hidden ? { hidden: true } : {}) });
  return out;
}
async function findPlace(catKey, id) {
  const r = await db.one(db.from('places').select('*').eq('cat_key', catKey).eq('id', id).eq('hidden', false));
  return r ? { ...r.data, id: r.id } : null;
}

module.exports = { bizObject, approvedBusinesses, publicByType, findBusiness, tourObject, findTour, listTours, publicTours, placesByCategory, findPlace };
