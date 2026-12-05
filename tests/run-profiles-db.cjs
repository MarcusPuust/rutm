/** Kontrollib profiilide, tiimide, hoogude ja müksude migratsioone ajutises PostgreSQL-is, mitte päris Supabase'is. */
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const directory = mkdtempSync(path.join(tmpdir(), 'rutm-db-'));
const data = path.join(directory, 'data');
let started = false;

/** Käivitab kohaliku tööriista; esimene viga katkestab testi. */
function run(command, args) {
  execFileSync(command, args, { stdio: 'inherit', cwd: root });
}

/** Ühendub ainult ajutise serveri privaatse Unix-sokliga. */
function sql(args, input) {
  execFileSync(
    'psql',
    [
      '-X',
      '-w',
      '-h',
      directory,
      '-p',
      '55439',
      '-U',
      'postgres',
      '-d',
      'postgres',
      '-v',
      'ON_ERROR_STOP=1',
      ...args,
    ],
    { input, stdio: ['pipe', 'inherit', 'inherit'], cwd: root },
  );
}

try {
  run('initdb', ['-D', data, '-A', 'trust', '-U', 'postgres', '--no-locale', '--encoding=UTF8']);
  // TCP on keelatud; ajutine kaust on ligipääsetav ainult praegusele OS-i kasutajale.
  run('pg_ctl', [
    '-D',
    data,
    '-l',
    path.join(directory, 'postgres.log'),
    '-o',
    `-k ${directory} -p 55439 -c listen_addresses=''`,
    '-w',
    'start',
  ]);
  started = true;
  // Minimaalne Auth-leping; GoTrue/Data API täisvoog vajab eraldi Supabase'i testi.
  sql(
    [],
    `
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    grant usage on schema auth to anon, authenticated;
    create table auth.users (
      id uuid primary key,
      raw_user_meta_data jsonb,
      created_at timestamptz default now()
    );
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    insert into auth.users (id, raw_user_meta_data, created_at) values
      ('00000000-0000-4000-8000-000000000001', '{"name":"  Mari  "}', '2026-01-01'),
      ('00000000-0000-4000-8000-000000000002', '{"full_name":"Jüri"}', '2026-02-01');
  `,
  );
  sql(['-f', 'supabase/migrations/20261201191301_create_profiles.sql']);
  sql(['-f', 'tests/supabase-profiles.test.sql']);
  sql(['-f', 'supabase/migrations/20261202190000_create_teams.sql']);
  sql(['-f', 'tests/supabase-teams.test.sql']);
  sql(['-f', 'supabase/migrations/20261205120000_create_reactions_nudges.sql']);
  sql(['-f', 'tests/supabase-reactions.test.sql']);
  console.log(
    'Profiilide, tiimide, hoogude ja müksude migratsioonide, triggerite ja RLS-i testid läbisid kontrolli.',
  );
} finally {
  if (started) {
    run('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop']);
  }
  rmSync(directory, { recursive: true, force: true });
}
