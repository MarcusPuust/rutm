/** Ekraan 1: Alustus. Google'i ja e-posti kaudu sisselogimine. */
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Screen } from '@/components/ui';
import { colors, spacing, sizes } from '@/theme';
import { accountErrorMessage, loginWithGoogle } from '@/features/auth';

/** Apple ja foto lisanduvad hiljem. */
export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);

  async function signInWithGoogle(): Promise<void> {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      await loginWithGoogle();
    } catch (cause) {
      setError(accountErrorMessage(cause));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <Screen scroll style={[styles.screen, { paddingBottom: insets.bottom + spacing.xxl }]}>
      <View style={styles.brand}>
        <AppText variant="hero" accessibilityRole="header">
          Rütm
        </AppText>
        <AppText variant="heading" color="inkSoft">
          Järjepidevus enne kiirust.
        </AppText>
      </View>

      <View style={styles.actions}>
        <Button
          label="Jätka Apple’iga"
          variant="dark"
          disabled
          accessibilityState={{ disabled: true }}
          style={styles.disabled}
        />
        <Button
          label={busy ? 'Palun oota…' : 'Jätka Google’iga'}
          variant="secondary"
          style={[styles.google, busy && styles.disabled]}
          onPress={() => void signInWithGoogle()}
          disabled={busy}
          accessibilityState={{ disabled: busy, busy }}
        />
        {error && (
          <AppText color="danger" accessibilityRole="alert">
            {error}
          </AppText>
        )}
        <Button
          label="Registreeru e-postiga"
          disabled={busy}
          onPress={() => router.push('/register')}
        />
      </View>

      <Button
        label="Konto juba olemas? Logi sisse"
        variant="text"
        disabled={busy}
        onPress={() => router.push('/login')}
      />

      <AppText variant="caption" color="inkSoft" style={styles.legal}>
        Jätkates nõustud{' '}
        <AppText variant="caption" color="inkSoft" style={styles.link}>
          kasutustingimustega
        </AppText>{' '}
        ja{' '}
        <AppText variant="caption" color="inkSoft" style={styles.link}>
          privaatsuspoliitikaga.
        </AppText>
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    width: '100%',
    maxWidth: sizes.buttonLarge * 7,
    alignSelf: 'center',
    paddingTop: spacing.xxl,
    gap: spacing.xl,
  },
  brand: {
    flex: 1,
    justifyContent: 'flex-end',
    minHeight: sizes.buttonLarge * 4,
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },
  actions: { gap: spacing.lg },
  google: { backgroundColor: colors.surface, borderColor: colors.border },
  legal: { textAlign: 'center', paddingTop: spacing.lg, paddingHorizontal: spacing.xl },
  link: { textDecorationLine: 'underline' },
  disabled: { opacity: 0.5 },
});
