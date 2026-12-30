// Testlər üçün: supabase-js sorğu qurucusunun istifadə etdiyimiz hissəsi, yaddaşdakı PostgreSQL (PGlite) üzərində.
// Sxem supabase_schema.sql və miqrasiya faylından götürülür, ona görə məhdudiyyətlər və foreign key-lər realdır.
const fs = require('fs');
const path = require('path');

const column = c => {
  const [name, key] = c.split('->>');
  if (!/^\w+$/.test(name) || (key && !/^\w+$/.test(key))) throw new Error('Sütun adı: ' + c);
  return key ? `"${name}" ->> '${key}'` : `"${name}"`;
};
const columns = c => (c === '*' ? '*' : c.split(',').map(column).join(', '));
const value = v => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v);

class Query {
  constructor(pg, table) { this.pg = pg; this.table = table; this.filters = []; this.orders = []; this.action = 'select'; this.cols = '*'; }
  select(cols = '*') { this.cols = cols; if (this.action !== 'select') this.returning = true; return this; }
  insert(rows) { this.action = 'insert'; this.rows = [].concat(rows); return this; }
  upsert(rows, opts = {}) { this.insert(rows); this.conflict = opts; return this; }
  update(values) { this.action = 'update'; this.values = values; return this; }
  delete() { this.action = 'delete'; return this; }
  filter(col, op, v) { this.filters.push([col, op, v]); return this; }
  eq(c, v) { return this.filter(c, '=', v); }
  neq(c, v) { return this.filter(c, '<>', v); }
  lt(c, v) { return this.filter(c, '<', v); }
  gt(c, v) { return this.filter(c, '>', v); }
  gte(c, v) { return this.filter(c, '>=', v); }
  is(c, v) { if (v !== null) throw new Error('is: yalnız null'); return this.filter(c, 'is null'); }
  in(c, v) { return this.filter(c, 'in', v); }
  order(c, { ascending = true } = {}) { this.orders.push(`${column(c)} ${ascending ? 'asc' : 'desc'}`); return this; }
  range(a, b) { this.offset = a; this.count = b - a + 1; return this; }
  limit(n) { this.count = n; return this; }
  maybeSingle() { this.single = true; return this; }

  sql() {
    const params = [];
    const p = v => `$${params.push(value(v))}`;
    const where = () => (this.filters.length ? ' where ' + this.filters.map(([c, op, v]) => {
      if (op === 'is null') return `${column(c)} is null`;
      if (op === 'in') return `${column(c)} in (${v.map(p).join(', ')})`;
      return `${column(c)} ${op} ${p(v)}`;
    }).join(' and ') : '');
    const table = `public."${this.table}"`;
    const returning = this.returning ? ` returning ${columns(this.cols)}` : '';
    let sql;
    if (this.action === 'select') {
      sql = `select ${columns(this.cols)} from ${table}${where()}`;
      if (this.orders.length) sql += ' order by ' + this.orders.join(', ');
      if (this.count !== undefined) sql += ` limit ${this.count}`;
      if (this.offset) sql += ` offset ${this.offset}`;
    } else if (this.action === 'insert') {
      const keys = Object.keys(this.rows[0]);
      sql = `insert into ${table} (${keys.map(column)}) values ${this.rows.map(r => `(${keys.map(k => p(r[k]))})`)}`;
      if (this.conflict) {
        const target = this.conflict.onConflict.split(',');
        const rest = keys.filter(k => !target.includes(k));
        sql += ` on conflict (${target.map(column)}) do ` + (this.conflict.ignoreDuplicates ? 'nothing' : `update set ${rest.map(k => `${column(k)} = excluded.${column(k)}`)}`);
      }
      sql += returning;
    } else if (this.action === 'update') {
      sql = `update ${table} set ${Object.entries(this.values).map(([k, v]) => `${column(k)} = ${p(v)}`)}${where()}${returning}`;
    } else {
      if (!this.filters.length) throw new Error('Filtrsiz delete'); // Supabase-də də qadağandır
      sql = `delete from ${table}${where()}${returning}`;
    }
    return { sql, params };
  }

  async execute() {
    try {
      const { sql, params } = this.sql();
      const res = await this.pg.query(sql, params);
      const rows = this.action === 'select' || this.returning ? res.rows : null;
      return { data: this.single ? rows[0] || null : rows, error: null };
    } catch (e) { return { data: null, error: { code: e.code, message: e.message } }; }
  }
  then(resolve, reject) { return this.execute().then(resolve, reject); }
}

module.exports = async function fakeSupabase() {
  const { PGlite } = await import('@electric-sql/pglite');
  const pg = new PGlite();
  await pg.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  // Miqrasiyalar iki dəfə işlədilir: təkrar işlətmək təhlükəsiz olmalıdır
  const migrations = ['supabase_migration_travel_buddy.sql', 'supabase_migration_today.sql', 'supabase_migration_frontend_v2.sql', 'supabase_migration_districts.sql'];
  for (const f of ['supabase_schema.sql', ...migrations, ...migrations]) await pg.exec(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
  // Supabase Auth təqlidi: users[token] = Auth istifadəçisi
  const users = {}, deleted = [];
  const byId = id => Object.values(users).filter(u => u.id === id);
  const auth = {
    users, deleted,
    getUser: async token => (users[token] ? { data: { user: users[token] }, error: null } : { data: { user: null }, error: { message: 'invalid' } }),
    admin: {
      updateUserById: async (id, patch) => { byId(id).forEach(u => { u.app_metadata = { ...u.app_metadata, ...patch.app_metadata }; }); return { error: null }; },
      deleteUser: async id => { deleted.push(id); return { error: null }; }
    }
  };
  return { pg, auth, from: table => new Query(pg, table) };
};
