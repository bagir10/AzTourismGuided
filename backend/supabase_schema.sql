-- =====================================================================
-- AzTurizm Guide — Supabase (PostgreSQL) sxemi + RLS
-- Supabase → SQL Editor-da bütöv işlədin. Təkrar işlətmək təhlükəsizdir
-- (mövcud cədvəllər dəyişdirilmir, siyasətlər yenidən yaradılır).
--
-- Vaxtlar Unix millisaniyədir (bigint): frontend və backend bu formatı işlədir.
-- "seq" sütunları yazılma sırasını saxlayır.
-- =====================================================================
begin;

-- ---------------- CƏDVƏLLƏR ----------------
create table if not exists public.users (
  id          text primary key,
  email       text not null unique check (email = lower(email)),
  name        text not null,
  phone       text not null default '',
  pass_hash   text not null,
  role        text not null default 'user' check (role in ('user', 'admin', 'venue_owner')),
  blocked     boolean not null default false,
  created     bigint not null,
  last_login  bigint
);

create table if not exists public.businesses (
  id            text primary key,
  email         text not null unique check (email = lower(email)),
  pass_hash     text not null,
  type          text not null check (type in ('hotel', 'guesthouse', 'restaurant', 'tour', 'operator')),
  status        text not null check (status in ('pending', 'approved', 'rejected', 'blocked')),
  created       bigint not null,
  last_assigned bigint not null default 0,
  data          jsonb not null
);

-- subject: kind='user' olanda users.id, kind='biz' olanda businesses.id
create table if not exists public.sessions (
  token_hash  text primary key,
  kind        text not null check (kind in ('user', 'biz')),
  subject     text not null,
  expires     bigint not null,
  user_id     text generated always as (case when kind = 'user' then subject end) stored references public.users (id) on delete cascade,
  biz_id      text generated always as (case when kind = 'biz' then subject end) stored references public.businesses (id) on delete cascade
);

-- owner: 'azturizm' və ya biznes id-si
create table if not exists public.tours (
  id       text primary key,
  owner    text not null,
  created  bigint not null,
  data     jsonb not null,
  biz_id   text generated always as (nullif(owner, 'azturizm')) stored references public.businesses (id) on delete cascade
);

create table if not exists public.places (
  cat_key  text not null,
  id       text not null,
  hidden   boolean not null default false,
  data     jsonb not null,
  seq      bigint generated always as identity,
  primary key (cat_key, id)
);

-- İstifadəçi və ya biznes silinsə də rezerv tarixçəsi qalır (on delete set null)
create table if not exists public.bookings (
  id           text primary key,
  user_id      text references public.users (id) on delete set null,
  biz_id       text references public.businesses (id) on delete set null,
  status       text not null check (status in ('pending', 'confirmed', 'paid', 'completed', 'rejected', 'cancelled')),
  created      bigint not null,
  pay_session  jsonb,
  data         jsonb not null,
  seq          bigint generated always as identity
);

create table if not exists public.trip_requests (
  id       text primary key,
  user_id  text references public.users (id) on delete set null,
  created  bigint not null,
  data     jsonb not null,
  seq      bigint generated always as identity
);

create table if not exists public.tickets (
  id       text primary key,
  user_id  text references public.users (id) on delete set null,
  created  bigint not null,
  data     jsonb not null,
  seq      bigint generated always as identity
);

create table if not exists public.chats (
  id       text primary key,
  user_id  text references public.users (id) on delete set null,
  started  bigint not null,
  data     jsonb not null
);

create table if not exists public.zones (
  id    text primary key,
  data  jsonb not null,
  seq   bigint generated always as identity
);

create table if not exists public.favorites (
  user_id  text not null references public.users (id) on delete cascade,
  key      text not null,
  created  bigint not null,
  seq      bigint generated always as identity,
  primary key (user_id, key)
);

-- (cat_key, place_id) üçün foreign key yoxdur: rəy places-dəki məkana da, biznesə də yazıla bilər
create table if not exists public.reviews (
  id        text primary key,
  cat_key   text not null,
  place_id  text not null,
  user_id   text not null references public.users (id) on delete cascade,
  name      text not null,
  rating    smallint not null check (rating between 1 and 5),
  text      text not null,
  created   bigint not null,
  seq       bigint generated always as identity
);

create table if not exists public.subscriptions (
  email    text primary key,
  lang     text not null check (lang in ('AZ', 'ENG', 'RU')),
  token    text not null unique,
  created  bigint not null
);

create table if not exists public.sos_reports (
  id       text primary key,
  created  bigint not null,
  status   text not null check (status in ('open', 'closed')),
  data     jsonb not null
);

create table if not exists public.notifications (
  id       bigint generated always as identity primary key,
  created  bigint not null,
  data     jsonb not null
);

create table if not exists public.settings (
  key    text primary key,
  value  jsonb not null
);

-- ---------------- İNDEKSLƏR ----------------
create index if not exists ix_sessions_user      on public.sessions (user_id);
create index if not exists ix_sessions_biz       on public.sessions (biz_id);
create index if not exists ix_sessions_expires   on public.sessions (expires);
create index if not exists ix_businesses_status  on public.businesses (status, type);
create index if not exists ix_tours_owner        on public.tours (owner, created);
create index if not exists ix_tours_biz          on public.tours (biz_id);
create index if not exists ix_places_id          on public.places (id);
create index if not exists ix_bookings_user      on public.bookings (user_id, created desc);
create index if not exists ix_bookings_biz       on public.bookings (biz_id, created desc);
create index if not exists ix_bookings_status    on public.bookings (status, created desc);
create index if not exists ix_bookings_pay       on public.bookings ((pay_session ->> 'session')) where pay_session is not null;
create index if not exists ix_trips_user         on public.trip_requests (user_id, created desc);
create index if not exists ix_tickets_user       on public.tickets (user_id, created desc);
create index if not exists ix_chats_user         on public.chats (user_id);
create index if not exists ix_chats_started      on public.chats (started desc);
create index if not exists ix_reviews_place      on public.reviews (cat_key, place_id, created desc);
create index if not exists ix_reviews_user       on public.reviews (user_id);
create index if not exists ix_sos_created        on public.sos_reports (created desc);

-- ---------------- TƏHLÜKƏSİZLİK ----------------
-- Model: sayt Supabase-ə birbaşa qoşulmur, hər şey Express backend-dən keçir.
-- Backend "postgres" bağlantısı (və ya service_role) ilə işləyir və RLS-dən keçir.
-- anon / authenticated açarları yalnız açıq məzmunu OXUYA bilər, heç nə yaza bilməz.
do $$
declare t text;
begin
  foreach t in array array['users','businesses','sessions','tours','places','bookings','trip_requests','tickets','chats',
                           'zones','favorites','reviews','subscriptions','sos_reports','notifications','settings']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
    execute format('grant all on table public.%I to service_role', t);
  end loop;
end $$;

-- Tur siyasəti üçün: biznes təsdiqlənibmi (anon businesses cədvəlini oxuya bilmir)
create schema if not exists private;
create or replace function private.business_approved(biz text)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.businesses b where b.id = biz and b.status = 'approved') $$;
revoke all on function private.business_approved(text) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.business_approved(text) to anon, authenticated;

grant select on public.places, public.zones, public.tours, public.settings to anon, authenticated;
-- Rəylərdə user_id açıq deyil (sütun səviyyəsində icazə)
grant select (id, cat_key, place_id, name, rating, text, created, seq) on public.reviews to anon, authenticated;

drop policy if exists "public read visible places" on public.places;
create policy "public read visible places" on public.places for select to anon, authenticated using (not hidden);

drop policy if exists "public read zones" on public.zones;
create policy "public read zones" on public.zones for select to anon, authenticated using (true);

drop policy if exists "public read active tours" on public.tours;
create policy "public read active tours" on public.tours for select to anon, authenticated
  using (data ->> 'active' = 'true' and (owner = 'azturizm' or private.business_approved(owner)));

drop policy if exists "public read reviews" on public.reviews;
create policy "public read reviews" on public.reviews for select to anon, authenticated using (true);

drop policy if exists "public read safety settings" on public.settings;
create policy "public read safety settings" on public.settings for select to anon, authenticated using (key = 'safety');

-- Qalan cədvəllərdə (users, businesses, sessions, bookings, ...) siyasət yoxdur:
-- RLS açıq olduğu üçün anon / authenticated üçün tam bağlıdır.

commit;
