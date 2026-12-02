/** Ekraan 6: Terviseandmed. Vastutaja: Liige 3. */
import { useState } from 'react';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Icon, Screen, ScreenHeader, StepIndicator } from '@/components/ui';
import { Logo } from '@/features/onboarding/components/Logo';
import { colors, radius, spacing } from '@/theme';

const service = Platform.OS === 'android' ? 'Health Connect' : 'Apple Health';

function next() {
  router.push('/notifications');
}

/** TODO: päris ühendus vajab development buildi (lisa, mitte MVP). */
function connect() {
  Alert.alert(service, 'Terviseandmete ühendamine lisandub hiljem.');
  next();
}

/** Märkeruuduga rida; vajutada saab tervet rida. */
function CheckRow({ label }: { label: string }) {
  const [checked, setChecked] = useState(true);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={() => setChecked(!checked)}
      style={styles.row}
    >
      <AppText style={styles.rowLabel}>{label}</AppText>
      <View style={[styles.checkbox, checked && styles.checked]}>
        {checked && <Icon name="check" size={18} color={colors.surface} strokeWidth={3.5} />}
      </View>
    </Pressable>
  );
}

export default function HealthScreen() {
  return (
    <Screen scroll style={styles.screen}>
      <ScreenHeader
        center={<StepIndicator step={3} total={5} />}
        trailing={<Button variant="text" label="Hiljem" onPress={next} style={styles.later} />}
      />

      <Card style={styles.illustration}>
        <View style={styles.circle}>
          <Icon name="heart" size={40} />
        </View>
        <Icon name="swap" size={24} color={colors.muted} />
        <Logo size={96} />
      </Card>

      <View style={styles.intro}>
        <AppText variant="title">Ühenda terviseandmed</AppText>
        <AppText color="muted" style={styles.subtitle}>
          Ka kellaga või teistes äppides tehtud trennid teevad päeva täis.
        </AppText>
      </View>

      <Card style={styles.options}>
        <CheckRow label={`Salvesta Rütmi trennid ${service}i`} />
        <View style={styles.divider} />
        <CheckRow label="Loe teistes äppides ja kellas tehtud trenne" />
      </Card>

      <View style={styles.info}>
        <Icon name="info" color={colors.inkSoft} />
        <AppText color="inkSoft" style={styles.infoText}>
          Nõusoleku saad igal ajal seadetes tagasi võtta.
        </AppText>
      </View>

      <View style={styles.spacer} />
      <Button label={`Ühenda ${service}`} onPress={connect} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.lg, paddingBottom: spacing.xl },
  later: { paddingHorizontal: 0 },
  illustration: {
    height: 180,
    borderRadius: radius.cardLarge,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  circle: {
    width: 96,
    height: 96,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intro: { gap: spacing.md },
  subtitle: { fontSize: 16, lineHeight: 24 },
  options: { paddingVertical: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, minHeight: 60 },
  rowLabel: { flex: 1 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 3,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: colors.ink },
  divider: { height: 1, backgroundColor: colors.divider },
  info: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  infoText: { flex: 1, fontSize: 14 },
  spacer: { flex: 1 },
});
