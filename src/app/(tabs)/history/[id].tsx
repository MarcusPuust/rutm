/**
 * Ekraan 14: varasema treeningu kokkuvõte.
 * Vastutaja: Liige 5
 *
 * Kuvab Supabase'is salvestatud treeningu andmeid
 * ajaloo nimekirjast saadud treeningu ID alusel.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { AppText, Button, Screen, ScreenHeader } from '@/components/ui';
import { useActivityHistory } from '@/features/activities';
import { ActivitySummary } from '@/features/activities/components/ActivitySummary';
import { useProfile } from '@/features/profile';
import { colors } from '@/theme';

export default function ActivityDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const { activities, loading, error, retry } = useActivityHistory();

  const { state: profileState, retry: retryProfile } = useProfile();

  /** Naaseb ajalukku ka siis, kui ekraan avati otse lingiga. */
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/history');
  };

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

  // Enne andmete laadimise lõppu ei saa otsustada,
  // kas küsitud treening on andmebaasis olemas.
  if (loading || profileState.status !== 'ready') {
    return (
      <Screen>
        <ScreenHeader onLeadingPress={back} />
        <ActivityIndicator color={colors.ink} accessibilityLabel="Treeningu laadimine" />
      </Screen>
    );
  }

  const activity = activities.find((item) => item.id === id);

  if (!activity) {
    return (
      <Screen>
        <ScreenHeader onLeadingPress={back} />
        <AppText variant="title">Trenni ei leitud</AppText>
        <Button label="Tagasi ajalukku" onPress={back} />
      </Screen>
    );
  }

  const goal = {
    weeklyGoalDays: profileState.profile.weekly_goal_days,
    minMinutes: profileState.profile.min_minutes,
  };

  // Kasutame sama kokkuvõtte komponenti mis uue trenni
  // puhul, kuid ajaloo detailvaade on ainult vaatamiseks.
  return (
    <ActivitySummary
      key={activity.id}
      activity={activity}
      activities={activities}
      goal={goal}
      onBack={back}
    />
  );
}
