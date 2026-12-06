/**
 * Ekraan 14: uue treeningu kokkuvõte.
 * Vastutaja: Liige 5
 *
 * Treening on Liikme 4 poolt juba Supabase'i salvestatud.
 * Siin kuvatakse selle andmed, kasutaja progress ning
 * võimaldatakse muuta treeningu tiimile jagamise väärtust.
 */
import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { AppText, Button, Screen, ScreenHeader } from '@/components/ui';
import { useActivityHistory, updateActivitySharing } from '@/features/activities';
import { ActivitySummary } from '@/features/activities/components/ActivitySummary';
import { useProfile } from '@/features/profile';
import { colors } from '@/theme';
import type { Activity } from '@/types';

/**
 * Loeb navigatsiooniga kaasa antud treeningu ID.
 *
 * Ülejäänud andmed loetakse Supabase'ist, et kuvada
 * andmebaasis tegelikult salvestatud väärtusi.
 */
function getActivityId(raw: string | string[] | undefined): string | null {
  if (typeof raw !== 'string') return null;

  try {
    const value: unknown = JSON.parse(raw);

    if (
      typeof value === 'object' &&
      value !== null &&
      'id' in value &&
      typeof value.id === 'string'
    ) {
      return value.id;
    }
  } catch {
    // Vigane navigatsiooniparameeter ei tohi rakendust sulgeda.
  }

  return null;
}

export default function SummaryScreen() {
  const params = useLocalSearchParams<{
    activity?: string;
  }>();

  const activityId = getActivityId(params.activity);

  const { activities, loading, error, retry } = useActivityHistory();

  const { state: profileState, retry: retryProfile } = useProfile();

  const [saving, setSaving] = useState(false);
  const [sharingError, setSharingError] = useState<string | null>(null);

  const back = () => {
    if (!saving) router.dismissTo('/');
  };

  /**
   * Uuendab ainult olemasoleva treeningu jagamise väärtust.
   *
   * Uut andmebaasikirjet ei looda, sest treening salvestati
   * juba aktiivse treeningu lõpetamisel.
   */
  async function finish(finished: Activity): Promise<void> {
    if (saving) return;

    setSaving(true);
    setSharingError(null);

    try {
      const original = activities.find((item) => item.id === finished.id);

      // Väldime tarbetut andmebaasipäringut,
      // kui kasutaja jagamise väärtust ei muutnud.
      if (original?.sharedToTeam !== finished.sharedToTeam) {
        await updateActivitySharing(finished.id, finished.userId, finished.sharedToTeam);
      }

      router.dismissTo('/');
    } catch {
      // Treening ise on juba salvestatud. Kasutaja saab
      // ebaõnnestunud jagamise muudatust uuesti proovida.
      setSharingError('Jagamise muutmine ebaõnnestus. Proovi uuesti.');
    } finally {
      setSaving(false);
    }
  }

  const errorMessage = error ?? (profileState.status === 'error' ? profileState.message : null);

  if (errorMessage) {
    return (
      <Screen>
        <ScreenHeader onLeadingPress={back} />
        <AppText color="muted" accessibilityRole="alert">
          {errorMessage}
        </AppText>
        <Button
          label="Proovi uuesti"
          onPress={() => {
            retry();
            retryProfile();
          }}
        />
      </Screen>
    );
  }

  if (profileState.status === 'signed-out') {
    return (
      <Screen>
        <ScreenHeader onLeadingPress={back} />
        <AppText color="muted">Treeningu vaatamiseks logi sisse.</AppText>
      </Screen>
    );
  }

  if (loading || profileState.status !== 'ready') {
    return (
      <Screen>
        <ScreenHeader onLeadingPress={back} />
        <ActivityIndicator color={colors.ink} accessibilityLabel="Treeningu laadimine" />
      </Screen>
    );
  }

  const activity = activities.find((item) => item.id === activityId);

  if (!activity) {
    return (
      <Screen>
        <ScreenHeader onLeadingPress={back} />
        <AppText variant="title">Trenni ei leitud</AppText>
        <Button label="Proovi uuesti" onPress={retry} />
        <Button label="Tagasi avalehele" variant="secondary" onPress={back} />
      </Screen>
    );
  }

  const goal = {
    weeklyGoalDays: profileState.profile.weekly_goal_days,
    minMinutes: profileState.profile.min_minutes,
  };

  return (
    <ActivitySummary
      key={activity.id}
      activity={activity}
      activities={activities}
      goal={goal}
      onBack={back}
      onDone={(finished) => {
        void finish(finished);
      }}
      saving={saving}
      sharingError={sharingError}
    />
  );
}
