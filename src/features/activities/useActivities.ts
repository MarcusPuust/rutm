/**
 * Kasutaja treeningute laadimine ja värskendamine.
 * Vastutaja: Liige 5
 *
 * Ühist andmeallikat kasutavad kokkuvõte, ajalugu,
 * avaleht ja tiimi vaated.
 */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSession } from '@/features/auth';
import type { Activity } from '@/types';
import { loadOwnActivities } from './repository';

interface ActivitiesState {
  userId: string;
  attempt: number;
  activities: Activity[];
  loading: boolean;
  error: string | null;
}

const EMPTY_ACTIVITIES: Activity[] = [];

/**
 * Laeb autentitud kasutaja treeningud Supabase'ist.
 *
 * Andmeid värskendatakse ekraani avamisel, et pärast
 * uue trenni salvestamist oleks ajalugu ja statistika
 * kohe ajakohased.
 *
 * Lisaks treeningutele tagastatakse laadimisolek,
 * võimalik veateade ja uuesti proovimise funktsioon.
 */
export function useActivityHistory() {
  const { session, loading: sessionLoading, error: sessionError } = useSession();

  const userId = session?.user.id ?? null;

  const [state, setState] = useState<ActivitiesState | null>(null);

  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!userId || sessionLoading) {
        setState(null);
        return;
      }

      let active = true;

      setState((previous) => ({
        userId,
        attempt,
        // Värskendamise ajal säilitame sama kasutaja
        // varasemad andmed, et vältida vaate vilkumist.
        activities: previous?.userId === userId ? previous.activities : EMPTY_ACTIVITIES,
        loading: true,
        error: null,
      }));

      loadOwnActivities(userId)
        .then((activities) => {
          if (!active) return;

          setState({
            userId,
            attempt,
            activities,
            loading: false,
            error: null,
          });
        })
        .catch(() => {
          if (!active) return;

          setState((previous) => ({
            userId,
            attempt,
            activities: previous?.userId === userId ? previous.activities : EMPTY_ACTIVITIES,
            loading: false,
            error: 'Treeningute laadimine ebaõnnestus. Kontrolli ühendust ja proovi uuesti.',
          }));
        });

      // Ekraanilt lahkumisel või kasutaja vahetumisel
      // ei tohi hilinenud päring enam olekut uuendada.
      return () => {
        active = false;
      };
    }, [userId, sessionLoading, attempt]),
  );

  // Teise konto treeninguid ei kuvata ka siis,
  // kui uue kasutaja andmed alles laadivad.
  const current = state?.userId === userId ? state : null;

  const retry = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  return {
    activities: current?.activities ?? EMPTY_ACTIVITIES,
    loading:
      sessionLoading ||
      (userId !== null && (current === null || current.loading || current.attempt !== attempt)),
    error: sessionError ?? current?.error ?? null,
    retry,
  };
}

/**
 * Tagastab kasutaja enda treeningud.
 *
 * Säilitab varasema hook'i kasutusviisi, et avalehe
 * ja tiimi vaadete arvutusloogikat ei peaks muutma.
 *
 * Laadimis- ja veaolekut vajavad ekraanid kasutavad
 * useActivityHistory hook'i.
 */
export function useActivities(): Activity[] {
  return useActivityHistory().activities;
}
