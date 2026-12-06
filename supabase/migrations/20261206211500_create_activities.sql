-- Activities table
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  type text not null check (type in ('run', 'walk', 'bike')),
  started_at timestamptz not null,
  duration_seconds integer not null check (duration_seconds >= 0),
  distance_meters integer not null check (distance_meters >= 0),
  route jsonb not null default '[]'::jsonb,
  splits jsonb not null default '[]'::jsonb,
  shared_to_team boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists activities_user_started_idx
  on public.activities (user_id, started_at desc);

alter table public.activities enable row level security;

create policy "Users can insert own activities"
  on public.activities for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can view own and team shared activities"
  on public.activities for select
  to authenticated
  using (
    auth.uid() = user_id
    or (
      shared_to_team = true
      and exists (
        select 1
        from public.team_members tm1
        join public.team_members tm2 on tm1.team_id = tm2.team_id
        where tm1.user_id = auth.uid()
          and tm2.user_id = activities.user_id
      )
    )
  );

create policy "Users can update own activities"
  on public.activities for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own activities"
  on public.activities for delete
  to authenticated
  using (auth.uid() = user_id);