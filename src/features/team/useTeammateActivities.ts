/**
 * Tiimikaaslaste tiimiga jagatud trennid voo jaoks (tabel activities).
 * Vastutaja: Liige 6
 *
 * Kasutaja enda trennid tulevad Liige 5 andmeallikast (useActivities).
 * RLS annab teise inimese trenni ainult siis, kui see on tiimiga jagatud
 * ja ta on kasutaja tiimikaaslane.
 */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { activityFromRow, addDays } from '@/features/activities';
import { getSupabase } from '@/lib/supabase';
import type { Activity } from '@/types';
import { FEED_DAYS } from './feed';

const EMPTY: Activity[] = [];

/**
 * Laeb tiimikaaslaste jagatud trennid voo perioodist (viimased FEED_DAYS päeva).
 * Periood katab ka käesoleva nädala.
 * @param teammateIds tiimikaaslaste ID-d (ilma kasutaja endata)
 */
async function loadTeammateActivities(teammateIds: readonly string[]): Promise<Activity[]> {
  if (teammateIds.length === 0) return [];
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const { data, error } = await getSupabase()
    .from('activities')
    .select('*')
    .in('user_id', [...teammateIds])
    .eq('shared_to_team', true)
    .gte('started_at', addDays(since, -FEED_DAYS).toISOString())
    .order('started_at', { ascending: false });
  if (error) throw error;
  return data.map(activityFromRow);
}

/**
 * Tiimikaaslaste jagatud trennid; värskendatakse iga kord, kui ekraan avatakse.
 * Vea korral jäävad nähtavale eelmised andmed (või tühi nimekiri).
 * @param teammateIds tiimikaaslaste ID-d; tühi nimekiri, kuni tiim pole laaditud
 */
export function useTeammateActivities(teammateIds: readonly string[]): Activity[] {
  const key = [...teammateIds].sort().join(',');
  const [state, setState] = useState<{ key: string; activities: Activity[] } | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const ids = key ? key.split(',') : [];
      loadTeammateActivities(ids)
        .then((activities) => {
          if (active) setState({ key, activities });
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [key]),
  );

  // Teise tiimi (või kasutaja) trenne ei näidata, kuni uued on laaditud
  return state?.key === key ? state.activities : EMPTY;
}
