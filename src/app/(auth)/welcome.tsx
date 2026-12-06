/** Ekraan 1: Alustus. Google'i ja e-posti kaudu sisselogimine. */
import { useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button } from '@/components/ui';
import { colors, spacing, sizes } from '@/theme';
import { accountErrorMessage, loginWithGoogle } from '@/features/auth';

const welcomeHero = require('../../../assets/images/welcome-hero.jpg');

/** Alustus: Google või e-post (login/register). */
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
    <View style={[styles.root, { paddingBottom: insets.bottom + spacing.xxl }]}>
      <View style={styles.hero}>
        <Image
          source={welcomeHero}
          style={styles.heroImage}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          accessibilityLabel="Jooksjad pargis"
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(238, 241, 234, 0)', 'rgba(238, 241, 234, 0.72)', colors.background]}
          locations={[0, 0.55, 1]}
          style={styles.fade}
        />
      </View>

      <View style={styles.content}>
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    flex: 1,
    minHeight: 280,
    width: '100%',
    overflow: 'hidden',
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '45%',
  },
  content: {
    width: '100%',
    maxWidth: sizes.buttonLarge * 7,
    alignSelf: 'center',
    paddingHorizontal: sizes.screenPadding,
    gap: spacing.xl,
    marginTop: -spacing.xxl,
  },
  brand: {
    gap: spacing.sm,
  },
  actions: { gap: spacing.lg },
  google: { backgroundColor: colors.surface, borderColor: colors.border },
  legal: { textAlign: 'center', paddingHorizontal: spacing.xl },
  link: { textDecorationLine: 'underline' },
  disabled: { opacity: 0.5 },
});
