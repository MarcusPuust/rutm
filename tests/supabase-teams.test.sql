-- Ainult tests/run-profiles-db.cjs loodud ajutise andmebaasi jaoks.
begin;

-- Kasutajad 1 ja 2 on juba olemas; 3–6 täidavad tiimi, 7 enam ei mahu.
insert into auth.users (id, raw_user_meta_data)
select ('00000000-0000-4000-8000-00000000000' || i)::uuid, jsonb_build_object('name', 'Liige ' || i)
from generate_series(3, 7) as i;

create temporary table test_team (id uuid, code text);
grant select, insert on test_team to authenticated;

set local role anon;
do $$
begin
  begin
    perform * from public.teams;
    raise exception 'Anonüümne kasutaja sai tiime lugeda';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.team_members;
    raise exception 'Anonüümne kasutaja sai liikmeid lugeda';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.create_team('Keelatud');
    raise exception 'Anonüümne kasutaja sai tiimi luua';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.join_team('ABCDEF');
    raise exception 'Anonüümne kasutaja sai liituda';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);

do $$
declare
  team public.teams;
begin
  team := public.create_team('  Hommikujooksjad  ');
  if team.name <> 'Hommikujooksjad' or team.invite_code !~ '^[A-HJ-NP-Z2-9]{6}$' then
    raise exception 'Tiimi nimi või kutsekood on vale: % %', team.name, team.invite_code;
  end if;
  if not exists (
    select 1 from public.team_members where team_id = team.id and user_id = auth.uid()
  ) then
    raise exception 'Looja ei saanud tiimi liikmeks';
  end if;
  insert into test_team values (team.id, team.invite_code);

  perform public.create_team('Teine tiim');
  if (select count(*) from public.teams) <> 2 then
    raise exception 'Kasutaja ei saa olla mitmes tiimis';
  end if;

  begin
    perform public.create_team('   ');
    raise exception 'Tühja nimega tiim lubati';
  exception when check_violation then null;
  end;
  begin
    perform public.create_team(repeat('Õ', 51));
    raise exception 'Liiga pika nimega tiim lubati';
  exception when check_violation then null;
  end;
  begin
    insert into public.teams (name, invite_code) values ('Keelatud', 'KEELAT');
    raise exception 'Klient sai tiimi otse lisada';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.teams set invite_code = 'KEELAT';
    raise exception 'Klient sai tiimi otse muuta';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.teams;
    raise exception 'Klient sai tiimi otse kustutada';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $$
declare
  affected integer;
begin
  if exists (select 1 from public.teams)
    or exists (select 1 from public.team_members)
    or (select count(*) from public.profiles) <> 1
  then
    raise exception 'Võõras näeb tiimi, selle liikmeid või nende profiile';
  end if;
  begin
    insert into public.team_members (team_id, user_id) select id, auth.uid() from test_team;
    raise exception 'Klient sai end ilma kutsekoodita tiimi lisada';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.join_team('VALE00');
    raise exception 'Vale kutsekood lubati';
  exception when raise_exception then
    if sqlerrm <> 'team_not_found' then raise; end if;
  end;

  -- Väikesed tähed ja tühikud ei sega; topelt liitumine ei tee viga ega teist rida.
  perform public.join_team((select ' ' || lower(left(code, 3)) || ' ' || right(code, 3) from test_team));
  perform public.join_team((select code from test_team));
  if (select count(*) from public.teams) <> 1 or (select count(*) from public.team_members) <> 2 then
    raise exception 'Liitumine ei tööta või on näha ka võõras tiim';
  end if;

  if (select count(*) from public.profiles) <> 2 then
    raise exception 'Tiimikaaslase profiil ei ole nähtav';
  end if;
  update public.profiles set name = 'Keelatud' where id <> auth.uid();
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'Tiimikaaslase profiili sai muuta';
  end if;
end;
$$;

do $$
begin
  for i in 3..6 loop
    perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000000' || i, true);
    perform public.join_team((select code from test_team));
  end loop;
  if (select count(*) from public.team_members) <> 6 then
    raise exception 'Kuus liiget ei mahtunud tiimi';
  end if;

  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000007', true);
  begin
    perform public.join_team((select code from test_team));
    raise exception 'Seitsmes liige lubati';
  exception when raise_exception then
    if sqlerrm <> 'team_full' then raise; end if;
  end;
end;
$$;

reset role;
delete from auth.users where id = '00000000-0000-4000-8000-000000000002';
do $$
begin
  if (select count(*) from public.team_members where team_id = (select id from test_team)) <> 5 then
    raise exception 'Konto kustutamine ei eemaldanud tiimist';
  end if;
end;
$$;

rollback;
