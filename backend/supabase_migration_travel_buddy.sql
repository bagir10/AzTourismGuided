-- =====================================================================
-- AzTurizm Guide — "Yol yoldaşı" bölməsi: buddy_posts və buddy_requests
-- Supabase → SQL Editor-da bütöv işlədin (supabase_schema.sql-dən SONRA).
-- Təkrar işlətmək təhlükəsizdir, mövcud cədvəllərə və dataya toxunmur.
--
-- Qeyd: trip_requests cədvəli artıq tur şirkətlərinə göndərilən fərdi sorğular
-- üçün istifadə olunur, ona görə burada başqa adlar seçilib.
-- =====================================================================
begin;

-- Elanlar. phone açıq siyahıda heç vaxt göndərilmir (yalnız qəbul olunmuş müraciətdə görünür).
create table if not exists public.buddy_posts (
  id             text primary key,
  user_id        text not null references public.users (id) on delete cascade,
  city           text not null check (city in ('susa', 'xankendi', 'both')),
  from_city      text not null,
  date_from      text not null check (date_from ~ '^\d{4}-\d{2}-\d{2}$'),
  days           smallint not null check (days between 1 and 30),
  people         smallint not null check (people between 1 and 10),
  transport      text not null check (transport in ('car', 'bus', 'share', 'any')),
  budget         text not null check (budget in ('low', 'mid', 'any', 'amount')),
  budget_amount  integer check (budget_amount > 0),
  note           text not null,
  phone          text not null default '',
  status         text not null default 'open' check (status in ('open', 'closed')),
  created        bigint not null,
  check ((budget = 'amount') = (budget_amount is not null))
);

-- "Qoşulmaq istəyirəm" müraciətləri: bir istifadəçi bir elana bir dəfə
create table if not exists public.buddy_requests (
  id        text primary key,
  post_id   text not null references public.buddy_posts (id) on delete cascade,
  user_id   text not null references public.users (id) on delete cascade,
  message   text not null,
  phone     text not null default '',
  status    text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created   bigint not null,
  unique (post_id, user_id)
);

create index if not exists ix_buddy_posts_open    on public.buddy_posts (status, date_from);
create index if not exists ix_buddy_posts_user    on public.buddy_posts (user_id, created desc);
create index if not exists ix_buddy_requests_user on public.buddy_requests (user_id, created desc);

-- Yalnız backend (service_role) oxuyur və yazır; anon / authenticated üçün tam bağlıdır
alter table public.buddy_posts enable row level security;
alter table public.buddy_requests enable row level security;
revoke all on table public.buddy_posts, public.buddy_requests from public, anon, authenticated;
grant all on table public.buddy_posts, public.buddy_requests to service_role;

commit;
