/** Ekraan 1: Alustus. Kõik nupud avavad praegu näidisandmetega Täna-ekraani. */
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Screen } from '@/components/ui';
import { colors, spacing, sizes } from '@/theme';

/** Ainult kujundus ja navigeerimine; foto ning autentimine lisanduvad hiljem. */
export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const continueToApp = () => router.replace('/');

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
        <Button label="Jätka Apple’iga" variant="dark" onPress={continueToApp} />
        <Button
          label="Jätka Google’iga"
          variant="secondary"
          style={styles.google}
          onPress={continueToApp}
        />
        <Button label="Registreeru e-postiga" onPress={continueToApp} />
      </View>

      <Button label="Konto juba olemas? Logi sisse" variant="text" onPress={continueToApp} />

      <AppText variant="caption" color="inkSoft" style={styles.legal}>
        Jätkates nõustud{' '}
        <AppText
          variant="caption"
          color="inkSoft"
          accessibilityRole="link"
          onPress={continueToApp}
          style={styles.link}
        >
          kasutustingimustega
        </AppText>{' '}
        ja{' '}
        <AppText
          variant="caption"
          color="inkSoft"
          accessibilityRole="link"
          onPress={continueToApp}
          style={styles.link}
        >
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
});
