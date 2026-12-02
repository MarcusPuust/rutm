-- Tiimid ja nende liikmed. Üks kasutaja võib olla mitmes tiimis.
-- Käivita üks kord pärast profiilide migratsiooni.
begin;

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 50),
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table public.team_members (
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

create index team_members_user_id_idx on public.team_members (user_id);

alter table public.teams enable row level security;
alter table public.team_members enable row level security;

-- Klient ainult loeb; muudatused käivad funktsioonide create_team ja join_team kaudu.
revoke all on public.teams, public.team_members from public, anon, authenticated;
grant select on public.teams, public.team_members to authenticated;
grant all on public.teams, public.team_members to service_role;

-- security definer väldib team_members reegli lõputut viitamist iseendale.
create function public.rutm_is_team_member(checked_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.team_members
    where team_id = checked_team_id and user_id = auth.uid()
  );
$$;

create function public.rutm_is_teammate(checked_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.team_members mine
    join public.team_members theirs on theirs.team_id = mine.team_id
    where mine.user_id = auth.uid() and theirs.user_id = checked_user_id
  );
$$;

create policy teams_select_member on public.teams
  for select to authenticated
  using (public.rutm_is_team_member(id));

create policy team_members_select_member on public.team_members
  for select to authenticated
  using (public.rutm_is_team_member(team_id));

-- Tiimi vaated vajavad kaaslaste nime, pilti ja eesmärki; muuta saab endiselt ainult oma profiili.
create policy profiles_select_teammate on public.profiles
  for select to authenticated
  using (public.rutm_is_teammate(id));

-- Loob tiimi koos juhusliku kutsekoodiga ja lisab looja liikmeks.
create function public.create_team(team_name text)
returns public.teams
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- 32 märki, ilma segi minevate I, O, 0 ja 1-ta
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  random_bytes bytea;
  new_code text;
  team public.teams;
begin
  loop
    random_bytes := uuid_send(gen_random_uuid());
    select string_agg(substr(alphabet, get_byte(random_bytes, i) % 32 + 1, 1), '')
      into new_code
      from generate_series(0, 5) as i;

    insert into public.teams (name, invite_code)
    values (btrim(team_name), new_code)
    on conflict (invite_code) do nothing
    returning * into team;
    exit when found;
  end loop;

  insert into public.team_members (team_id, user_id) values (team.id, auth.uid());
  return team;
end;
$$;

-- Lisab kasutaja kutsekoodi järgi tiimi. Vead: team_not_found, team_full.
create function public.join_team(code text)
returns public.teams
language plpgsql
security definer
set search_path = ''
as $$
declare
  team public.teams;
begin
  -- Lukk hoiab ära, et kaks samaaegset liitujat ületaksid liikmete piiri.
  select * into team
  from public.teams
  where invite_code = upper(regexp_replace(code, '\s', '', 'g'))
  for update;
  if not found then
    raise exception 'team_not_found';
  end if;

  if public.rutm_is_team_member(team.id) then
    return team;
  end if;
  if (select count(*) from public.team_members where team_id = team.id) >= 6 then
    raise exception 'team_full';
  end if;

  insert into public.team_members (team_id, user_id) values (team.id, auth.uid());
  return team;
end;
$$;

revoke all on function
  public.rutm_is_team_member(uuid),
  public.rutm_is_teammate(uuid),
  public.create_team(text),
  public.join_team(text)
  from public, anon, authenticated;
grant execute on function
  public.rutm_is_team_member(uuid),
  public.rutm_is_teammate(uuid),
  public.create_team(text),
  public.join_team(text)
  to authenticated;

commit;
