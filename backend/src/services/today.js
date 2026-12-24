// "Bu gün" bölməsi: tədbirlər (daily_events) və yol xəbərləri (road_alerts).
// Sayta yalnız vaxtı keçməmiş yazılar gedir, admin hamısını görür.
const db = require('../db');
const U = require('../utils');

const CITIES = ['susa', 'xankendi', 'both'];
const iso = v => (v ? new Date(v).toISOString() : null);

// Saat qurşağı mütləqdir: "2026-12-24T18:00:00+04:00" və ya "...Z"
function when(v, name) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(v) || Number.isNaN(Date.parse(v))) U.invalid(`${name} düzgün deyil`);
  return iso(v);
}
function common(b, types) {
  const title = U.tri(b.title, 200);
  if (!title.AZ) U.invalid('AZ başlığı mütləqdir');
  return {
    city: U.oneOf(b.city, CITIES, 'city'), type: U.oneOf(b.type, types, 'type'), title,
    source: U.str(b.source, { max: 300, required: true, name: 'Mənbə' }), expires_at: when(b.expiresAt, 'Bitmə vaxtı'), updated_at: iso(Date.now())
  };
}

const KINDS = {
  events: {
    table: 'daily_events', prefix: 'ev', order: 'starts_at', ascending: true,
    row(b) {
      const r = { ...common(b, ['concert', 'exhibition', 'festival', 'other']), starts_at: when(b.startsAt, 'Başlama vaxtı'), venue: U.str(b.venue, { max: 200 }), price: U.optNum(b.price, { max: 100000, name: 'Qiymət' }) };
      if (r.expires_at <= r.starts_at) U.invalid('Bitmə vaxtı başlamadan sonra olmalıdır');
      return r;
    },
    view: r => ({ startsAt: iso(r.starts_at), venue: r.venue, price: r.price === null ? null : Number(r.price), createdAt: iso(r.created_at) })
  },
  'road-alerts': {
    table: 'road_alerts', prefix: 'ra', order: 'updated_at', ascending: false,
    row: b => ({ ...common(b, ['repair', 'closed', 'fog', 'ice']), description: U.tri(b.desc, 1000) }),
    view: r => ({ desc: r.description })
  }
};
const view = (k, r) => ({ id: r.id, city: r.city, type: r.type, title: r.title, source: r.source, expiresAt: iso(r.expires_at), updatedAt: iso(r.updated_at), ...k.view(r) });
const read = async (k, filter = q => q) => (await db.all(() => filter(db.from(k.table).select('*')).order(k.order, { ascending: k.ascending }).order('id'))).map(r => view(k, r));

async function current() {
  const now = iso(Date.now()), active = q => q.gt('expires_at', now);
  const [events, alerts] = await Promise.all([read(KINDS.events, active), read(KINDS['road-alerts'], active)]);
  return { events, alerts };
}
const adminList = kind => read(KINDS[kind]);
async function create(kind, b) {
  const k = KINDS[kind];
  const [r] = await db.run(db.from(k.table).insert({ id: U.uid(k.prefix), ...k.row(b) }).select('*'));
  return view(k, r);
}
async function update(kind, id, b) {
  const k = KINDS[kind];
  const [r] = await db.run(db.from(k.table).update(k.row(b)).eq('id', id).select('*'));
  return r ? view(k, r) : U.notFound();
}
const remove = (kind, id) => db.run(db.from(KINDS[kind].table).delete().eq('id', id));
async function removeExpired(kind) {
  return { deleted: (await db.run(db.from(KINDS[kind].table).delete().lt('expires_at', iso(Date.now())).select('id'))).length };
}

module.exports = { kinds: Object.keys(KINDS), current, adminList, create, update, remove, removeExpired };
