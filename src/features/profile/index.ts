/** Sisselogitud kasutaja profiili lugemine Supabase'ist. Vastutaja: Liige 2. */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { isAuthSessionMissingError } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';
import type { ProfileRow } from '@/types/database';

type ProfileState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'error'; message: string }
  | { status: 'ready'; profile: ProfileRow; email: string | null };

/** Laeb enda profiili vahekaardi avamisel; vana konto hilinenud vastust ei kuvata. */
export function useProfile() {
  const [state, setState] = useState<ProfileState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      let sequence = attempt;
      let unsubscribe: (() => void) | undefined;

      /** Kontrollib kasutajat Auth serveris ja loeb ainult tema ID-ga profiilirea. */
      async function load(): Promise<void> {
        const request = ++sequence;
        setState({ status: 'loading' });
        try {
          const client = getSupabase();
          const {
            data: { user },
            error: authError,
          } = await client.auth.getUser();
          if (!active || request !== sequence) return;
          if (authError && !isAuthSessionMissingError(authError)) throw authError;
          if (!user) {
            setState({ status: 'signed-out' });
            return;
          }

          const { data: profile, error } = await client
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();
          if (!active || request !== sequence) return;
          if (error) throw error;
          setState(
            profile
              ? { status: 'ready', profile, email: user.email ?? null }
              : {
                  status: 'error',
                  message: 'Sinu kontoga seotud profiili ei leitud. Proovi uuesti.',
                },
          );
        } catch {
          if (active && request === sequence) {
            setState({
              status: 'error',
              message: 'Profiili laadimine ebaõnnestus. Kontrolli ühendust ja proovi uuesti.',
            });
          }
        }
      }

      void load();
      try {
        const {
          data: { subscription },
        } = getSupabase().auth.onAuthStateChange((event) => {
          if (!active || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return;
          // Callback'is ei tee Auth päringuid: uus Reacti render käivitab laadimise.
          sequence += 1;
          setState({ status: 'loading' });
          setAttempt((value) => value + 1);
        });
        unsubscribe = () => subscription.unsubscribe();
      } catch {
        // Seadistusvea kuvab load; kuulajat ei õnnestunud sellisel juhul luua.
      }

      return () => {
        active = false;
        sequence += 1;
        unsubscribe?.();
      };
    }, [attempt]),
  );

  return { state, retry: () => setAttempt((value) => value + 1) };
}
