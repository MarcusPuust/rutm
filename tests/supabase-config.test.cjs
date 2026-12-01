/** Supabase'i seadistuse testid sünteetiliste väärtustega (Node 22+). */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { validateSupabaseConfig } = require('../src/lib/supabase-config.ts');

test('Seadistus eemaldab tühikud ja lubab publishable-võtme', () => {
  assert.deepEqual(
    validateSupabaseConfig(' https://example.supabase.co/ ', ' sb_publishable_test '),
    { url: 'https://example.supabase.co', key: 'sb_publishable_test' },
  );
});

test('Kohalik arendus ja anon-võti on lubatud', () => {
  assert.deepEqual(validateSupabaseConfig('http://127.0.0.1:54321', 'test-anon-key'), {
    url: 'http://127.0.0.1:54321',
    key: 'test-anon-key',
  });
});

test('Puuduv seadistus annab juhise, mitte võtme väärtuse', () => {
  for (const [url, key] of [[undefined, 'test-key'], ['https://example.supabase.co', ''], []]) {
    assert.throws(() => validateSupabaseConfig(url, key), /Täida .env/);
  }
});

test('Vigane või saladust sisaldav URL ei leki veateatesse', () => {
  for (const url of [
    'not-a-url',
    'ftp://example.com',
    'https://user:private-test@example.com',
    'https://example.com?key=private-test',
    'https://example.com/#private-test',
    'https://example.com/rest/v1',
  ]) {
    assert.throws(
      () => validateSupabaseConfig(url, 'test-key'),
      (error) => error.message.includes('HTTP(S)') && !error.message.includes('private-test'),
    );
  }
});

test('Serveri secret-võti lükatakse tagasi ilma seda kuvamata', () => {
  assert.throws(
    () => validateSupabaseConfig('https://example.supabase.co', 'sb_secret_private-test'),
    (error) => error.message.includes('publishable') && !error.message.includes('private-test'),
  );
});
