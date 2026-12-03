/**
 * Ekraan 16: Tiim – ülevaade
 * Vastutaja: Liige 6
 *
 * Tiimi ühine nädal, liikmete nädalaseis ja "Müksa".
 * Loogika: src/features/team (useTeamOverview).
 */
import { StyleSheet } from 'react-native';
import { Card, Screen } from '@/components/ui';
import { useTeamOverview } from '@/features/team';
import { MemberRow } from '@/features/team/components/MemberRow';
import { TeamStatusView } from '@/features/team/components/TeamStatusView';
import { TeamHeader } from '@/features/team/components/TeamHeader';
import { TeamWeekCard } from '@/features/team/components/TeamWeekCard';
import { spacing } from '@/theme';

export default function TeamOverviewScreen() {
  const { overview: team, status, retry } = useTeamOverview();
  if (!team) return <TeamStatusView status={status} retry={retry} />;

  return (
    <Screen scroll style={styles.screen}>
      <TeamHeader
        teamName={team.teamName}
        memberCount={team.memberCount}
        active="overview"
        feedBadge={team.unseenPosts}
      />
      <TeamWeekCard week={team.week} weekEnds={team.weekEnds} goalText={team.goalText} />
      <Card style={styles.members}>
        {team.members.map((member, index) => (
          <MemberRow
            key={member.profile.id}
            member={member}
            last={index === team.members.length - 1}
            onNudge={() => team.nudge(member.profile.id)}
          />
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.xxl, paddingBottom: spacing.xl },
  members: { paddingVertical: spacing.xs },
});
