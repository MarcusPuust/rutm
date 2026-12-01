/** Supabase'i avaliku seadistuse kontroll ilma võtmeid logimata. */

/** Kontrollib URL-i ja võtme olemasolu; tagastab puhastatud seadistuse või viskab vea. */
export function validateSupabaseConfig(url: string | undefined, key: string | undefined) {
  const normalizedUrl = url?.trim();
  const normalizedKey = key?.trim();

  if (!normalizedUrl || !normalizedKey) {
    throw new Error(
      'Supabase ei ole seadistatud. Täida .env failis EXPO_PUBLIC_SUPABASE_URL ja EXPO_PUBLIC_SUPABASE_ANON_KEY.',
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(normalizedUrl);
  } catch {
    throw new Error('EXPO_PUBLIC_SUPABASE_URL peab olema kehtiv HTTP(S) projekti aadress.');
  }

  if (
    !['http:', 'https:'].includes(parsedUrl.protocol) ||
    parsedUrl.username ||
    parsedUrl.password ||
    parsedUrl.search ||
    parsedUrl.hash ||
    parsedUrl.pathname !== '/'
  ) {
    throw new Error('EXPO_PUBLIC_SUPABASE_URL peab olema HTTP(S) projekti juuraadress.');
  }

  if (normalizedKey.startsWith('sb_secret_')) {
    throw new Error('Mobiilirakenduses kasuta ainult Supabase publishable- või anon-võtit.');
  }

  return { url: parsedUrl.origin, key: normalizedKey };
}
