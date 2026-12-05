/**
 * Ajutine mälupõhine andmeallikas: hood, müksud ja voo viimane vaatamine.
 * Vastutaja: Liige 6
 *
 * Tiim ja liikmed tulevad juba Supabase'ist (useCurrentTeam.ts). Hoogude ja müksude tabeleid
 * (reactions, nudges) veel pole, seepärast hoitakse neid seni mälus – need kaovad, kui
 * rakendus uuesti käivitada.
 *
 * TODO: kui tabelid activities, reactions ja nudges on Supabase'is olemas, asendada selle
 * faili funktsioonid päringutega. Hook'id (hooks.ts) ja ekraanid jäävad samaks.
 */
import { useSyncExternalStore } from 'react';
import { startOfWeek } from '@/features/activities';
import type { Reaction } from '@/types';
import { toggleReaction } from './feed';
import type { Nudge } from './progress';

interface TeamState {
  reactions: Reaction[];
  nudges: Nudge[];
  /** Millal kasutaja viimati voogu vaatas; uuemad postitused on "uued" */
  feedSeenAt: string;
}

let state: TeamState = {
  reactions: [],
  nudges: [],
  feedSeenAt: startOfWeek(new Date()).toISOString(),
};
const listeners = new Set<() => void>();

/** Uus olek ja kõigi kuulajate (ekraanide) uuendamine. */
function setState(next: TeamState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

/** Muutuste tellimine useSyncExternalStore jaoks. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Sama objekt kuni järgmise muudatuseni (useSyncExternalStore nõue). */
function getSnapshot(): TeamState {
  return state;
}

/** Hood, müksud jm; komponent joonistatakse uuesti, kui need muutuvad. */
export function useTeamState(): TeamState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Lisab või eemaldab kasutaja hoo trennile.
 * TODO (Supabase): insert/delete tabelis reactions; omanikule saadab teavituse server.
 * @param activityId trenn, millele hoogu antakse
 * @param userId kes annab (sisselogitud kasutaja)
 */
export function toggleHoog(activityId: string, userId: string): void {
  setState({
    ...state,
    reactions: toggleReaction(state.reactions, activityId, userId, new Date()),
  });
}

/**
 * Salvestab müksu tiimikaaslasele.
 * TODO (Supabase): insert tabelisse nudges; saajale saadab teavituse (notifyNudge) server.
 * @param fromUserId kes müksab (sisselogitud kasutaja)
 * @param toUserId keda müksatakse
 */
export function sendNudge(fromUserId: string, toUserId: string): void {
  setState({
    ...state,
    nudges: [...state.nudges, { fromUserId, toUserId, createdAt: new Date().toISOString() }],
  });
}

/** Märgib voo loetuks: "Voog" nupu juures olev arv kaob. */
export function markFeedSeen(): void {
  setState({ ...state, feedSeenAt: new Date().toISOString() });
}
