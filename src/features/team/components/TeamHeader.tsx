/**
 * Tiimi ekraanide ühine päis: "TIIM · 3 LIIGET", tiimi nimi ja lüliti Ülevaade ↔ Voog.
 * Vastutaja: Liige 6
 */
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, SegmentedControl } from '@/components/ui';
import { spacing } from '@/theme';

type TeamView = 'overview' | 'feed';

type Props = {
  teamName: string;
  /** "Tiim · 3 liiget" */
  memberCount: string;
  /** Kumb vaade on praegu lahti */
  active: TeamView;
  /** Uute postituste arv "Voog" nupu juures */
  feedBadge?: number;
};

export function TeamHeader({ teamName, memberCount, active, feedBadge = 0 }: Props) {
  /** Vahetab vaadet; replace, et tagasinupp ei käiks vaadete vahel edasi-tagasi. */
  const open = (value: TeamView) => {
    if (value === active) return;
    router.replace(value === 'feed' ? '/team/feed' : '/team');
  };

  return (
    <View style={styles.root}>
      <View style={styles.title}>
        <AppText variant="label" color="inkSoft" style={styles.overline}>
          {memberCount}
        </AppText>
        <AppText variant="title" accessibilityRole="header" numberOfLines={2}>
          {teamName}
        </AppText>
      </View>
      <SegmentedControl
        options={[
          { label: 'Ülevaade', value: 'overview' },
          { label: 'Voog', value: 'feed', badge: active === 'feed' ? 0 : feedBadge },
        ]}
        value={active}
        onChange={open}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  title: { gap: spacing.xs },
  overline: { textTransform: 'uppercase', letterSpacing: 1.5 },
});
