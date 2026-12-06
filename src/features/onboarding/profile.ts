/** Seadistuse andmete salvestamine enda profiili. Vastutaja: Liige 3. */
import { useEffect, useMemo, useState } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { ProfileUpdate } from '@/types/database';

const completionListeners = new Set<(userId: string) => void>();

/** Kontrollib seadistust konto vahetumisel; lõpetamise järel ei ole uut sisselogimist vaja. */
export function useOnboardingStatus(userId: string | undefined) {
  const [attempt, setAttempt] = useState(0);
  // Uus päring eristab ka sama konto uuesti sisselogimist ja käsitsi korduskatset.
  const request = useMemo(() => ({ userId, attempt }), [userId, attempt]);
  const [state, setState] = useState<{
    request: typeof request;
    completed: boolean;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!request.userId) return;
    const accountId = request.userId;
    let active = true;
    let finished = false;

    const onComplete = (completedUserId: string) => {
      if (!active || completedUserId !== accountId) return;
      finished = true;
      setState({ request, completed: true, error: null });
    };
    completionListeners.add(onComplete);

    async function load(): Promise<void> {
      try {
        const { data, error } = await getSupabase()
          .from('profiles')
          .select('onboarding_completed_at')
          .eq('id', accountId)
          .single();
        // Aeglane algpäring ei tohi lõpetamise teadet ega uut kontot üle kirjutada.
        if (!active || finished) return;
        if (error) throw error;
        setState({ request, completed: data.onboarding_completed_at !== null, error: null });
      } catch {
        if (!active || finished) return;
        setState({
          request,
          completed: false,
          error: 'Seadistuse kontrollimine ebaõnnestus. Kontrolli ühendust ja proovi uuesti.',
        });
      }
    }
    void load();

    return () => {
      active = false;
      completionListeners.delete(onComplete);
    };
  }, [request]);

  const current = state?.request === request ? state : null;
  return {
    completed: current?.completed ?? false,
    loading: Boolean(userId) && current === null,
    error: current?.error ?? null,
    retry: () => setAttempt((value) => value + 1),
  };
}

/** Uuendab sisselogitud kasutaja profiilirida; vea korral viskab erandi. */
async function updateOwnProfile(values: ProfileUpdate): Promise<string> {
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
  return user.id;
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
  const userId = await updateOwnProfile({ onboarding_completed_at: new Date().toISOString() });
  completionListeners.forEach((listener) => listener(userId));
}
