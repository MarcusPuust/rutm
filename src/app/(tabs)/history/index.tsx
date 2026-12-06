/**
 * Ekraan 15: Ajalugu.
 * Vastutaja: Liige 5
 *
 * Ühendab ajaloo kasutajaliidese Supabase'ist laaditud
 * treeningute, kasutaja liikumiseesmärkide ja navigatsiooniga.
 */
import { router } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { AppText, Button, Screen } from '@/components/ui';
import { useActivityHistory } from '@/features/activities';
import { ActivityHistory } from '@/features/activities/components/ActivityHistory';
import { useProfile } from '@/features/profile';
import { colors, spacing } from '@/theme';

export default function HistoryScreen() {
  const { activities, loading, error, retry } = useActivityHistory();

  const { state: profileState, retry: retryProfile } = useProfile();

  const errorMessage = error ?? (profileState.status === 'error' ? profileState.message : null);

  // Võrgutõrget ei käsitleta tühja treeninguajaloona,
  // sest see annaks kasutajale eksitava statistika.
  if (errorMessage) {
    return (
      <Screen style={{ paddingTop: spacing.lg }}>
        <AppText variant="title">Ajalugu</AppText>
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
      <Screen style={{ paddingTop: spacing.lg }}>
        <AppText variant="title">Ajalugu</AppText>
        <AppText color="muted">Treeningute vaatamiseks logi sisse.</AppText>
      </Screen>
    );
  }

  // Statistikat saab korrektselt arvutada alles siis,
  // kui nii treeningud kui ka kasutaja eesmärgid on laaditud.
  if (loading || profileState.status !== 'ready') {
    return (
      <Screen style={{ paddingTop: spacing.lg }}>
        <AppText variant="title">Ajalugu</AppText>
        <ActivityIndicator color={colors.ink} accessibilityLabel="Treeningute laadimine" />
      </Screen>
    );
  }

  const goal = {
    weeklyGoalDays: profileState.profile.weekly_goal_days,
    minMinutes: profileState.profile.min_minutes,
  };

  return (
    <ActivityHistory
      activities={activities}
      goal={goal}
      onOpen={(id) =>
        router.push({
          pathname: '/history/[id]',
          params: { id },
        })
      }
    />
  );
}
