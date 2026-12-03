/**
 * Voo postituse kaart: autor, aeg, trenni pealkiri ja numbrid, "Kaart ›", hoog ja hoo andjad.
 * Kaardile vajutamine avab postituse (ekraan 18).
 * Vastutaja: Liige 6
 */
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Avatar, HoogButton, Icon } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import type { FeedPost } from '../hooks';

type Props = {
  post: FeedPost;
  onToggleHoog: () => void;
};

export function FeedCard({ post, onToggleHoog }: Props) {
  const open = () => router.push({ pathname: '/team/post/[id]', params: { id: post.activity.id } });

  return (
    <View style={styles.card}>
      {/* Avab postituse. Hoo nupp on eraldi, mitte selle sees: pesastatud nupud
          ei tööta veebis ja ekraanilugeja ei leiaks sisemist nuppu üles. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${post.author.name}: ${post.title}, ${post.meta}, ${post.stats}`}
        accessibilityHint="Avab postituse"
        onPress={open}
        style={({ pressed }) => [styles.open, pressed && styles.pressed]}
      >
        <PostAuthor post={post} />

        <View style={styles.body}>
          <View style={styles.bodyText}>
            <AppText variant="heading" style={styles.title}>
              {post.title}
            </AppText>
            <AppText color="inkSoft">{post.stats}</AppText>
          </View>
          {post.hasRoute && (
            <View style={styles.mapLink}>
              <AppText variant="label" color="inkSoft">
                Kaart
              </AppText>
              <Icon name="forward" size={16} color={colors.inkSoft} strokeWidth={2.2} />
            </View>
          )}
        </View>
      </Pressable>

      <View style={styles.footer}>
        <HoogButton
          count={post.hoogCount}
          pressed={post.iGaveHoog}
          disabled={post.isMine}
          onPress={onToggleHoog}
        />
        <AppText color="inkSoft" style={styles.names} numberOfLines={1}>
          {post.hoogNames}
        </AppText>
      </View>
    </View>
  );
}

/** Autori pilt, nimi ja aeg; kasutatakse ka postituse ekraanil. */
export function PostAuthor({ post }: { post: FeedPost }) {
  return (
    <View style={styles.author}>
      <Avatar name={post.author.name} imageUrl={post.author.avatarUrl} size={48} />
      <View style={styles.authorText}>
        <AppText variant="label" style={styles.authorName} numberOfLines={1}>
          {post.author.name}
          {post.isMine ? ' (sina)' : ''}
        </AppText>
        <AppText color="muted">{post.meta}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.cardLarge,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  open: { gap: spacing.lg },
  pressed: { opacity: 0.7 },
  author: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  authorText: { flex: 1, gap: 2 },
  authorName: { fontSize: 17 },
  body: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  bodyText: { flex: 1, gap: spacing.xs },
  title: { fontSize: 22 },
  mapLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  names: { flex: 1, textAlign: 'right' },
});
