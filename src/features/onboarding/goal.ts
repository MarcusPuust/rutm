/** Nädala eesmärgi salvestamine profiili. Vastutaja: Liige 3. */
import { getSupabase } from '@/lib/supabase';

/**
 * Salvestab sisselogitud kasutaja nädala eesmärgi; vea korral viskab erandi.
 * @param days aktiivseid päevi nädalas (2–5)
 */
export async function saveWeeklyGoal(days: number): Promise<void> {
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
    .update({ weekly_goal_days: days })
    .eq('id', user.id)
    .select('id')
    .single();
  if (error) throw error;
}
