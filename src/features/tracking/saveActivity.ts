import { getSupabase } from '@/lib/supabase';
import type { Activity } from '@/types';
import type { NewActivityPayload } from './useWorkoutTracker';

export async function saveActivityToSupabase(
  payload: NewActivityPayload,
  sharedToTeam = true
): Promise<Activity> {
  const supabase = getSupabase();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Kasutaja pole sisse logitud.');
  }

  const { data, error } = await supabase
    .from('activities')
    .insert({
      user_id: user.id,
      type: payload.type,
      started_at: payload.startedAt,
      duration_seconds: payload.durationSeconds,
      distance_meters: payload.distanceMeters,
      route: payload.route,
      splits: payload.splits,
      shared_to_team: sharedToTeam,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? 'Trenni salvestamine ebaõnnestus.');
  }

  return {
    id: data.id,
    userId: data.user_id,
    type: data.type,
    startedAt: data.started_at,
    durationSeconds: data.duration_seconds,
    distanceMeters: data.distance_meters,
    route: data.route,
    splits: data.splits,
    sharedToTeam: data.shared_to_team,
  };
}