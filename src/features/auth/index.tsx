/** Konto loomine, sisselogimine ja sessiooni haldus. Vastutaja: Liige 2. */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import type { Session } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';

type SessionState = {
  session: Session | null;
  loading: boolean;
  error: string | null;
  /** True pärast parooli taastamise lingi avamist, kuni uus parool on salvestatud. */
  passwordRecovery: boolean;
};

type SessionContextValue = SessionState & {
  clearPasswordRecovery: () => void;
  retry: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

/** Loeb OAuth/taastamislingi parameetrid hashist või päringust. */
function authParamsFromUrl(url: string): URLSearchParams {
  try {
    const parsed = new URL(url);
    const fromHash = parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash;
    if (fromHash) return new URLSearchParams(fromHash);
    return parsed.searchParams;
  } catch {
    const hashIndex = url.indexOf('#');
    if (hashIndex >= 0) return new URLSearchParams(url.slice(hashIndex + 1));
    const queryIndex = url.indexOf('?');
    if (queryIndex >= 0) return new URLSearchParams(url.slice(queryIndex + 1));
    return new URLSearchParams();
  }
}

/**
 * Taastab sessiooni e-posti või OAuth tagastuslingist (native'is detectSessionInUrl on väljas).
 * Tagastab 'recovery', kui link on parooli taastamiseks.
 */
export async function applySessionFromUrl(url: string): Promise<'recovery' | 'session' | 'none'> {
  const params = authParamsFromUrl(url);
  if (params.has('error') || params.has('error_code')) {
    throw new Error('Auth callback failed.');
  }

  const client = getSupabase();
  const code = params.get('code');
  if (code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return /reset-password/i.test(url) || params.get('type') === 'recovery'
      ? 'recovery'
      : 'session';
  }

  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (!accessToken || !refreshToken) return 'none';

  const { error } = await client.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) throw error;
  return params.get('type') === 'recovery' || /reset-password/i.test(url) ? 'recovery' : 'session';
}

/** Hoiab ühtset sessiooni olekut kogu rakenduses (sh parooli taastamine). */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({
    session: null,
    loading: true,
    error: null,
    passwordRecovery: false,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let revision = attempt;
    const cleanups: (() => void)[] = [];
    const fail = () => {
      if (active) {
        setState({
          session: null,
          loading: false,
          error:
            'Sessiooni kontrollimine ebaõnnestus. Kontrolli ühendust ja Supabase’i seadistust.',
          passwordRecovery: false,
        });
      }
    };

    // Ka kliendi seadistusviga käsitletakse asünkroonse alglaadimise tulemusena.
    Promise.resolve()
      .then(() => {
        if (!active) return;
        const client = getSupabase();
        const {
          data: { subscription },
        } = client.auth.onAuthStateChange((event, session) => {
          if (!active || event === 'INITIAL_SESSION') return;
          revision += 1;
          setState((prev) => ({
            session,
            loading: false,
            error: null,
            passwordRecovery:
              event === 'PASSWORD_RECOVERY'
                ? true
                : event === 'SIGNED_OUT' || !session
                  ? false
                  : prev.passwordRecovery,
          }));
        });
        cleanups.push(() => subscription.unsubscribe());

        const initialRevision = revision;
        client.auth
          .getSession()
          .then(({ data, error }) => {
            // Aeglane algpäring ei tohi uuemat sisse-/väljalogimist üle kirjutada.
            if (!active || revision !== initialRevision) return;
            if (error) fail();
            else
              setState((prev) => ({
                session: data.session,
                loading: false,
                error: null,
                passwordRecovery: data.session ? prev.passwordRecovery : false,
              }));
          })
          .catch(() => {
            if (revision === initialRevision) fail();
          });

        /** Native'is loeb taastamis- ja OAuth-lingi tokenid, sest detectSessionInUrl on väljas. */
        const consumeUrl = (url: string | null) => {
          if (!url) return;
          applySessionFromUrl(url)
            .then((result) => {
              if (!active || result === 'none') return;
              if (result === 'recovery') {
                setState((prev) => ({ ...prev, passwordRecovery: true, error: null }));
              }
            })
            .catch(() => {
              // Kehtetu või juba tarbitud link ei blokeeri tavalist sessiooni.
            });
        };
        void Linking.getInitialURL().then((url) => {
          if (active) consumeUrl(url);
        });
        const linking = Linking.addEventListener('url', ({ url }) => consumeUrl(url));
        cleanups.push(() => linking.remove());

        if (Platform.OS !== 'web') {
          /** Jätab brauseri värskendamise SDK-le, native'is järgib rakenduse aktiivsust. */
          const syncRefresh = (appState: string | null | undefined) => {
            const request =
              appState === 'active'
                ? client.auth.startAutoRefresh()
                : client.auth.stopAutoRefresh();
            request.catch(fail);
          };
          const listener = AppState.addEventListener('change', syncRefresh);
          cleanups.push(() => listener.remove());
          cleanups.push(() => {
            client.auth.stopAutoRefresh().catch(() => {
              // Maha võetud hook ei uuenda enam olekut.
            });
          });
          syncRefresh(AppState.currentState);
        }
      })
      .catch(fail);

    return () => {
      active = false;
      revision += 1;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [attempt]);

  const clearPasswordRecovery = useCallback(() => {
    setState((prev) => ({ ...prev, passwordRecovery: false }));
  }, []);

  const retry = useCallback(() => {
    setState({ session: null, loading: true, error: null, passwordRecovery: false });
    setAttempt((value) => value + 1);
  }, []);

  const value = useMemo(
    () => ({ ...state, clearPasswordRecovery, retry }),
    [state, clearPasswordRecovery, retry],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Loeb jagatud sessiooni olekut; peab olema SessionProvider sees. */
export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useSession peab olema SessionProvider sees.');
  }
  return value;
}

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

/** Saadab parooli taastamise kirja; redirect peab olema Supabase Redirect URLs nimekirjas. */
export async function requestPasswordReset(email: string): Promise<void> {
  const redirectTo = Linking.createURL('reset-password');
  const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) throw error;
}

/** Salvestab uue parooli pärast taastamislingi avamist (aktiivne recovery-sessioon). */
export async function updateAccountPassword(password: string): Promise<void> {
  const { error } = await getSupabase().auth.updateUser({ password });
  if (error) throw error;
}

/** Avab Google'i sisselogimise; brauseris taastab sessiooni SDK, mobiilis tagastuslink. */
export async function loginWithGoogle(): Promise<void> {
  const isNative = Platform.OS !== 'web';
  const redirectTo = Linking.createURL('welcome');
  if (isNative && !redirectTo.startsWith('rutm://')) {
    throw Object.assign(new Error('Google login requires an app build.'), {
      code: 'development_build_required',
    });
  }

  const client = getSupabase();
  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: isNative },
  });
  if (error) throw error;
  if (!isNative) return;
  if (!data.url) throw new Error('Google OAuth URL is missing.');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  // Brauseri sulgemine või katkestamine ei ole sisselogimisviga.
  if (result.type !== 'success') return;

  const callback = new URL(result.url);
  const params = new URLSearchParams(callback.hash.slice(1) || callback.search.slice(1));
  if (params.has('error') || params.has('error_code')) {
    throw new Error('Google OAuth failed.');
  }
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (!accessToken || !refreshToken) {
    throw new Error('Google OAuth session is missing.');
  }
  const { error: sessionError } = await client.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (sessionError) throw sessionError;
}

/** Kustutab serveris ainult praeguse kasutaja konto; sessioon eemaldatakse eraldi. */
export async function deleteAccount(): Promise<void> {
  const result = await getSupabase().functions.invoke<{ deleted: boolean }>('delete-account', {
    method: 'POST',
  });
  const error: unknown = result.error;
  if (error) throw error;
  if (result.data?.deleted !== true) throw new Error('Konto kustutamist ei kinnitatud.');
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
    case 'development_build_required':
      return 'Google’iga sisselogimiseks kasuta rakenduse arendusversiooni või veebiversiooni, mitte Expo Go’d.';
    case 'invalid_credentials':
      return 'E-post või parool on vale.';
    case 'email_not_confirmed':
      return 'Kinnita esmalt e-posti aadress. Kontrolli ka rämpsposti.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Selle e-postiga konto on juba olemas. Proovi sisse logida.';
    case 'weak_password':
      return 'Vali tugevam parool. Kasuta vähemalt 8 tähemärki.';
    case 'same_password':
      return 'Uus parool peab erinema praegusest.';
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
