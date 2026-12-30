-- =====================================================================
-- AzTurizm Guide — məkanlar üçün rayon: places.district
-- Supabase → SQL Editor-da bütöv işlədin (supabase_schema.sql-dən SONRA).
-- Təkrar işlətmək təhlükəsizdir: əl ilə yazılmış district dəyərləri dəyişmir.
--
-- Dəyərlər: Şuşa = shusha, Xankəndi = khankendi, qalanları js/regions-data.js-dəki rayon id-ləri
-- (guba, shaki, gabala ...). Sahə boş göndərilsə, cat_key-dən götürülür: hotels_guba → guba.
-- =====================================================================
begin;

alter table public.places add column if not exists district text;

create or replace function public.places_set_district() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(new.district, '') = '' then
    new.district := case split_part(new.cat_key, '_', 2)
      when 'susa' then 'shusha'
      when 'xankendi' then 'khankendi'
      else nullif(split_part(new.cat_key, '_', 2), '')
    end;
  end if;
  return new;
end $$;
revoke all on function public.places_set_district() from public, anon, authenticated;

drop trigger if exists places_district on public.places;
create trigger places_district before insert or update on public.places
  for each row execute function public.places_set_district();

-- Mövcud məkanlar: trigger boş sahəni özü doldurur
update public.places set district = null where coalesce(district, '') = '';

create index if not exists ix_places_district on public.places (district);

commit;

-- Yoxlama: hər rayonda neçə məkan var
select district, count(*) from public.places group by district order by district;
