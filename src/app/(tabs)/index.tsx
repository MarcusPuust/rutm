/** Ekraan 9: Täna. Vastutaja: Liige 3. */
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Avatar, Card, Screen, WeekDots } from '@/components/ui';
import { demoProfile, getStreak, getWeekProgress, useActivities } from '@/features/activities';
import { mockProfiles, mockTeam } from '@/mocks/data';
import { colors, fonts, radius, sizes, spacing } from '@/theme';

/** Kasutaja esitäht tumedas ringis; avab profiili. */
function ProfileButton({ name }: { name: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Profiil"
      onPress={() => router.push('/profile')}
      style={styles.profileButton}
    >
      <AppText variant="heading" color="onDark">
        {name.charAt(0).toUpperCase()}
      </AppText>
    </Pressable>
  );
}

/** Tiimi ühine eesmärk; avab tiimi vaate. Kasutaja ise on viimane, nagu disainis. */
function TeamCard({ userId }: { userId: string }) {
  const members = mockProfiles
    .filter((profile) => mockTeam.memberIds.includes(profile.id))
    .sort((a, b) => Number(a.id === userId) - Number(b.id === userId));
  // TODO (Liige 6): tiimi nädala progress
  const progress = 0;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push('/team')}>
      <Card style={styles.teamCard}>
        <View style={styles.row}>
          <AppText variant="heading">{mockTeam.name}</AppText>
          <AppText variant="label" color="muted">
            ühine eesmärk
          </AppText>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        <View style={styles.row}>
          <View style={styles.avatars}>
            {members.map((member, index) => (
              <View key={member.id} style={index > 0 && styles.overlap}>
                <Avatar name={member.name} imageUrl={member.avatarUrl} size={36} />
              </View>
            ))}
          </View>
          <AppText>
            <AppText style={styles.bold}>– / –</AppText> aktiivset päeva
          </AppText>
        </View>
      </Card>
    </Pressable>
  );
}

export default function TodayScreen() {
  const activities = useActivities();
  const streak = getStreak(activities, demoProfile);
  const week = getWeekProgress(activities, demoProfile);
  const daysLeft = week.days.filter((day) => day === 'today' || day === 'future').length;

  return (
    <Screen scroll style={styles.screen}>
      <View style={styles.row}>
        <AppText variant="title">Rütm</AppText>
        <ProfileButton name={demoProfile.name} />
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.push('/history')}>
        <Card variant="dark" style={styles.rhythmCard}>
          <View>
            <AppText variant="label" color="onDarkMuted" style={styles.overline}>
              Sinu rütm
            </AppText>
            <AppText
              variant="hero"
              color="onDark"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {streak} {streak === 1 ? 'nädal' : 'nädalat'}
            </AppText>
            <AppText color="onDark">järjest eesmärk täis</AppText>
          </View>
          <WeekDots days={week.days} />
          <View style={styles.row}>
            <AppText color="onDark">
              Sel nädalal{' '}
              <AppText color="onDark" style={styles.bold}>
                {week.activeDays} / {week.goalDays}
              </AppText>{' '}
              päeva
            </AppText>
            <AppText color="onDarkMuted">
              {daysLeft} {daysLeft === 1 ? 'päev' : 'päeva'} jäänud
            </AppText>
          </View>
        </Card>
      </Pressable>

      <TeamCard userId={demoProfile.id} />

      <AppText color="inkSoft" style={styles.note}>
        Ükskõik kui kiiresti või kaugele – {demoProfile.minMinutes} minutit liikumist teeb päeva
        täis.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.lg, paddingBottom: spacing.xl },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  profileButton: {
    width: sizes.touch,
    height: sizes.touch,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rhythmCard: { borderRadius: radius.cardLarge, gap: spacing.xl },
  overline: { textTransform: 'uppercase', letterSpacing: 1.5 },
  bold: { fontFamily: fonts.bodySemiBold },
  teamCard: { gap: spacing.lg },
  track: {
    height: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.accent },
  avatars: { flexDirection: 'row' },
  overlap: { marginLeft: -spacing.sm },
  note: { paddingHorizontal: spacing.xs, lineHeight: 22 },
});
