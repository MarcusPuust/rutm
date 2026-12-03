/**
 * Tume kaart tiimi nädalaga: "6 / 9", edenemisriba ja ühise eesmärgi selgitus.
 * Vastutaja: Liige 6
 */
import { StyleSheet, View } from 'react-native';
import { AppText, Card } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import type { TeamWeek } from '../progress';

type Props = {
  week: TeamWeek;
  /** "nädal lõpeb 4 päeva pärast" */
  weekEnds: string;
  /** "Ühine eesmärk: igaüks 3 päeva. …" */
  goalText: string;
};

export function TeamWeekCard({ week, weekEnds, goalText }: Props) {
  return (
    <Card variant="dark" style={styles.card}>
      <View style={styles.top}>
        <AppText
          variant="hero"
          color="onDark"
          accessibilityLabel={`Tiimil ${week.activeDays} päeva ${week.goalDays}-st`}
        >
          {week.activeDays} / {week.goalDays}
        </AppText>
        <AppText color="onDarkMuted" style={styles.weekEnds}>
          {weekEnds}
        </AppText>
      </View>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: week.goalDays, now: week.activeDays }}
      >
        <View style={[styles.fill, { width: `${Math.min(1, week.ratio) * 100}%` }]} />
      </View>
      <AppText color="onDark" style={styles.text}>
        {goalText}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.cardLarge, gap: spacing.xl, padding: spacing.xxl },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  weekEnds: { paddingBottom: spacing.sm },
  track: {
    height: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.inkRaised,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.accent },
  text: { fontSize: 17, lineHeight: 24 },
});
