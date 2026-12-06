/**
 * Treeningute andmeallikas.
 * Vastutaja: Liige 5
 *
 * Kasutaja treeningute lugemine ja tiimile jagamise haldamine
 * Supabase'i kaudu. Uue treeningu salvestamise eest vastutab
 * tracking moodul (Liige 4).
 */
import { getSupabase } from '@/lib/supabase';
import type { Activity } from '@/types';
import type { ActivityRow } from '@/types/database';

/**
 * Teisendab Supabase'i andmebaasirea rakenduse Activity tüübiks.
 *
 * Andmebaasis kasutatakse snake_case nimetusi, rakenduses
 * camelCase nimetusi. Teisendamine ühes kohas võimaldab
 * ülejäänud rakendusel kasutada ühtset andmemudelit.
 */
export function activityFromRow(row: ActivityRow): Activity {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    startedAt: row.started_at,
    durationSeconds: row.duration_seconds,
    distanceMeters: row.distance_meters,
    route: row.route,
    splits: row.splits,
    sharedToTeam: row.shared_to_team,
  };
}

/**
 * Laeb kasutaja enda treeningud, alustades kõige uuemast.
 *
 * Täielikku treeningute ajalugu vajavad nii ajaloo vaade
 * kui ka järjestikuste edukate nädalate ehk rütmi arvutus.
 *
 * @param userId - Autentitud kasutaja ID.
 * @returns Kasutaja treeningute nimekiri.
 */
export async function loadOwnActivities(userId: string): Promise<Activity[]> {
  const supabase = getSupabase();
  const activities: Activity[] = [];
  const pageSize = 500;

  // Andmed laaditakse osade kaupa, et Supabase'i päringulimiit
  // ei jätaks pikema treeninguajaloo korral vanemaid trenne välja.
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      // RLS lubab lugeda ka tiimikaaslaste jagatud trenne.
      // Isikliku statistika jaoks küsime ainult enda trenne.
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`Treeningute laadimine ebaõnnestus: ${error.message}`);
    }

    activities.push(...data.map(activityFromRow));

    // Viimasel lehel on vähem kirjeid kui määratud lehe suurus.
    if (data.length < pageSize) break;
  }

  return activities;
}

/**
 * Uuendab olemasoleva treeningu tiimile jagamise väärtust.
 *
 * Treening on kokkuvõtte avamise hetkeks juba salvestatud.
 * Seetõttu uuendame olemasolevat kirjet ega loo uut trenni.
 *
 * @param activityId - Salvestatud treeningu ID.
 * @param userId - Treeningu omaniku ID.
 * @param sharedToTeam - Kas treening on tiimivoos nähtav.
 * @returns Uuendatud treeningu andmed.
 */
export async function updateActivitySharing(
  activityId: string,
  userId: string,
  sharedToTeam: boolean,
): Promise<Activity> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from('activities')
    .update({ shared_to_team: sharedToTeam })
    .eq('id', activityId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Treeningu jagamise muutmine ebaõnnestus.');
  }

  return activityFromRow(data);
}
