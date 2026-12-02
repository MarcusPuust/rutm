/**
 * Ekraan 19: sisselogitud kasutaja profiil Supabase'ist.
 * Muutmine, pildi lisamine ja konto kustutamine lisanduvad hiljem.
 */
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Avatar, Button, Card, Icon, Screen } from '@/components/ui';
import { useProfile } from '@/features/profile';
import { logoutAccount } from '@/features/auth';
import { colors, radius, sizes, spacing } from '@/theme';

/** Kuvab profiili lugemisvaate; päringud ja laadimise olek on profile-feature'is. */
export default function ProfileScreen() {
  const { state, retry } = useProfile();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const logoutPending = useRef(false);

  /** Väldib topeltvajutusi ja suunab alustusse alles pärast kohaliku sessiooni eemaldamist. */
  async function handleLogout(): Promise<void> {
    if (logoutPending.current) return;
    logoutPending.current = true;
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await logoutAccount();
      router.replace('/welcome');
    } catch {
      setLogoutError('Väljalogimine ebaõnnestus. Palun proovi uuesti.');
    } finally {
      logoutPending.current = false;
      setLoggingOut(false);
    }
  }

  if (loggingOut) {
    return (
      <Screen style={[styles.screen, styles.status]}>
        <ActivityIndicator color={colors.ink} accessibilityLabel="Väljalogimine" />
        <AppText>Logime välja…</AppText>
      </Screen>
    );
  }

  if (state.status !== 'ready') {
    return (
      <Screen style={[styles.screen, styles.status]}>
        <AppText variant="title" accessibilityRole="header">
          Profiil
        </AppText>
        {state.status === 'loading' ? (
          <ActivityIndicator color={colors.ink} accessibilityLabel="Profiili laadimine" />
        ) : (
          <>
            <AppText color="muted" accessibilityRole="alert">
              {logoutError ??
                (state.status === 'signed-out'
                  ? 'Oma profiili vaatamiseks logi sisse.'
                  : state.message)}
            </AppText>
            <Button
              label={state.status === 'signed-out' ? 'Logi sisse' : 'Proovi uuesti'}
              onPress={state.status === 'signed-out' ? () => router.push('/login') : retry}
            />
          </>
        )}
      </Screen>
    );
  }

  const { profile, email } = state;
  const sections = [
    {
      title: 'Minu rütm',
      rows: [
        { label: 'Nädala eesmärk', value: `${profile.weekly_goal_days} päeva` },
        { label: 'Päev loeb alates', value: `${profile.min_minutes} min` },
        { label: 'Tiim', value: 'Lisandub hiljem' },
      ],
    },
    {
      title: 'Seaded',
      // Ühendamata seadeid ei esitata konto tegelike õiguste ega ühendustena.
      rows: [
        { label: 'Terviseandmed', value: 'Lisandub hiljem' },
        { label: 'Teavitused', value: 'Lisandub hiljem' },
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
          {/* avatar_url on privaatne objektitee; piltide laadimine lisandub Storage'i etapis. */}
          <Avatar name={profile.name} size={sizes.buttonLarge * 2} />
          <View style={styles.camera} pointerEvents="none">
            <Icon name="camera" size={spacing.xxl} />
          </View>
        </View>
        <View style={styles.name}>
          <AppText variant="title">{profile.name}</AppText>
          {email && <AppText color="muted">{email}</AppText>}
          <AppText color="muted">
            Liitunud {new Date(profile.created_at).toLocaleDateString('et-EE')}
          </AppText>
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
        {logoutError && (
          <AppText color="danger" accessibilityRole="alert">
            {logoutError}
          </AppText>
        )}
        <Button
          label="Logi välja"
          variant="text"
          onPress={() => {
            void handleLogout();
          }}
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
          Muutmine, pildid ja konto kustutamine lisanduvad hiljem.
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
  status: { justifyContent: 'center' },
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
