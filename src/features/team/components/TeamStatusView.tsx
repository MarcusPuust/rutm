/**
 * Mida tiimi ekraan näitab, kui tiim alles laeb, laadimine ebaõnnestus või tiimi pole.
 * Vastutaja: Liige 6
 */
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { AppText, Button, Card, Screen } from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { TeamStatus } from '../hooks';

type Props = {
  status: TeamStatus;
  retry: () => void;
};

export function TeamStatusView({ status, retry }: Props) {
  return (
    <Screen style={styles.screen}>
      <AppText variant="title" accessibilityRole="header">
        Tiim
      </AppText>
      {status.status === 'loading' && (
        <ActivityIndicator color={colors.ink} accessibilityLabel="Tiimi laadimine" />
      )}
      {status.status === 'error' && (
        <Card style={styles.card}>
          <AppText color="muted" accessibilityRole="alert">
            Tiimi laadimine ebaõnnestus. Kontrolli ühendust ja proovi uuesti.
          </AppText>
          <Button variant="secondary" label="Proovi uuesti" onPress={retry} />
        </Card>
      )}
      {status.status === 'no-team' && (
        <Pressable accessibilityRole="button" onPress={() => router.push('/invite')}>
          <Card style={styles.card}>
            <AppText variant="heading">Sul pole veel tiimi</AppText>
            <AppText color="muted">Loo tiim või liitu sõpradega kutsekoodiga.</AppText>
          </Card>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.xxl, gap: spacing.xl },
  card: { gap: spacing.md },
});
