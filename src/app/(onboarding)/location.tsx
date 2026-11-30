/** Ekraan 5: Asukoht. Vastutaja: Liige 3. */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Icon, Screen, ScreenHeader, StepIndicator } from '@/components/ui';
import { requestLocationPermission } from '@/features/onboarding';
import { colors, radius, spacing } from '@/theme';

const benefits = [
  'Asukohta kasutame ainult trenni ajal.',
  'Kui telefon on taskus ja ekraan lukus, palume hiljem ka „Alati“ luba.',
];

function next() {
  router.push('/health');
}

async function allow() {
  await requestLocationPermission();
  next();
}

export default function LocationScreen() {
  return (
    <Screen style={styles.screen}>
      <ScreenHeader
        center={<StepIndicator step={2} total={5} />}
        trailing={<Button variant="text" label="Hiljem" onPress={next} style={styles.later} />}
      />

      <Card style={styles.illustration}>
        <View style={styles.circle}>
          <Icon name="location" size={40} />
        </View>
      </Card>

      <View style={styles.intro}>
        <AppText variant="title">Luba asukoht, et trenn salvestuks</AppText>
        <AppText color="muted" style={styles.subtitle}>
          GPS-i abil mõõdame distantsi, tempot ja joonistame marsruudi kaardile.
        </AppText>
      </View>

      <View style={styles.benefits}>
        {benefits.map((benefit) => (
          <View key={benefit} style={styles.benefit}>
            <Icon name="check" />
            <AppText style={styles.benefitText}>{benefit}</AppText>
          </View>
        ))}
      </View>

      <View style={styles.spacer} />
      <Button label="Luba asukoht" onPress={allow} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.lg, paddingBottom: spacing.xl },
  later: { paddingHorizontal: 0 },
  illustration: {
    height: 220,
    borderRadius: radius.cardLarge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: 120,
    height: 120,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intro: { gap: spacing.md },
  subtitle: { fontSize: 17, lineHeight: 24 },
  benefits: { gap: spacing.lg },
  benefit: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  benefitText: { flex: 1, fontSize: 16, lineHeight: 22 },
  spacer: { flex: 1 },
});
