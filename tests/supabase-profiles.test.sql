-- Ainult tests/run-profiles-db.cjs loodud ajutise andmebaasi jaoks.
begin;

do $$
begin
  if (select count(*) from public.profiles) <> 2
    or (select name from public.profiles where id = '00000000-0000-4000-8000-000000000001') <> 'Mari'
    or (select name from public.profiles where id = '00000000-0000-4000-8000-000000000002') <> 'Jüri'
  then
    raise exception 'Olemasolevate kontode backfill või nime puhastamine ei tööta';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = '00000000-0000-4000-8000-000000000001'
      and weekly_goal_days = 3 and min_minutes = 15
      and onboarding_completed_at is null and avatar_url is null
      and created_at = '2026-01-01'::timestamptz
  ) then
    raise exception 'Profiili vaikeväärtused või algne loomisaeg on valed';
  end if;
end;
$$;

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000003', '{"name":" ", "full_name":"Google Test"}'),
  ('00000000-0000-4000-8000-000000000004', null),
  ('00000000-0000-4000-8000-000000000005', jsonb_build_object('name', repeat('Õ', 150)));

do $$
begin
  if (select name from public.profiles where id = '00000000-0000-4000-8000-000000000003') <> 'Google Test'
    or (select name from public.profiles where id = '00000000-0000-4000-8000-000000000004') <> 'Kasutaja'
    or (select char_length(name) from public.profiles where id = '00000000-0000-4000-8000-000000000005') <> 100
    or (select count(*) from public.profiles) <> 5
  then
    raise exception 'Registreerimise trigger või nime varuväärtused ei tööta';
  end if;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform * from public.profiles;
    raise exception 'Anonüümne kasutaja sai profiile lugeda';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.profiles (id, name) values (gen_random_uuid(), 'Keelatud');
    raise exception 'Anonüümne kasutaja sai profiili lisada';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set name = 'Keelatud';
    raise exception 'Anonüümne kasutaja sai profiili muuta';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.profiles;
    raise exception 'Anonüümne kasutaja sai profiili kustutada';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);

do $$
declare
  affected integer;
  previous_updated_at timestamptz;
begin
  if (select count(*) from public.profiles) <> 1
    or not exists (select 1 from public.profiles where name = 'Mari')
  then
    raise exception 'RLS ei piira lugemist oma profiiliga';
  end if;

  select updated_at into previous_updated_at from public.profiles;
  update public.profiles set name = 'Uus nimi', weekly_goal_days = 5, min_minutes = 30;
  if not exists (
    select 1 from public.profiles
    where name = 'Uus nimi' and weekly_goal_days = 5 and min_minutes = 30
      and updated_at > previous_updated_at
  ) then
    raise exception 'Oma profiili muutmine või updated_at trigger ei tööta';
  end if;

  update public.profiles set name = 'Keelatud'
    where id = '00000000-0000-4000-8000-000000000002';
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'RLS lubas muuta võõrast profiili';
  end if;

  begin
    insert into public.profiles (id, name) values (gen_random_uuid(), 'Keelatud');
    raise exception 'Klient sai ise profiili lisada';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.profiles;
    raise exception 'Klient sai profiili kustutada';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set id = '00000000-0000-4000-8000-000000000099';
    raise exception 'Klient sai profiili omanikku muuta';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set created_at = now();
    raise exception 'Klient sai loomisaega muuta';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set updated_at = now();
    raise exception 'Klient sai muutmisaega ise määrata';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set weekly_goal_days = 6;
    raise exception 'Vigane nädalaeesmärk lubati';
  exception when check_violation then null;
  end;
  begin
    update public.profiles set min_minutes = 0;
    raise exception 'Null minutit lubati';
  exception when check_violation then null;
  end;
  begin
    update public.profiles set min_minutes = 1441;
    raise exception 'Üle ööpäeva kestev päev lubati';
  exception when check_violation then null;
  end;
  begin
    update public.profiles set name = ' ';
    raise exception 'Tühi nimi lubati';
  exception when check_violation then null;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $$
begin
  if (select count(*) from public.profiles) <> 1
    or not exists (select 1 from public.profiles where name = 'Jüri')
  then
    raise exception 'Teine konto ei näe ainult enda profiili';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', '', true);
do $$
begin
  if exists (select 1 from public.profiles) then
    raise exception 'Ilma kasutaja ID-ta autentitud roll näeb andmeid';
  end if;
end;
$$;

reset role;
delete from auth.users where id = '00000000-0000-4000-8000-000000000004';
do $$
begin
  if exists (
    select 1 from public.profiles where id = '00000000-0000-4000-8000-000000000004'
  ) then
    raise exception 'Auth konto kustutamine ei kustutanud profiili';
  end if;
end;
$$;

rollback;
