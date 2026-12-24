-- =====================================================================
-- AzTurizm Guide — "Bu gün" bölməsi: daily_events və road_alerts
-- Supabase → SQL Editor-da bütöv işlədin (supabase_schema.sql-dən SONRA).
-- Təkrar işlətmək təhlükəsizdir, mövcud cədvəllərə və dataya toxunmur.
--
-- title / description üç dildədir: {"AZ": "...", "ENG": "...", "RU": "..."}.
-- Vaxtı keçmiş sətirləri (expires_at < now) server sayta göndərmir; admin paneldən silinir.
-- Məkanların iş saatı üçün miqrasiya lazım deyil: places.data içində "hours" kimi saxlanılır.
-- =====================================================================
begin;

create table if not exists public.daily_events (
  id          text primary key,
  city        text not null check (city in ('susa', 'xankendi', 'both')),
  title       jsonb not null check (coalesce(title ->> 'AZ', '') <> ''),
  type        text not null check (type in ('concert', 'exhibition', 'festival', 'other')),
  starts_at   timestamptz not null,
  venue       text not null default '',
  price       numeric(8, 2) check (price >= 0), -- AZN; 0 = pulsuz, null = göstərilməyib
  source      text not null check (source <> ''),
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (expires_at > starts_at)
);

create table if not exists public.road_alerts (
  id           text primary key,
  city         text not null check (city in ('susa', 'xankendi', 'both')),
  title        jsonb not null check (coalesce(title ->> 'AZ', '') <> ''),
  type         text not null check (type in ('repair', 'closed', 'fog', 'ice')), -- təmir, bağlı yol, duman, buzlanma
  description  jsonb not null default '{}',
  source       text not null check (source <> ''),
  expires_at   timestamptz not null,
  updated_at   timestamptz not null default now()
);

create index if not exists ix_daily_events_expires on public.daily_events (expires_at);
create index if not exists ix_road_alerts_expires  on public.road_alerts (expires_at);

-- Yalnız backend (service_role) oxuyur və yazır; anon / authenticated üçün tam bağlıdır
alter table public.daily_events enable row level security;
alter table public.road_alerts enable row level security;
revoke all on table public.daily_events, public.road_alerts from public, anon, authenticated;
grant all on table public.daily_events, public.road_alerts to service_role;

commit;
