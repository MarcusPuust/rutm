/**
 * Liikme rida tiimi ülevaates: pilt, nimi, nädala 7 päeva ribadena ja paremal
 * kas "2 / 3" või nupp "Müksa".
 * Vastutaja: Liige 6
 */
import { StyleSheet, View } from 'react-native';
import { AppText, Avatar, Button } from '@/components/ui';
import { colors, radius, sizes, spacing } from '@/theme';
import type { MemberWeek } from '../hooks';

const dayNames = [
  'esmaspäev',
  'teisipäev',
  'kolmapäev',
  'neljapäev',
  'reede',
  'laupäev',
  'pühapäev',
];

type Props = {
  member: MemberWeek;
  /** Viimane rida – ilma alumise eraldusjooneta */
  last?: boolean;
  onNudge: () => void;
};

export function MemberRow({ member, last = false, onNudge }: Props) {
  const { profile, isMe, days, activeDays, goalDays } = member;
  const done = days
    .map((status, i) => (status === 'done' ? dayNames[i] : null))
    .filter(Boolean)
    .join(', ');

  return (
    <View style={[styles.row, !last && styles.divider]}>
      <Avatar name={profile.name} imageUrl={profile.avatarUrl} size={48} />
      <View
        style={styles.middle}
        accessible
        accessibilityLabel={`${profile.name}${isMe ? ', sina' : ''}: ${activeDays} päeva ${goalDays}-st${done ? `, täis: ${done}` : ''}`}
      >
        <AppText variant="heading" style={styles.name} numberOfLines={1}>
          {profile.name}
          {isMe ? ' (sina)' : ''}
        </AppText>
        <View style={styles.bars}>
          {days.map((status, i) => (
            <View key={dayNames[i]} style={[styles.bar, status === 'done' && styles.barDone]} />
          ))}
        </View>
      </View>
      {member.offerNudge ? (
        <Button
          label={member.nudgedToday ? 'Müksatud' : 'Müksa'}
          variant="secondary"
          disabled={member.nudgedToday}
          accessibilityLabel={
            member.nudgedToday ? `${profile.name} on täna müksatud` : `Müksa ${profile.name}`
          }
          accessibilityState={{ disabled: member.nudgedToday }}
          onPress={onNudge}
          style={[styles.nudge, member.nudgedToday && styles.nudged]}
        />
      ) : (
        <AppText color="inkSoft" style={styles.count}>
          {activeDays} / {goalDays}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.lg,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  middle: { flex: 1, gap: spacing.sm },
  name: { fontSize: 18 },
  bars: { flexDirection: 'row', gap: spacing.xs },
  bar: {
    flex: 1,
    maxWidth: 28,
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
  },
  barDone: { backgroundColor: colors.accent },
  count: { fontSize: 17 },
  nudge: { height: sizes.touch + 4, paddingHorizontal: spacing.xl },
  nudged: { opacity: 0.5 },
});
