// npm run seed — Supabase bazasını ilkin məlumatla doldurur və admin hesabını yaradır.
// Təkrar işlədilə bilər: mövcud yazılar dəyişmir. Əvvəlcə supabase_schema.sql işlədilməlidir.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const config = require('../src/config');
const db = require('../src/db');
const data = require('./data.json');

const isEmpty = async (table, col) => !(await db.one(db.from(table).select(col)));
const addNew = async (table, rows, onConflict) => (rows.length
  ? (await db.run(db.from(table).upsert(rows, { onConflict, ignoreDuplicates: true }).select(onConflict.split(',')[0]))).length : 0);

async function seed() {
  const now = Date.now();
  let places = 0, zones = 0, biz = 0, tours = 0;

  // Məkanlar və zonalar yalnız boş bazaya yazılır: silinənlər təkrar seed-dən sonra qayıtmır
  if (await isEmpty('places', 'id')) {
    const rows = Object.entries(data.places).flatMap(([cat_key, items]) => items.map(({ id, hidden, ...item }) => ({ cat_key, id, hidden: !!hidden, data: item })));
    await db.run(db.from('places').insert(rows));
    places = rows.length;
  }
  if (await isEmpty('zones', 'id')) {
    await db.run(db.from('zones').insert(data.zones.map(z => ({ id: z.id, data: z }))));
    zones = data.zones.length;
  }
  await db.run(db.from('settings').upsert({ key: 'safety', value: data.safety }, { onConflict: 'key' }));

  if (config.seedDemo) {
    const hash = bcrypt.hashSync('demo123', 11);
    biz = await addNew('businesses', data.businesses.map(({ id, type, email, ...b }) => ({
      id, email, pass_hash: hash, type, status: 'approved', created: now,
      data: { services: [], gallery: [], cover: '', address: '', website: '', contactName: '', lat: null, lng: null, demo: true, ...b }
    })), 'id');
    tours = await addNew('tours', data.tours.map(({ id, owner, ...t }, i) => ({ id, owner, created: now + i, data: { active: true, demo: true, ...t } })), 'id');
  }
  console.log(`Əlavə edildi: ${places} məkan, ${zones} zona, ${biz} demo biznes, ${tours} demo tur.`);

  const existing = await db.one(db.from('users').select('role').eq('email', config.adminEmail));
  if (existing) {
    if (existing.role !== 'admin') console.warn(`DİQQƏT: ${config.adminEmail} adi istifadəçi kimi mövcuddur, admin rolu verilmədi.`);
    else console.log(`Admin artıq var: ${config.adminEmail}`);
    return;
  }
  const pass = config.adminPassword || crypto.randomBytes(9).toString('base64url');
  if (pass.length < 8) throw new Error('ADMIN_PASSWORD ən azı 8 simvol olmalıdır');
  await db.run(db.from('users').insert({ id: 'u-admin', email: config.adminEmail, name: 'Admin', pass_hash: bcrypt.hashSync(pass, 11), role: 'admin', created: now }));
  console.log(`Admin yaradıldı: ${config.adminEmail}` + (config.adminPassword ? ' (parol .env-dəki ADMIN_PASSWORD)' : `\nParol (bir dəfə göstərilir, yadda saxlayın): ${pass}`));
}

module.exports = seed;
if (require.main === module) seed().catch(e => { console.error(e.message); process.exitCode = 1; });
