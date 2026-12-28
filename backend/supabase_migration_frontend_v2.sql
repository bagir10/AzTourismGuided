-- =====================================================================
-- AzTurizm Guide — yeni frontend üçün cədvəllər:
--   news, group_trips, group_trip_members, plan_payments, blog_posts, popups, stories,
--   checkins, coin_ledger, coupons
--   + businesses (yeni növlər, qr_token) və reviews (featured) dəyişiklikləri
-- Supabase → SQL Editor-da bütöv işlədin (supabase_schema.sql-dən SONRA).
-- Təkrar işlətmək təhlükəsizdir, mövcud dataya toxunmur.
-- Bu fayl işlədilənə qədər sayt açılır, amma həmin bölmələr boş görünür və oraya yazmaq olmur.
--
-- Vaxtlar Unix millisaniyədir (bigint), günlər "YYYY-MM-DD" (Bakı vaxtı).
-- =====================================================================
begin;

-- ---------------- MÖVCUD CƏDVƏLLƏRƏ ƏLAVƏLƏR ----------------
-- Yeni biznes növləri: host (mini-təcrübə), student (kep tələbə), transport (Vito sürücüsü)
alter table public.businesses drop constraint if exists businesses_type_check;
alter table public.businesses add constraint businesses_type_check
  check (type in ('hotel', 'guesthouse', 'restaurant', 'tour', 'operator', 'host', 'student', 'transport'));
-- Check-in QR kodunun gizli açarı: data-dan kənarda saxlanılır ki, heç bir siyahıya düşməsin
alter table public.businesses add column if not exists qr_token text;

-- Ana səhifədə göstərilən rəylər (admin seçir)
alter table public.reviews add column if not exists featured boolean not null default false;

-- ---------------- «BU GÜN» XƏBƏRLƏRİ ----------------
create table if not exists public.news (
  id          text primary key,
  kind        text not null check (kind in ('event', 'road')),
  city        text not null check (city in ('susa', 'xankendi', 'both')),
  expires_at  bigint not null,
  created     bigint not null,
  updated     bigint not null,
  data        jsonb not null
);

-- ---------------- BİRGƏ SƏYAHƏT ----------------
create table if not exists public.group_trips (
  id         text primary key,
  owner_id   text not null references public.users (id) on delete cascade,
  city       text not null check (city in ('susa', 'xankendi', 'both')),
  date_from  text not null check (date_from ~ '^\d{4}-\d{2}-\d{2}$'),
  date_to    text not null check (date_to >= date_from),
  max        smallint not null check (max between 2 and 3),
  est_cost   numeric(10, 2) check (est_cost >= 0),
  note       text not null default '',
  cancelled  boolean not null default false,
  created    bigint not null
);

-- slot: qrupdakı yer nömrəsi. unique (trip_id, slot) eyni anda gələn müraciətlərdə yer sayının aşılmasının qarşısını alır
create table if not exists public.group_trip_members (
  trip_id    text not null references public.group_trips (id) on delete cascade,
  user_id    text not null references public.users (id) on delete cascade,
  slot       smallint not null check (slot between 1 and 3),
  phone      text not null default '',
  agreed_at  bigint not null, -- xəbərdarlığı qəbul etdiyi vaxt
  primary key (trip_id, user_id),
  unique (trip_id, slot)
);

-- ---------------- ABUNƏ PAKETLƏRİ ----------------
-- Aktiv paket = status 'paid' və until > indi
create table if not exists public.plan_payments (
  id          text primary key,
  user_id     text not null references public.users (id) on delete cascade,
  plan        text not null check (plan in ('plus', 'pro')),
  amount      numeric(10, 2) not null check (amount > 0),
  status      text not null default 'pending' check (status in ('pending', 'paid')),
  session     text not null unique,
  return_url  text not null,
  created     bigint not null,
  paid_at     bigint,
  until       bigint,
  ref         text not null default ''
);

-- ---------------- BLOQ, POP-UP, STORY ----------------
create table if not exists public.blog_posts (
  id         text primary key,
  slug       text not null unique,
  published  boolean not null default false,
  date       text not null default '',
  created    bigint not null,
  updated    bigint not null,
  data       jsonb not null
);

create table if not exists public.popups (
  id       text primary key,
  active   boolean not null default false,
  created  bigint not null,
  data     jsonb not null
);
-- Eyni anda yalnız bir aktiv kampaniya
create unique index if not exists ux_popups_one_active on public.popups (active) where active;

create table if not exists public.stories (
  id       text primary key,
  active   boolean not null default true,
  sort     integer not null default 0,
  created  bigint not null,
  data     jsonb not null
);

-- ---------------- COIN SİSTEMİ ----------------
-- n: istifadəçinin həmin gündəki neçənci check-in-i. İndekslər paralel sorğularda da
-- "eyni məkan gündə bir dəfə" və "gündə ən çox 10" qaydalarını qoruyur
create table if not exists public.checkins (
  id          text primary key,
  user_id     text not null references public.users (id) on delete cascade,
  place_key   text not null,
  place_name  text not null,
  biz_id      text references public.businesses (id) on delete set null,
  at          bigint not null,
  day         text not null,
  n           smallint not null check (n between 1 and 10),
  method      text not null check (method in ('gps', 'photo', 'qr')),
  lat         double precision,
  lng         double precision,
  accuracy    integer,
  dist        integer,
  coins       integer not null check (coins >= 0),
  bonus       text check (bonus in ('streak', 'places')),
  revoked     boolean not null default false
);
create unique index if not exists ux_checkins_place_day on public.checkins (user_id, place_key, day) where not revoked;
create unique index if not exists ux_checkins_day_n     on public.checkins (user_id, day, n) where not revoked;

-- Balans = amount cəmi. n: istifadəçinin yazı nömrəsi; unique olduğu üçün eyni coin iki dəfə xərclənə bilməz
create table if not exists public.coin_ledger (
  id       text primary key,
  user_id  text not null references public.users (id) on delete cascade,
  n        integer not null,
  amount   integer not null check (amount <> 0),
  reason   text not null,
  note     text not null default '',
  at       bigint not null,
  unique (user_id, n)
);

create table if not exists public.coupons (
  code          text primary key,
  user_id       text not null references public.users (id) on delete cascade,
  item_id       text not null,
  scope         text not null check (scope in ('restaurant', 'stay')),
  percent       smallint not null check (percent between 1 and 100),
  created       bigint not null,
  expires       bigint not null,
  used_at       bigint,
  used_by       text references public.businesses (id) on delete set null,
  used_by_name  text not null default ''
);

-- ---------------- İNDEKSLƏR ----------------
create index if not exists ix_news_expires          on public.news (expires_at);
create index if not exists ix_group_trips_dates     on public.group_trips (date_to) where not cancelled;
create index if not exists ix_group_trips_owner     on public.group_trips (owner_id);
create index if not exists ix_group_members_user    on public.group_trip_members (user_id);
create index if not exists ix_plan_payments_user    on public.plan_payments (user_id, until desc);
create index if not exists ix_blog_published        on public.blog_posts (published, date desc);
create index if not exists ix_checkins_at           on public.checkins (at desc);
create index if not exists ix_checkins_biz          on public.checkins (biz_id);
create index if not exists ix_coupons_user          on public.coupons (user_id, created desc);
create index if not exists ix_coupons_used_by       on public.coupons (used_by);
create index if not exists ix_reviews_featured      on public.reviews (created desc) where featured;

-- ---------------- TƏHLÜKƏSİZLİK ----------------
-- Yalnız backend (service_role) oxuyur və yazır; anon / authenticated üçün tam bağlıdır
do $$
declare t text;
begin
  foreach t in array array['news','group_trips','group_trip_members','plan_payments','blog_posts','popups','stories',
                           'checkins','coin_ledger','coupons']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant all on table public.%I to service_role', t);
  end loop;
end $$;

commit;

-- Supabase API yeni cədvəlləri dərhal görsün
notify pgrst, 'reload schema';
