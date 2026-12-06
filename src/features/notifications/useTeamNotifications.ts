/**
 * Hoo ja müksu teavitused tiimikaaslastelt.
 * Vastutaja: Liige 1 (tabelid reactions ja nudges: Liige 6)
 *
 * Push-teavitusi meil pole, seega näitab rakendus ise lokaalse teavituse:
 *  1. Rakendus on lahti: Supabase Realtime annab teada uuest reast tabelis
 *     reactions (minu trennile) või nudges (mulle) ja teavitus tuleb kohe.
 *  2. Rakendus avatakse või tuleb taustalt tagasi: küsime, mis tuli pärast
 *     viimast kontrolli, ja näitame selle kohta teavituse. Nii ei lähe midagi kaduma,
 *     kuigi iOS katkestab taustal oleva rakenduse Realtime'i ühenduse.
 *
 * Viimase kontrolli aeg on seadme mälus (AsyncStorage), eraldi iga kasutaja jaoks.
 * Kasutatakse üks kord juurpaigutuses (src/app/_layout.tsx).
 */
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabase } from '@/lib/supabase';
import { activityTitle } from '@/features/team/feed';
import type { NudgeRow, ReactionRow } from '@/types/database';
import { notifyHoog, notifyNudge } from './team';

/** Viimase kontrolli aja võti seadme mälus. */
function lastSeenKey(userId: string): string {
  return `rutm.notifications.lastSeen.${userId}`;
}

/** Inimeste nimed ID järgi ("Tiimikaaslane", kui nime ei leitud). */
async function loadNames(userIds: readonly string[]): Promise<Map<string, string>> {
  const { data } = await getSupabase()
    .from('profiles')
    .select('id, name')
    .in('id', [...new Set(userIds)]);
  return new Map((data ?? []).map((row) => [row.id, row.name]));
}

/** Trenni pealkiri ("Õhtune kõnd") ja hoogude koguarv. */
async function loadActivityInfo(activityId: string): Promise<{ title: string; total: number }> {
  const supabase = getSupabase();
  const [activity, reactions] = await Promise.all([
    supabase.from('activities').select('type, started_at').eq('id', activityId).maybeSingle(),
    supabase
      .from('reactions')
      .select('user_id', { count: 'exact', head: true })
      .eq('activity_id', activityId),
  ]);
  const title = activity.data
    ? activityTitle(activity.data.type, new Date(activity.data.started_at))
    : 'trenn';
  return { title, total: reactions.count ?? 1 };
}

/** Näitab teavituse; puuduv luba või muu tõrge ei tohi rakendust segada. */
async function show(notify: () => Promise<void>): Promise<void> {
  try {
    await notify();
  } catch (error) {
    console.warn('Teavituse näitamine ebaõnnestus:', error);
  }
}

/** Hood ühe trenni kohta üheks teavituseks: "Martin ja Kadri andsid sulle hoogu". */
async function showHoog(rows: readonly ReactionRow[]): Promise<void> {
  const names = await loadNames(rows.map((row) => row.user_id));
  const byActivity = new Map<string, string[]>();
  for (const row of rows) {
    const list = byActivity.get(row.activity_id) ?? [];
    list.push(names.get(row.user_id) ?? 'Tiimikaaslane');
    byActivity.set(row.activity_id, list);
  }
  for (const [activityId, from] of byActivity) {
    const { title, total } = await loadActivityInfo(activityId);
    await show(() => notifyHoog(from, title, total, activityId));
  }
}

/** Üks teavitus iga müksaja kohta (sama inimene saab müksata kord päevas). */
async function showNudges(rows: readonly NudgeRow[]): Promise<void> {
  const names = await loadNames(rows.map((row) => row.from_user));
  const senders = [...new Set(rows.map((row) => row.from_user))];
  for (const id of senders) {
    await show(() => notifyNudge(names.get(id) ?? 'Tiimikaaslane'));
  }
}

/**
 * Kuulab sisselogitud kasutaja hoogusid ja müksusid ning näitab nende kohta teavituse.
 * @param userId sisselogitud kasutaja ID; undefined, kui keegi pole sees
 *               (või seadistus on pooleli) – siis ei kuulata midagi.
 */
export function useTeamNotifications(userId: string | undefined): void {
  useEffect(() => {
    if (Platform.OS === 'web' || !userId) return;

    const supabase = getSupabase();
    let active = true;
    // Juba näidatud read, et Realtime ja avamisel kontroll sama asja kaks korda ei näitaks.
    const shown = new Set<string>();
    let lastSeen = new Date().toISOString();

    /** Jätab meelde uusima nähtud aja. */
    function markSeen(createdAt: string) {
      if (createdAt <= lastSeen) return;
      lastSeen = createdAt;
      AsyncStorage.setItem(lastSeenKey(userId!), createdAt).catch(() => {});
    }

    /** Jätab välja juba näidatud read ja märgib ülejäänud näidatuks. */
    function fresh<T>(rows: readonly T[], key: (row: T) => string): T[] {
      const result = rows.filter((row) => !shown.has(key(row)));
      result.forEach((row) => shown.add(key(row)));
      return result;
    }
    const reactionKey = (row: ReactionRow) => `hoog:${row.activity_id}:${row.user_id}`;
    const nudgeKey = (row: NudgeRow) => `nudge:${row.id}`;

    /** Hood ja müksud, mis tulid pärast viimast kontrolli. */
    async function catchUp() {
      const since = lastSeen;
      const [reactions, nudges] = await Promise.all([
        supabase
          .from('reactions')
          .select('*')
          .eq('owner_id', userId!)
          .gt('created_at', since)
          .order('created_at'),
        supabase
          .from('nudges')
          .select('*')
          .eq('to_user', userId!)
          .gt('created_at', since)
          .order('created_at'),
      ]);
      if (!active) return;

      const newReactions = fresh(reactions.data ?? [], reactionKey);
      const newNudges = fresh(nudges.data ?? [], nudgeKey);
      [...newReactions, ...newNudges].forEach((row) => markSeen(row.created_at));
      if (newReactions.length > 0) await showHoog(newReactions);
      if (newNudges.length > 0) await showNudges(newNudges);
    }

    // Esimesel korral selles seadmes alustame praegusest hetkest (vanu teavitusi ei näita).
    AsyncStorage.getItem(lastSeenKey(userId))
      .then((saved) => {
        if (saved) lastSeen = saved;
        else AsyncStorage.setItem(lastSeenKey(userId), lastSeen).catch(() => {});
        return catchUp();
      })
      .catch((error: unknown) => console.warn('Teavituste kontroll ebaõnnestus:', error));

    // 1. Rakendus lahti: uued read kohe Realtime'i kaudu (RLS lubab näha ainult enda omi).
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'reactions', filter: `owner_id=eq.${userId}` },
        (payload) => {
          const [row] = fresh([payload.new as ReactionRow], reactionKey);
          if (!row) return;
          markSeen(row.created_at);
          showHoog([row]).catch(() => {});
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'nudges', filter: `to_user=eq.${userId}` },
        (payload) => {
          const [row] = fresh([payload.new as NudgeRow], nudgeKey);
          if (!row) return;
          markSeen(row.created_at);
          showNudges([row]).catch(() => {});
        },
      )
      .subscribe();

    // 2. Rakendus tuli taustalt tagasi: vahepeal tulnud hood ja müksud.
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        catchUp().catch((error: unknown) =>
          console.warn('Teavituste kontroll ebaõnnestus:', error),
        );
      }
    });

    return () => {
      active = false;
      appState.remove();
      supabase.removeChannel(channel).catch(() => {});
    };
  }, [userId]);
}
