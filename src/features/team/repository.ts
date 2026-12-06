/**
 * Hoogude ja müksude andmeallikas: Supabase'i tabelid reactions ja nudges.
 * Vastutaja: Liige 6
 *
 * Ekraanid loevad olekut useTeamState() kaudu. Muudatus näidatakse kohe (optimistlikult)
 * ja salvestatakse taustal; kui salvestus ebaõnnestub, võetakse tagasi ainult see muudatus.
 * Teavituse saajale saadab Liige 1 kood Realtime'i INSERT-sündmuse peale (vt migratsioon).
 * Voo viimane vaatamine hoitakse ainult selles seadmes (AsyncStorage, kasutaja kaupa).
 */
import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDays, startOfWeek } from '@/features/activities';
import { getSupabase } from '@/lib/supabase';
import type { Reaction } from '@/types';
import { FEED_DAYS, toggleReaction } from './feed';
import type { Nudge } from './progress';

interface TeamState {
  /** Kelle andmed need on; teise kasutaja sisselogimisel alustatakse tühjalt */
  userId: string | null;
  reactions: Reaction[];
  nudges: Nudge[];
  /** Millal kasutaja viimati voogu vaatas; uuemad postitused on "uued" */
  feedSeenAt: string;
}

/** Postgres'i kood: rida on juba olemas (nt täna juba müksatud). */
const UNIQUE_VIOLATION = '23505';

/** Voo viimase vaatamise võti seadme mälus, eraldi iga kasutaja jaoks. */
function feedSeenKey(userId: string): string {
  return `rutm.team.feedSeenAt.${userId}`;
}

/** Tühi olek antud kasutajale. */
function emptyState(userId: string | null): TeamState {
  return {
    userId,
    reactions: [],
    nudges: [],
    feedSeenAt: startOfWeek(new Date()).toISOString(),
  };
}

let state: TeamState = emptyState(null);
const listeners = new Set<() => void>();

/**
 * Kohalike muudatuste järjekorranumbrid: võti → viimase muudatuse number.
 * Võti on "hoog:<trenn>" või "nudge:<saaja>". Laadimine ei kirjuta üle võtmeid,
 * mida muudeti pärast laadimise algust (salvestus võib veel pooleli olla).
 */
let changeSeq = 0;
const localChanges = new Map<string, number>();
/** Hood, mille salvestus käib; uus vajutus samale trennile ootab selle järel. */
const hoogInFlight = new Set<string>();

/** Märgib võtme kohalikult muudetuks. */
function touch(key: string): void {
  localChanges.set(key, ++changeSeq);
}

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

/** Kui sisse on loginud keegi teine, alustatakse tühjalt (eelmise kasutaja andmed kaovad). */
function ensureUser(userId: string): void {
  if (state.userId === userId) return;
  localChanges.clear();
  hoogInFlight.clear();
  const next = emptyState(userId);
  // Rakenduse käivitusel (kasutaja veel teadmata) märgitud voo vaatamine kuulub sellele kasutajale
  if (state.userId === null) next.feedSeenAt = state.feedSeenAt;
  setState(next);
}

/**
 * Laeb voo perioodi hood ja kasutaja tänased müksud Supabase'ist.
 * RLS tagastab ainult kasutaja enda ja tiimikaaslaste trennide hood.
 * @param userId sisselogitud kasutaja
 */
export async function loadTeamActivity(userId: string): Promise<void> {
  ensureUser(userId);
  const startSeq = changeSeq;
  const client = getSupabase();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  // Hoog antakse pärast trenni, seega piisab voo perioodi hoogudest
  const feedStart = addDays(todayStart, -FEED_DAYS);

  const [reactions, nudges, savedFeedSeenAt] = await Promise.all([
    client
      .from('reactions')
      .select('activity_id, user_id, created_at')
      .gte('created_at', feedStart.toISOString()),
    client
      .from('nudges')
      .select('from_user, to_user, created_at')
      .eq('from_user', userId)
      .gte('created_at', todayStart.toISOString()),
    AsyncStorage.getItem(feedSeenKey(userId)).catch(() => null),
  ]);
  if (reactions.error) throw reactions.error;
  if (nudges.error) throw nudges.error;
  // Vahepeal logiti välja või sisse teise kasutajana
  if (state.userId !== userId) return;

  /** Kas seda võtit muudeti kohalikult pärast laadimise algust. */
  const changedLocally = (key: string) => (localChanges.get(key) ?? 0) > startSeq;

  const loadedReactions: Reaction[] = reactions.data
    .map((row) => ({ activityId: row.activity_id, userId: row.user_id, createdAt: row.created_at }))
    .filter((reaction) => !changedLocally(`hoog:${reaction.activityId}`));
  const keptReactions = state.reactions.filter((reaction) =>
    changedLocally(`hoog:${reaction.activityId}`),
  );
  const loadedNudges: Nudge[] = nudges.data
    .map((row) => ({ fromUserId: row.from_user, toUserId: row.to_user, createdAt: row.created_at }))
    .filter((nudge) => !changedLocally(`nudge:${nudge.toUserId}`));
  const keptNudges = state.nudges.filter((nudge) => changedLocally(`nudge:${nudge.toUserId}`));

  setState({
    ...state,
    reactions: [...loadedReactions, ...keptReactions],
    nudges: [...loadedNudges, ...keptNudges],
    // Hilisem kahest: salvestatud aeg või see, mis selle käivituse ajal juba märgiti
    feedSeenAt:
      savedFeedSeenAt && savedFeedSeenAt > state.feedSeenAt ? savedFeedSeenAt : state.feedSeenAt,
  });
}

/** Kas kasutaja hoog sellel trennil on praegu ekraanil näha. */
function hasHoog(activityId: string, userId: string): boolean {
  return state.reactions.some(
    (reaction) => reaction.activityId === activityId && reaction.userId === userId,
  );
}

/**
 * Viib andmebaasi ekraaniga samasse seisu. Ühe trenni kohta käib korraga üks päring:
 * kiire topeltvajutus ei saada INSERT-i ja DELETE-t samal ajal (järjekord oleks juhuslik).
 */
async function syncHoog(activityId: string, ownerId: string, userId: string): Promise<void> {
  if (hoogInFlight.has(activityId)) return; // käimasolev tsükkel saadab ka selle muudatuse
  hoogInFlight.add(activityId);
  const table = getSupabase().from('reactions');
  try {
    let sent: boolean | null = null;
    while (state.userId === userId) {
      const wanted = hasHoog(activityId, userId);
      if (wanted === sent) break;
      try {
        const { error } = wanted
          ? await table.insert({ activity_id: activityId, owner_id: ownerId })
          : await table.delete().eq('activity_id', activityId).eq('user_id', userId);
        if (error && error.code !== UNIQUE_VIOLATION) throw error;
        sent = wanted;
      } catch {
        // Tagasi ainult selle trenni hoog; viimane õnnestunud seis või vajutuse eelne
        const restore = sent ?? !wanted;
        if (state.userId === userId && hasHoog(activityId, userId) !== restore) {
          touch(`hoog:${activityId}`);
          setState({
            ...state,
            reactions: toggleReaction(state.reactions, activityId, userId, new Date()),
          });
        }
        break;
      }
    }
  } finally {
    hoogInFlight.delete(activityId);
  }
}

/**
 * Lisab või eemaldab kasutaja hoo trennile.
 * @param activityId trenn, millele hoogu antakse
 * @param ownerId trenni autor (temale läheb teavitus)
 * @param userId kes annab (sisselogitud kasutaja)
 */
export async function toggleHoog(
  activityId: string,
  ownerId: string,
  userId: string,
): Promise<void> {
  ensureUser(userId);
  touch(`hoog:${activityId}`);
  setState({
    ...state,
    reactions: toggleReaction(state.reactions, activityId, userId, new Date()),
  });
  await syncHoog(activityId, ownerId, userId);
}

/**
 * Salvestab müksu tiimikaaslasele (kord päevas sama inimese kohta).
 * @param fromUserId kes müksab (sisselogitud kasutaja)
 * @param toUserId keda müksatakse
 */
export async function sendNudge(fromUserId: string, toUserId: string): Promise<void> {
  ensureUser(fromUserId);
  const nudge: Nudge = { fromUserId, toUserId, createdAt: new Date().toISOString() };
  touch(`nudge:${toUserId}`);
  setState({ ...state, nudges: [...state.nudges, nudge] });

  try {
    const { error } = await getSupabase().from('nudges').insert({ to_user: toUserId });
    // Juba täna müksatud (nt teisest seadmest) – nupp jääb "Müksatud"
    if (error && error.code !== UNIQUE_VIOLATION) throw error;
  } catch {
    // Eemaldatakse ainult see müks, muud vahepealsed muudatused jäävad
    touch(`nudge:${toUserId}`);
    setState({ ...state, nudges: state.nudges.filter((item) => item !== nudge) });
  }
}

/** Märgib voo loetuks: "Voog" nupu juures olev arv kaob. */
export function markFeedSeen(): void {
  const seenAt = new Date().toISOString();
  setState({ ...state, feedSeenAt: seenAt });
  if (state.userId) AsyncStorage.setItem(feedSeenKey(state.userId), seenAt).catch(() => {});
}
