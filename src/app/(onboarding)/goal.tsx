/** Ekraan 4: Nädala eesmärk. Vastutaja: Liige 3. */
import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Screen, ScreenHeader, StepIndicator } from '@/components/ui';
import { saveWeeklyGoal } from '@/features/onboarding';
import { colors, fonts, radius, spacing } from '@/theme';

const goals = [
  { days: 2, label: 'Rahulik algus', note: 'rahulik algus, mida on lihtne hoida.' },
  { days: 3, label: 'Hea rütm', note: 'kõige levinum valik, hoiab rütmi ilma ülekoormuseta.' },
  { days: 4, label: 'Aktiivne', note: 'hea valik, kui liigud juba regulaarselt.' },
  { days: 5, label: 'Pühendunud', note: 'neile, kelle jaoks on liikumine osa argipäevast.' },
];

const weekDays = [1, 2, 3, 4, 5, 6, 7];

export default function GoalScreen() {
  const [selected, setSelected] = useState(goals[1]);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function next() {
    setSaving(true);
    setFailed(false);
    try {
      await saveWeeklyGoal(selected.days);
      router.push('/location');
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen scroll style={styles.screen}>
      <ScreenHeader center={<StepIndicator step={1} total={5} />} />

      <View style={styles.intro}>
        <AppText variant="title">Mitu päeva nädalas tahad liikuda?</AppText>
        <AppText color="muted" style={styles.subtitle}>
          Päev loeb, kui liigud vähemalt 15 minutit. Eesmärki saad hiljem muuta.
        </AppText>
      </View>

      <View style={styles.grid}>
        {goals.map((goal) => {
          const active = goal.days === selected.days;
          return (
            <Pressable
              key={goal.days}
              accessibilityRole="radio"
              accessibilityLabel={`${goal.days} päeva, ${goal.label}`}
              accessibilityState={{ checked: active }}
              disabled={saving}
              onPress={() => setSelected(goal)}
              style={[styles.option, active && styles.optionActive]}
            >
              <AppText style={styles.number}>{goal.days}</AppText>
              <AppText style={styles.optionLabel}>{goal.label}</AppText>
            </Pressable>
          );
        })}
      </View>

      <Card style={styles.summary}>
        <View style={styles.week}>
          {weekDays.map((day) => (
            <View key={day} style={[styles.day, day <= selected.days && styles.dayFilled]} />
          ))}
        </View>
        <AppText color="inkSoft" style={styles.note}>
          {selected.days} päeva nädalas – {selected.note}
        </AppText>
      </Card>

      <View style={styles.spacer} />
      {failed && (
        <AppText color="danger" accessibilityRole="alert">
          Eesmärgi salvestamine ebaõnnestus. Kontrolli ühendust ja proovi uuesti.
        </AppText>
      )}
      <Button
        label={saving ? 'Palun oota…' : 'Edasi'}
        onPress={next}
        disabled={saving}
        style={saving && styles.disabled}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.lg, paddingBottom: spacing.xl },
  intro: { gap: spacing.md },
  subtitle: { fontSize: 17, lineHeight: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  option: {
    flexBasis: '45%',
    flexGrow: 1,
    padding: spacing.lg,
    gap: spacing.xs,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.cardLarge,
    backgroundColor: colors.surface,
  },
  optionActive: { borderColor: colors.ink, backgroundColor: colors.accent },
  number: { fontFamily: fonts.display, fontSize: 40 },
  optionLabel: { fontFamily: fonts.bodyMedium },
  summary: { gap: spacing.md },
  week: { flexDirection: 'row', gap: 6 },
  day: {
    flex: 1,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.muted,
    opacity: 0.6,
  },
  dayFilled: { opacity: 1, borderWidth: 0, backgroundColor: colors.accent },
  note: { lineHeight: 21 },
  spacer: { flex: 1 },
  disabled: { opacity: 0.5 },
});
