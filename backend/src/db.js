// Supabase (PostgreSQL) bağlantısı. Sxem: supabase_schema.sql
// SUPABASE_SECRET_KEY RLS-dən keçir, ona görə yalnız serverdə qalmalıdır.
const { createClient } = require('@supabase/supabase-js');
const config = require('./config');

let client = null;
function getClient() {
  if (!client) {
    if (!config.supabaseUrl || !config.supabaseKey) throw new Error('.env-də SUPABASE_URL və SUPABASE_SECRET_KEY yazılmalıdır');
    client = createClient(config.supabaseUrl, config.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}

class DbError extends Error {
  constructor(error) { super('Baza xətası: ' + (error.message || error.code)); this.dbCode = error.code; }
}

const from = table => getClient().from(table);
// Sorğunu icra edir, xəta varsa atır
async function run(query) {
  const { data, error } = await query;
  if (error) throw new DbError(error);
  return data;
}
// Tək sətir və ya null
const one = query => run(query.limit(1).maybeSingle());
// Bütün sətirlər: Supabase bir sorğuda ən çox 1000 sətir qaytarır, ona görə səhifələnir
async function all(build) {
  const out = [];
  for (let i = 0; ; i += 1000) {
    const page = await run(build().range(i, i + 999));
    out.push(...page);
    if (page.length < 1000) return out;
  }
}
const isDuplicate = e => !!e && e.dbCode === '23505';
// Cədvəl və ya sütun yoxdur: miqrasiya faylı hələ Supabase-də işlədilməyib
const isMissing = e => !!e && ['42P01', '42703', 'PGRST204', 'PGRST205'].includes(e.dbCode);
let warned = false;
// Oxuma sorğusu: miqrasiya işlədilməyibsə sayt dayanmır, bölmə boş qalır
async function optional(promise, fallback) {
  try { return await promise; }
  catch (e) {
    if (!isMissing(e)) throw e;
    if (!warned) { warned = true; console.warn('DİQQƏT: Supabase-də backend/supabase_migration_frontend_v2.sql işlədilməyib:', e.message); }
    return fallback;
  }
}
// Siyahı uzun olanda sorğu ünvanı limiti aşmasın deyə hissə-hissə oxunur
async function byIds(table, column, ids, cols = '*') {
  const uniq = [...new Set(ids)], out = [];
  for (let i = 0; i < uniq.length; i += 100) out.push(...await all(() => from(table).select(cols).in(column, uniq.slice(i, i + 100)).order(column)));
  return out;
}

// jsonb sənədini təhlükəsiz dəyişmək: başqa sorğu araya girib yazıbsa, yenidən oxuyub təkrarlayır
async function mutate(table, id, fn) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await one(from(table).select('data').eq('id', id));
    if (!row) return null;
    const doc = row.data, rev = doc.rev;
    await fn(doc);
    doc.rev = (rev || 0) + 1;
    const query = from(table).update({ data: doc }).eq('id', id);
    const done = await run((rev === undefined ? query.is('data->>rev', null) : query.eq('data->>rev', String(rev))).select('id'));
    if (done.length) return doc;
  }
  throw new DbError({ message: `${table}/${id}: eyni anda çox dəyişiklik` });
}

// Supabase Auth (Google girişi)
const auth = () => getClient().auth;

// Yalnız testlər üçün: saxta klient
const useClient = c => { client = c; };

module.exports = { auth, from, run, one, all, mutate, isDuplicate, isMissing, optional, byIds, useClient };
