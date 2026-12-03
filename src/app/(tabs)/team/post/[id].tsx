/**
 * Ekraan 18: Voo postitus
 * Vastutaja: Liige 6
 *
 * Tiimikaaslase trenn: marsruut, numbrid ja hoog.
 * Avaneb voost või teavitusest "… andis sulle hoogu" (/team/post/<id>).
 */
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText, Avatar, Button, HoogButton, Icon, Screen, StatCard } from '@/components/ui';
import { RoutePreview } from '@/features/activities/components/RoutePreview';
import { activityPace } from '@/features/activities/presentation';
import { useFeedPost } from '@/features/team';
import { PostAuthor } from '@/features/team/components/FeedCard';
import { TeamStatusView } from '@/features/team/components/TeamStatusView';
import { formatKm, formatSpeed } from '@/features/team/feed';
import { formatDuration } from '@/lib/format';
import { colors, radius, sizes, spacing } from '@/theme';

/** Tagasi eelmisele ekraanile; teavitusest avades viiakse voogu. */
function back() {
  if (router.canGoBack()) router.back();
  else router.replace('/team/feed');
}

/** Ümmargune tagasinupp nagu ScreenHeader'is, aga autori info kõrval. */
function BackButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Tagasi"
      onPress={back}
      style={styles.back}
    >
      <Icon name="back" size={20} strokeWidth={2.2} />
    </Pressable>
  );
}

export default function FeedPostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { post, loaded, status, retry, toggleHoog } = useFeedPost(id);

  if (!loaded) return <TeamStatusView status={status} retry={retry} />;
  if (!post) {
    return (
      <Screen style={styles.screen}>
        <BackButton />
        <AppText variant="title">Postitust ei leitud</AppText>
        <AppText color="muted">Trenn on kustutatud või seda ei jagatud tiimiga.</AppText>
        <Button label="Tagasi voogu" onPress={() => router.replace('/team/feed')} />
      </Screen>
    );
  }

  const { activity } = post;
  const pace = activityPace(activity);

  return (
    <Screen scroll style={styles.screen}>
      <View style={styles.header}>
        <BackButton />
        <View style={styles.author}>
          <PostAuthor post={post} />
        </View>
      </View>

      <AppText variant="title" accessibilityRole="header">
        {post.title}
      </AppText>

      {/* TODO (Liige 4): asendada ühise RouteMap komponendiga, kui see valmib */}
      <RoutePreview route={activity.route} />

      <View style={styles.stats}>
        <StatCard label="Aeg" value={formatDuration(activity.durationSeconds)} />
        <StatCard label="Distants" value={formatKm(activity.distanceMeters)} unit="km" />
        {activity.type === 'bike' ? (
          <StatCard
            label="Kiirus km/h"
            value={formatSpeed(activity.distanceMeters, activity.durationSeconds)}
          />
        ) : (
          // Ühik on sildis, sest kolm kasti kõrvuti on kitsad ("5:57 /km" ei mahuks)
          <StatCard label="Tempo /km" value={pace} />
        )}
      </View>

      <View style={styles.hoog}>
        {post.hoogGivers.length > 0 && (
          <View style={styles.avatars}>
            {post.hoogGivers.slice(0, 3).map((giver, index) => (
              <View key={giver.id} style={index > 0 && styles.overlap}>
                <Avatar name={giver.name} imageUrl={giver.avatarUrl} size={36} />
              </View>
            ))}
          </View>
        )}
        <AppText color="inkSoft" style={styles.hoogText}>
          {post.hoogSentence}
        </AppText>
        <HoogButton
          count={post.hoogCount}
          pressed={post.iGaveHoog}
          disabled={post.isMine}
          onPress={() => toggleHoog(activity.id)}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  back: {
    width: sizes.touch + 8,
    height: sizes.touch + 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  author: { flex: 1 },
  stats: { flexDirection: 'row', gap: spacing.sm },
  hoog: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.cardLarge,
    padding: spacing.md,
    paddingLeft: spacing.lg,
  },
  avatars: { flexDirection: 'row' },
  overlap: { marginLeft: -spacing.sm },
  hoogText: { flex: 1 },
});
