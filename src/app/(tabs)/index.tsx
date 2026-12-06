/** Ekraan 9: Täna. Vastutaja: Liige 3. */
import { useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { AppText, Avatar, Button, Card, Screen, WeekDots } from '@/components/ui';
import { getStreak, getWeekProgress, useActivities } from '@/features/activities';
import { useReminders } from '@/features/notifications';
import { useProfile } from '@/features/profile';
import { useTeams, type TeamWithMembers } from '@/features/team';
import { colors, fonts, radius, sizes, spacing } from '@/theme';
import type { ProfileRow } from '@/types/database';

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
function TeamCard({ team, userId }: { team: TeamWithMembers; userId: string }) {
  const members = [...team.members].sort(
    (a, b) => Number(a.id === userId) - Number(b.id === userId),
  );
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push('/team')}>
      <Card style={styles.teamCard}>
        <View style={styles.row}>
          <AppText variant="heading" numberOfLines={1} style={styles.teamName}>
            {team.name}
          </AppText>
          <AppText variant="label" color="muted" style={styles.teamLabel}>
            ühine eesmärk
          </AppText>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${team.week.ratio * 100}%` }]} />
        </View>
        <View style={styles.row}>
          <View style={styles.avatars}>
            {members.map((member, index) => (
              <View key={member.id} style={index > 0 && styles.overlap}>
                <Avatar name={member.name} size={36} />
              </View>
            ))}
          </View>
          <AppText style={styles.teamDays}>
            <AppText style={styles.bold}>
              {team.week.activeDays} / {team.week.goalDays}
            </AppText>{' '}
            aktiivset päeva
          </AppText>
        </View>
      </Card>
    </Pressable>
  );
}

/** Kasutaja tiimid või kutse tiim luua, kui ühtegi veel pole. */
function Teams({ userId }: { userId: string }) {
  const { teams, failed, retry } = useTeams(userId);
  if (!teams) {
    return failed ? (
      <Card style={styles.teamCard}>
        <AppText color="muted" accessibilityRole="alert">
          Tiimide laadimine ebaõnnestus.
        </AppText>
        <Button variant="secondary" label="Proovi uuesti" onPress={retry} />
      </Card>
    ) : null;
  }
  if (teams.length === 0) {
    return (
      <Pressable accessibilityRole="button" onPress={() => router.push('/invite')}>
        <Card style={styles.noTeam}>
          <AppText variant="heading">Sul pole veel tiimi</AppText>
          <AppText color="muted">Loo tiim või liitu sõpradega</AppText>
        </Card>
      </Pressable>
    );
  }
  return teams.map((team) => <TeamCard key={team.id} team={team} userId={userId} />);
}

/** Kasutaja nädal, tiimid ja päeva miinimum. */
function Today({ profile }: { profile: ProfileRow }) {
  const activities = useActivities();
  const goal = { weeklyGoalDays: profile.weekly_goal_days, minMinutes: profile.min_minutes };
  const streak = getStreak(activities, goal);
  const week = getWeekProgress(activities, goal);
  // Hommikune ja nädala meeldetuletus (Liige 1)
  useReminders(goal.minMinutes);
  const daysLeft = week.days.filter((day) => day === 'today' || day === 'future').length;

  return (
    <>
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

      <Teams userId={profile.id} />

      <AppText color="inkSoft" style={styles.note}>
        Ükskõik kui kiiresti või kaugele – {goal.minMinutes} minutit liikumist teeb päeva täis.
      </AppText>
    </>
  );
}

export default function TodayScreen() {
  const { state, retry } = useProfile();
  // Vahekaardile naastes jääb eelmine profiil nähtavale, kuni uus on laetud.
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  if (state.status === 'ready' && state.profile !== profile) setProfile(state.profile);

  return (
    <Screen scroll style={styles.screen}>
      <View style={styles.row}>
        <AppText variant="title">Rütm</AppText>
        {profile && <ProfileButton name={profile.name} />}
      </View>

      {profile ? (
        <Today profile={profile} />
      ) : state.status === 'error' ? (
        <>
          <AppText color="muted" accessibilityRole="alert">
            {state.message}
          </AppText>
          <Button label="Proovi uuesti" onPress={retry} />
        </>
      ) : (
        <ActivityIndicator color={colors.ink} accessibilityLabel="Laadimine" />
      )}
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
  teamName: { flexShrink: 1 },
  teamLabel: { flexShrink: 0 },
  teamDays: { flexShrink: 1, textAlign: 'right' },
  noTeam: { gap: spacing.xs },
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
