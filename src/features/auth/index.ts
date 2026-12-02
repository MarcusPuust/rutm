/** E-posti ja parooliga konto loomine ning sisselogimine. Vastutaja: Liige 2. */
import { getSupabase } from '@/lib/supabase';

/** Loob Auth konto koos nimega; profiilirea loob andmebaasi signup-trigger. */
export async function registerAccount(
  name: string,
  email: string,
  password: string,
): Promise<'confirmation' | 'signed-in'> {
  const { data, error } = await getSupabase().auth.signUp({
    email: email.trim(),
    password,
    options: { data: { name: name.trim() } },
  });
  if (error) throw error;
  return data.session ? 'signed-in' : 'confirmation';
}

/** Logib sisse olemasoleva kontoga; parooli tühikuid ei eemaldata. */
export async function loginAccount(email: string, password: string): Promise<void> {
  const { data, error } = await getSupabase().auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  if (!data.session) throw new Error('Sisselogimine ei tagastanud sessiooni.');
}

/** Lõpetab praeguse seadme sessiooni, jättes teiste seadmete sisselogimised alles. */
export async function logoutAccount(): Promise<void> {
  const client = getSupabase();
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) {
    // Local-signout võib võrguveast hoolimata juba sessiooni eemaldada.
    const { data, error: sessionError } = await client.auth.getSession();
    if (sessionError || data.session) throw error;
  }
}

/** Annab eestikeelse veateate, kuvamata serveri toorvigu ega tundlikke väärtusi. */
export function accountErrorMessage(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
  switch (code) {
    case 'invalid_credentials':
      return 'E-post või parool on vale.';
    case 'email_not_confirmed':
      return 'Kinnita esmalt e-posti aadress. Kontrolli ka rämpsposti.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Selle e-postiga konto on juba olemas. Proovi sisse logida.';
    case 'weak_password':
      return 'Vali tugevam parool. Kasuta vähemalt 8 tähemärki.';
    case 'email_address_invalid':
      return 'Sisesta kehtiv e-posti aadress.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Liiga palju katseid. Oota veidi ja proovi uuesti.';
    case 'signup_disabled':
      return 'Registreerimine ei ole praegu lubatud.';
    default:
      return 'Toiming ebaõnnestus. Kontrolli ühendust ja Supabase’i seadistust ning proovi uuesti.';
  }
}
