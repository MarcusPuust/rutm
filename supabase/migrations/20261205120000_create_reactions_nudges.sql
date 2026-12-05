-- Hood (reactions) ja müksud (nudges) tiimikaaslaste vahel.
-- Vastutaja: Liige 6. Käivita pärast tiimide migratsiooni.
--
-- Teavitused (Liige 1): mõlemad tabelid on Realtime'is. Saaja kuulab INSERT-sündmusi:
--   reactions  filter owner_id=eq.<minu id>  → notifyHoog
--   nudges     filter to_user=eq.<minu id>   → notifyNudge
begin;

-- activity_id on tekst ja ilma võõrvõtmeta, sest tabelit activities veel pole (Liige 4).
-- Kui see tuleb, lisada eraldi migratsioonis tüübimuutus ja references public.activities (id).
-- owner_id = trenni autor: kellele teavitus läheb ja kelle tiimikaaslased hoogu anda saavad.
create table public.reactions (
  activity_id text not null check (char_length(activity_id) between 1 and 100),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (activity_id, user_id),
  -- Oma trennile hoogu anda ei saa
  constraint reactions_not_own check (user_id <> owner_id)
);

create index reactions_owner_id_idx on public.reactions (owner_id);
create index reactions_user_id_idx on public.reactions (user_id);

create table public.nudges (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint nudges_not_self check (from_user <> to_user)
);

-- Ühte inimest saab müksata kord päevas (Eesti aja järgi).
create unique index nudges_once_per_day_idx
  on public.nudges (from_user, to_user, ((created_at at time zone 'Europe/Tallinn')::date));
create index nudges_to_user_idx on public.nudges (to_user);

alter table public.reactions enable row level security;
alter table public.nudges enable row level security;

revoke all on public.reactions, public.nudges from public, anon, authenticated;
grant select, delete on public.reactions to authenticated;
grant insert (activity_id, owner_id) on public.reactions to authenticated;
grant select on public.nudges to authenticated;
grant insert (to_user) on public.nudges to authenticated;
grant all on public.reactions, public.nudges to service_role;

-- Hoogu näevad trenni autor ja tema tiimikaaslased.
create policy reactions_select_team on public.reactions
  for select to authenticated
  using (owner_id = auth.uid() or public.rutm_is_teammate(owner_id));

-- Hoogu saab anda ainult enda nimel ja ainult tiimikaaslase trennile.
create policy reactions_insert_teammate on public.reactions
  for insert to authenticated
  with check (user_id = auth.uid() and public.rutm_is_teammate(owner_id));

-- Hoo tagasivõtmine: ainult oma hoog.
create policy reactions_delete_own on public.reactions
  for delete to authenticated
  using (user_id = auth.uid());

-- Müksu näevad ainult saatja ja saaja.
create policy nudges_select_own on public.nudges
  for select to authenticated
  using (from_user = auth.uid() or to_user = auth.uid());

create policy nudges_insert_teammate on public.nudges
  for insert to authenticated
  with check (from_user = auth.uid() and public.rutm_is_teammate(to_user));

-- Realtime teavituste jaoks; kohalikus test-Postgres'is publikatsiooni pole.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.reactions, public.nudges;
  end if;
end;
$$;

commit;
