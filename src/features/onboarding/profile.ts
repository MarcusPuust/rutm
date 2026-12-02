/** Seadistuse andmete salvestamine enda profiili. Vastutaja: Liige 3. */
import { getSupabase } from '@/lib/supabase';
import type { ProfileUpdate } from '@/types/database';

/** Uuendab sisselogitud kasutaja profiilirida; vea korral viskab erandi. */
async function updateOwnProfile(values: ProfileUpdate): Promise<void> {
  const client = getSupabase();
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error('Kasutaja ei ole sisse logitud.');

  // single() annab vea ka siis, kui profiilirida ei leitud.
  const { error } = await client
    .from('profiles')
    .update(values)
    .eq('id', user.id)
    .select('id')
    .single();
  if (error) throw error;
}

/**
 * Salvestab nädala eesmärgi.
 * @param days aktiivseid päevi nädalas (2–5)
 */
export async function saveWeeklyGoal(days: number): Promise<void> {
  await updateOwnProfile({ weekly_goal_days: days });
}

/** Märgib seadistuse lõpetatuks. */
export async function completeOnboarding(): Promise<void> {
  await updateOwnProfile({ onboarding_completed_at: new Date().toISOString() });
}
