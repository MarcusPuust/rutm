-- Hoogude ja müksude RLS-i testid. Ainult tests/run-profiles-db.cjs ajutise andmebaasi jaoks.
-- Kasutajad 1 ja 2 on samas tiimis, 3 on võõras.
begin;

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000003', '{"name":"Võõras"}');

create temporary table test_team (code text);
grant select, insert on test_team to authenticated;

set local role anon;
do $$
begin
  begin
    perform * from public.reactions;
    raise exception 'Anonüümne kasutaja sai hoogusid lugeda';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.nudges;
    raise exception 'Anonüümne kasutaja sai mükse lugeda';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
set local role authenticated;
do $$
begin
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
  insert into test_team select (public.create_team('Hoog')).invite_code;
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
  perform public.join_team((select code from test_team));
end;
$$;

-- Kasutaja 2 annab hoogu kasutaja 1 trennile ja müksab teda.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $$
begin
  insert into public.reactions (activity_id, owner_id)
  values ('trenn-1', '00000000-0000-4000-8000-000000000001');
  if (select user_id from public.reactions) <> auth.uid() then
    raise exception 'Hoo andja ei ole sisselogitud kasutaja';
  end if;

  begin
    insert into public.reactions (activity_id, owner_id)
    values ('trenn-1', '00000000-0000-4000-8000-000000000001');
    raise exception 'Sama hoogu sai anda kaks korda';
  exception when unique_violation then null;
  end;
  begin
    insert into public.reactions (activity_id, owner_id) values ('oma', auth.uid());
    raise exception 'Oma trennile sai hoogu anda';
  exception when check_violation then null;
  end;
  begin
    insert into public.reactions (activity_id, owner_id, user_id)
    values ('trenn-2', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001');
    raise exception 'Teise nimel sai hoogu anda';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.reactions (activity_id, owner_id)
    values ('voor', '00000000-0000-4000-8000-000000000003');
    raise exception 'Võõra trennile sai hoogu anda';
  exception when insufficient_privilege then null;
  end;

  insert into public.nudges (to_user) values ('00000000-0000-4000-8000-000000000001');
  begin
    insert into public.nudges (to_user) values ('00000000-0000-4000-8000-000000000001');
    raise exception 'Sama inimest sai täna kaks korda müksata';
  exception when unique_violation then null;
  end;
  begin
    insert into public.nudges (to_user) values (auth.uid());
    raise exception 'Iseennast sai müksata';
  exception when check_violation then null;
  end;
  begin
    insert into public.nudges (to_user) values ('00000000-0000-4000-8000-000000000003');
    raise exception 'Võõrast sai müksata';
  exception when insufficient_privilege then null;
  end;
end;
$$;

-- Saaja näeb hoogu ja müksu, aga ei saa teise hoogu kustutada.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
do $$
declare
  affected integer;
begin
  if (select count(*) from public.reactions) <> 1 or (select count(*) from public.nudges) <> 1 then
    raise exception 'Saaja ei näe hoogu või müksu';
  end if;
  delete from public.reactions;
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'Teise antud hoogu sai kustutada';
  end if;
end;
$$;

-- Võõras ei näe midagi.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
do $$
begin
  if exists (select 1 from public.reactions) or exists (select 1 from public.nudges) then
    raise exception 'Võõras näeb tiimi hoogusid või mükse';
  end if;
end;
$$;

-- Andja võtab hoo tagasi.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $$
declare
  affected integer;
begin
  delete from public.reactions where activity_id = 'trenn-1';
  get diagnostics affected = row_count;
  if affected <> 1 then
    raise exception 'Oma hoogu ei saanud tagasi võtta';
  end if;
end;
$$;

rollback;
