/**
 * Ovaalne lüliti vaadete vahel: "Rütm ↔ Kaart", "Ülevaade ↔ Voog".
 * Valitud valik on laimirohelise ovaaliga.
 * Vastutaja: Liige 1
 *
 * Kasutus:
 *   const [view, setView] = useState<'rhythm' | 'map'>('rhythm');
 *   <SegmentedControl
 *     options={[{ label: 'Rütm', value: 'rhythm' }, { label: 'Kaart', value: 'map' }]}
 *     value={view}
 *     onChange={setView}
 *   />
 */
import { View, Pressable, StyleSheet } from 'react-native';
import { colors, fonts, radius, sizes, spacing } from '@/theme';
import { AppText } from './AppText';

type Option<T extends string> = {
  /** Nähtav tekst */
  label: string;
  /** Väärtus, mis antakse onChange'ile */
  value: T;
  /** Valikuline arv tumedas ringis, nt uute postituste arv "Voog 3" (0 = ei näidata) */
  badge?: number;
};

type Props<T extends string> = {
  options: Option<T>[];
  /** Praegu valitud väärtus */
  value: T;
  /** Kutsutakse, kui kasutaja valib teise valiku */
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View style={styles.root} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        const badge = option.badge && option.badge > 0 ? option.badge : null;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={badge ? `${option.label}, ${badge} uut` : option.label}
            onPress={() => onChange(option.value)}
            style={[styles.item, selected && styles.selected]}
          >
            <AppText variant="label" color={selected ? 'ink' : 'inkSoft'} style={styles.text}>
              {option.label}
            </AppText>
            {badge && (
              <View style={styles.badge}>
                <AppText variant="caption" color="onDark" style={styles.badgeText}>
                  {badge > 99 ? '99+' : badge}
                </AppText>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  item: {
    flex: 1,
    height: sizes.touch,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  selected: { backgroundColor: colors.accent },
  text: { fontSize: 15 },
  badge: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.bodySemiBold },
});
