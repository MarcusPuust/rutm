/**
 * Ekraan 19: staatiline profiil näidisandmetega. Vastutaja: Liige 2.
 * Muutmine, pildi lisamine ja konto toimingud lisanduvad hiljem.
 */
import { StyleSheet, View } from 'react-native';
import { AppText, Avatar, Button, Card, Icon, Screen } from '@/components/ui';
import { mockProfiles, mockTeam } from '@/mocks/data';
import { colors, radius, sizes, spacing } from '@/theme';

/** Kuvab disainile vastava profiili ilma päringute, õiguste või konto toiminguteta. */
export default function ProfileScreen() {
  const profile = mockProfiles[0];
  const sections = [
    {
      title: 'Minu rütm',
      rows: [
        { label: 'Nädala eesmärk', value: `${profile.weeklyGoalDays} päeva` },
        { label: 'Päev loeb alates', value: `${profile.minMinutes} min` },
        { label: 'Tiim', value: mockTeam.name },
      ],
    },
    {
      title: 'Seaded',
      // Ainult disaini näidisväärtused, mitte seadme tegelikud ühendused või õigused.
      rows: [
        { label: 'Terviseandmed', value: 'Apple Health' },
        { label: 'Teavitused', value: 'Sees' },
        { label: 'Ühikud', value: 'km' },
      ],
    },
  ];

  return (
    <Screen scroll style={styles.screen}>
      <AppText variant="title" accessibilityRole="header">
        Profiil
      </AppText>

      <View style={styles.identity}>
        <View>
          <Avatar name={profile.name} imageUrl={profile.avatarUrl} size={sizes.buttonLarge * 2} />
          <View style={styles.camera} pointerEvents="none">
            <Icon name="camera" size={spacing.xxl} />
          </View>
        </View>
        <View style={styles.name}>
          <AppText variant="title">{profile.name}</AppText>
          {/* Liitumisaega mockProfiles mudelis veel pole; kuupäev pärineb disainist. */}
          <AppText color="muted">Liitunud augustis 2026</AppText>
        </View>
        <Button
          label="Lisa pilt"
          variant="secondary"
          disabled
          accessibilityState={{ disabled: true }}
          style={styles.disabled}
        />
      </View>

      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <AppText variant="label" color="muted" style={styles.sectionTitle}>
            {section.title}
          </AppText>
          <Card style={styles.settingsCard}>
            {section.rows.map((row, index) => (
              <View
                key={row.label}
                style={[styles.row, index < section.rows.length - 1 && styles.divider]}
              >
                <AppText style={styles.rowLabel}>{row.label}</AppText>
                <View style={styles.rowValue}>
                  <AppText color="muted" style={styles.valueText}>
                    {row.value}
                  </AppText>
                  <Icon name="forward" size={spacing.lg} color={colors.muted} />
                </View>
              </View>
            ))}
          </Card>
        </View>
      ))}

      <View style={styles.account}>
        <Button
          label="Logi välja"
          variant="text"
          disabled
          accessibilityState={{ disabled: true }}
          style={styles.disabled}
        />
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel="Kustuta konto"
          accessibilityState={{ disabled: true }}
          style={[styles.deleteAccount, styles.disabled]}
        >
          <AppText color="danger">Kustuta konto</AppText>
        </View>
        <AppText variant="caption" color="muted" style={styles.notice}>
          Näidisprofiil. Muutmine ja konto toimingud lisanduvad hiljem.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    width: '100%',
    maxWidth: sizes.buttonLarge * 8,
    alignSelf: 'center',
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
    gap: spacing.xxl,
  },
  identity: { alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.sm },
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: sizes.touch,
    height: sizes.touch,
    borderRadius: radius.pill,
    borderWidth: spacing.xs,
    borderColor: colors.background,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { alignItems: 'center', gap: spacing.xs },
  section: { gap: spacing.sm },
  sectionTitle: { textTransform: 'uppercase', paddingHorizontal: spacing.xs },
  settingsCard: { paddingVertical: 0 },
  row: {
    minHeight: sizes.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowLabel: { flex: 1 },
  rowValue: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  valueText: { flex: 1, textAlign: 'right' },
  account: { gap: spacing.sm },
  deleteAccount: { minHeight: sizes.touch, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.5 },
  notice: { textAlign: 'center', paddingTop: spacing.sm },
});
