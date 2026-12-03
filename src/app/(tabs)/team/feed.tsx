/**
 * Ekraan 17: Tiim – voog
 * Vastutaja: Liige 6
 *
 * Tiimi liikmete jagatud trennid viimase kahe nädala jooksul, hoog.
 * Loogika: src/features/team (useTeamFeed).
 */
import { useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { AppText, Card, Screen } from '@/components/ui';
import { useTeamFeed } from '@/features/team';
import { FeedCard } from '@/features/team/components/FeedCard';
import { TeamStatusView } from '@/features/team/components/TeamStatusView';
import { TeamHeader } from '@/features/team/components/TeamHeader';
import { spacing } from '@/theme';

export default function TeamFeedScreen() {
  const { feed, status, retry, markFeedSeen } = useTeamFeed();

  // Voo avamisel loetakse postitused nähtuks ("Voog 3" arv kaob)
  useFocusEffect(useCallback(() => markFeedSeen(), [markFeedSeen]));
  if (!feed) return <TeamStatusView status={status} retry={retry} />;

  return (
    <Screen scroll style={styles.screen}>
      <TeamHeader teamName={feed.teamName} memberCount={feed.memberCount} active="feed" />
      {feed.posts.length === 0 ? (
        <Card style={styles.empty}>
          <AppText variant="heading">Voog on veel tühi</AppText>
          <AppText color="muted">
            Kui tiimikaaslased jagavad trenni, näed seda siin ja saad neile hoogu anda.
          </AppText>
        </Card>
      ) : (
        feed.posts.map((post) => (
          <FeedCard
            key={post.activity.id}
            post={post}
            onToggleHoog={() => feed.toggleHoog(post.activity.id)}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.xxl, paddingBottom: spacing.xl, gap: spacing.lg },
  empty: { gap: spacing.sm },
});
