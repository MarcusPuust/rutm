-- Profiilid: konto/parool jääb Supabase Auth-i, siin on ainult rakenduse andmed.
-- Käivita üks kord. Olemasoleva tabeli/funktsiooni korral katkesta ja võrdle skeeme.
begin;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  avatar_url text,
  weekly_goal_days integer not null default 3 check (weekly_goal_days between 2 and 5),
  min_minutes integer not null default 15 check (min_minutes between 1 and 1440),
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.profiles.avatar_url is
  'Privaatse avatari objektitee; pildihoidla lisatakse eraldi etapis.';
comment on column public.profiles.onboarding_completed_at is
  'NULL kuni seadistus on lõpetatud. Ei ole turvaroll ega autoriseerimise alus.';

alter table public.profiles enable row level security;

-- Selged õigused sõltumata projekti automaatsete API-õiguste seadistusest.
revoke all on public.profiles from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant update (name, avatar_url, weekly_goal_days, min_minutes, onboarding_completed_at)
  on public.profiles to authenticated;
grant all on public.profiles to service_role;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Metaandmed on kasutaja muudetavad: neist võetakse ainult kuvatav nimi.
-- Tühjad/puuduvad nimed saavad turvalise vaikeväärtuse ka Google'i kontodel.
create function public.rutm_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    left(coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      'Kasutaja'
    ), 100)
  );
  return new;
end;
$$;

revoke all on function public.rutm_handle_new_user() from public, anon, authenticated;

create trigger rutm_on_auth_user_created
  after insert on auth.users
  for each row execute function public.rutm_handle_new_user();

-- Olemasolevate kontode lisamine, säilitades võimaliku olemasoleva profiili.
insert into public.profiles (id, name, created_at)
select
  id,
  left(coalesce(
    nullif(btrim(raw_user_meta_data ->> 'name'), ''),
    nullif(btrim(raw_user_meta_data ->> 'full_name'), ''),
    'Kasutaja'
  ), 100),
  coalesce(created_at, now())
from auth.users
on conflict (id) do nothing;

create function public.rutm_set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

revoke all on function public.rutm_set_profile_updated_at() from public, anon, authenticated;

create trigger rutm_profile_updated_at
  before update on public.profiles
  for each row execute function public.rutm_set_profile_updated_at();

commit;
