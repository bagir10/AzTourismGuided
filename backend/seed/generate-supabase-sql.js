// seed/data.json-dan supabase_seed.sql yaradır: npm run supabase:seed-sql
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const data = require('./data.json');

const q = s => "'" + String(s).replace(/'/g, "''") + "'";
const j = v => q(JSON.stringify(v)) + '::jsonb';
const rows = list => list.map(r => '  (' + r.join(', ') + ')').join(',\n');
const NOW = "(extract(epoch from now()) * 1000)::bigint";

const places = Object.entries(data.places).flatMap(([cat, items]) => items.map(({ id, hidden, ...item }) => [q(cat), q(id), hidden ? 'true' : 'false', j(item)]));
const zones = data.zones.map(z => [q(z.id), j(z)]);
const hash = bcrypt.hashSync('demo123', 11);
const biz = data.businesses.map(({ id, type, email, ...b }) => [q(id), q(email), q(hash), q(type), q('approved'), NOW,
  j({ services: [], gallery: [], cover: '', address: '', website: '', contactName: '', lat: null, lng: null, demo: true, ...b })]);
const tours = data.tours.map(({ id, owner, ...t }, i) => [q(id), q(owner), `${NOW} + ${i}`, j({ active: true, demo: true, ...t })]);

// Boş cədvələ yazır ki, adminin sildikləri təkrar işlədəndə qayıtmasın
const whenEmpty = (table, cols, list) => `insert into public.${table} (${cols})
select * from (values
${rows(list)}
) as v(${cols})
where not exists (select 1 from public.${table});
`;

const sql = `-- AzTurizm Guide — ilkin data. Bu fayl avtomatik yaradılıb (npm run supabase:seed-sql), əl ilə dəyişməyin.
-- Əvvəlcə supabase_schema.sql işlədilməlidir. Təkrar işlətmək təhlükəsizdir.
-- ${places.length} məkan, ${zones.length} zona, ${biz.length} demo biznes, ${tours.length} demo tur
begin;

-- ---------------- MƏKANLAR ----------------
${whenEmpty('places', 'cat_key, id, hidden, data', places)}
-- ---------------- TƏHLÜKƏSİZLİK ZONALARI ----------------
${whenEmpty('zones', 'id, data', zones)}
insert into public.settings (key, value) values ('safety', ${j(data.safety)})
on conflict (key) do update set value = excluded.value;

-- ---------------- DEMO ŞİRKƏTLƏR VƏ TURLAR ----------------
-- DİQQƏT: demo hesabların parolu "demo123" hamıya məlumdur.
-- Real istifadədə bu bölməni silin və ya sonra işlədin:
--   delete from public.tours where data ->> 'demo' = 'true';
--   delete from public.businesses where data ->> 'demo' = 'true';
insert into public.businesses (id, email, pass_hash, type, status, created, data) values
${rows(biz)}
on conflict do nothing;

insert into public.tours (id, owner, created, data) values
${rows(tours)}
on conflict do nothing;

commit;

-- ---------------- ADMİN HESABI (ayrıca işlədin) ----------------
-- Parolu faylda saxlamayın. Aşağıdakını SQL Editor-a köçürün, parolu dəyişin və işlədin:
--
-- insert into public.users (id, email, name, pass_hash, role, created)
-- values ('u-admin', 'admin@azturizm.az', 'Admin',
--         extensions.crypt('BURA-GUCLU-PAROL', extensions.gen_salt('bf', 11)), 'admin',
--         (extract(epoch from now()) * 1000)::bigint);
`;

fs.writeFileSync(path.join(__dirname, '..', 'supabase_seed.sql'), sql);
console.log(`supabase_seed.sql: ${places.length} məkan, ${zones.length} zona, ${biz.length} demo biznes, ${tours.length} demo tur`);
