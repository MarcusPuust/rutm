/**
 * Ekraan 19: sisselogitud kasutaja profiil Supabase'ist.
 * Nime, pilti ja eesmärke saab muuta ning konto kustutada; tiimi andmed tulevad Supabase'ist.
 */
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppText, Avatar, Button, Card, Icon, Screen, TextField } from '@/components/ui';
import { useProfile } from '@/features/profile';
import { useTeams } from '@/features/team';
import { useNotificationSettings } from '@/features/notifications';
import { useHealthSettings } from '@/features/onboarding';
import { deleteAccount, logoutAccount } from '@/features/auth';
import { colors, radius, sizes, spacing } from '@/theme';

type ProfileSettingRow = { label: string; value: string; onPress?: () => void };

/** Kuvab profiili ja muutmisvormid; päringud jäävad feature-moodulitesse. */
export default function ProfileScreen() {
  const { state, retry, saveName, saveGoals, pickAndSaveAvatar } = useProfile();
  const { teams, failed: teamsFailed, retry: retryTeams } = useTeams();
  const notificationSettings = useNotificationSettings();
  const healthSettings = useHealthSettings();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const logoutPending = useRef(false);
  const [nameEdit, setNameEdit] = useState<{ userId: string; value: string } | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const savePending = useRef(false);
  const [deletion, setDeletion] = useState<'idle' | 'confirm' | 'pending' | 'deleted'>('idle');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deletePending = useRef(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const avatarPending = useRef(false);
  const [goalEdit, setGoalEdit] = useState<{
    userId: string;
    days: number;
    minutes: string;
  } | null>(null);
  const [savingGoals, setSavingGoals] = useState(false);
  const [goalError, setGoalError] = useState<string | null>(null);
  const goalsPending = useRef(false);
  const editing = savingName || savingAvatar || savingGoals;

  /** Kontrollib päevade ja minutite piire ning jätab vea korral sisestuse alles. */
  async function handleSaveGoals(): Promise<void> {
    if (
      !goalEdit ||
      state.status !== 'ready' ||
      goalEdit.userId !== state.profile.id ||
      goalsPending.current ||
      savePending.current ||
      avatarPending.current ||
      logoutPending.current ||
      deletePending.current
    ) {
      return;
    }
    const minutes = Number(goalEdit.minutes.trim());
    if (
      !/^\d+$/.test(goalEdit.minutes.trim()) ||
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > 1440
    ) {
      setGoalError('Sisesta täisarv vahemikus 1–1440 minutit.');
      return;
    }
    goalsPending.current = true;
    setSavingGoals(true);
    setGoalError(null);
    try {
      await saveGoals(goalEdit.days, minutes);
      setGoalEdit(null);
    } catch {
      setGoalError('Eesmärkide salvestamine ebaõnnestus. Proovi uuesti.');
    } finally {
      goalsPending.current = false;
      setSavingGoals(false);
    }
  }

  /** Hoidub teistest kontotoimingutest, kuni fotovalik ja üleslaadimine on lõppenud. */
  async function handlePickAvatar(): Promise<void> {
    if (
      avatarPending.current ||
      savePending.current ||
      logoutPending.current ||
      deletePending.current ||
      goalsPending.current
    ) {
      return;
    }
    avatarPending.current = true;
    setSavingAvatar(true);
    setAvatarError(null);
    try {
      await pickAndSaveAvatar();
    } catch {
      setAvatarError('Pildi salvestamine ebaõnnestus. Kontrolli ühendust ja proovi teise pildiga.');
    } finally {
      avatarPending.current = false;
      setSavingAvatar(false);
    }
  }

  /** Valideerib nime, salvestab selle ja jätab tõrke korral sisestuse alles. */
  async function handleSaveName(): Promise<void> {
    if (
      !nameEdit ||
      state.status !== 'ready' ||
      state.profile.id !== nameEdit.userId ||
      savePending.current ||
      logoutPending.current ||
      deletePending.current ||
      avatarPending.current ||
      goalsPending.current
    ) {
      return;
    }
    const name = nameEdit.value.trim();
    if (!name || name.length > 100) {
      setNameError('Sisesta nimi (1–100 tähemärki).');
      return;
    }
    savePending.current = true;
    setSavingName(true);
    setNameError(null);
    try {
      await saveName(name);
      setNameEdit(null);
    } catch {
      setNameError('Nime salvestamine ebaõnnestus. Proovi uuesti.');
    } finally {
      savePending.current = false;
      setSavingName(false);
    }
  }

  /** Pärast serveri kinnitust ei proovita kontot uuesti kustutada, vaid ainult välja logida. */
  async function handleDeleteAccount(): Promise<void> {
    if (
      deletion !== 'confirm' ||
      deletePending.current ||
      savePending.current ||
      logoutPending.current ||
      avatarPending.current ||
      goalsPending.current
    ) {
      return;
    }
    deletePending.current = true;
    setDeletion('pending');
    setDeleteError(null);
    let deleted = false;
    try {
      await deleteAccount();
      deleted = true;
      setDeletion('deleted');
      await logoutAccount();
      router.replace('/welcome');
    } catch {
      if (deleted) {
        setDeleteError('Konto on kustutatud. Sessiooni sulgemiseks proovi välja logida.');
      } else {
        setDeletion('confirm');
        setDeleteError('Konto kustutamist ei õnnestunud kinnitada. Proovi uuesti.');
      }
    } finally {
      deletePending.current = false;
    }
  }

  /** Väldib topeltvajutusi ja suunab alustusse alles pärast kohaliku sessiooni eemaldamist. */
  async function handleLogout(): Promise<void> {
    if (
      logoutPending.current ||
      savePending.current ||
      deletePending.current ||
      avatarPending.current ||
      goalsPending.current
    ) {
      return;
    }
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

  if (deletion === 'pending' || deletion === 'deleted') {
    return (
      <Screen style={[styles.screen, styles.status]}>
        <AppText variant="title" accessibilityRole="header">
          {deletion === 'deleted' ? 'Konto on kustutatud' : 'Kustutame konto…'}
        </AppText>
        {deleteError || logoutError ? (
          <>
            <AppText color="danger" accessibilityRole="alert">
              {logoutError ?? deleteError}
            </AppText>
            <Button
              label={loggingOut ? 'Logime välja…' : 'Logi välja'}
              disabled={loggingOut}
              onPress={() => void handleLogout()}
            />
          </>
        ) : (
          <ActivityIndicator color={colors.ink} accessibilityLabel="Konto kustutamine" />
        )}
      </Screen>
    );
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

  const { profile, email, avatarUrl } = state;
  const openGoals = () => {
    setGoalEdit({
      userId: profile.id,
      days: profile.weekly_goal_days,
      minutes: String(profile.min_minutes),
    });
    setGoalError(null);
  };
  const teamValue = teamsFailed
    ? 'Laadimine ebaõnnestus – proovi uuesti'
    : teams === null
      ? 'Laadin…'
      : teams.length === 0
        ? 'Loo tiim või liitu'
        : teams.length === 1
          ? teams[0].name
          : `${teams[0].name} (+${teams.length - 1})`;
  const sections: { title: string; rows: ProfileSettingRow[] }[] = [
    {
      title: 'Minu rütm',
      rows: [
        {
          label: 'Nädala eesmärk',
          value: `${profile.weekly_goal_days} päeva`,
          onPress: openGoals,
        },
        {
          label: 'Päev loeb alates',
          value: `${profile.min_minutes} min`,
          onPress: openGoals,
        },
        {
          label: 'Tiim',
          value: teamValue,
          onPress: teamsFailed
            ? () => {
                retryTeams();
              }
            : teams === null
              ? undefined
              : () => router.push(teams.length > 0 ? '/team' : '/invite'),
        },
      ],
    },
    {
      title: 'Seaded',
      // Ühendamata seadeid ei esitata konto tegelike õiguste ega ühendustena.
      rows: [
        {
          label: 'Terviseandmed',
          value: healthSettings.label,
          onPress: healthSettings.onPress,
        },
        {
          label: 'Teavitused',
          value: notificationSettings.label,
          onPress: notificationSettings.onPress,
        },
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
          <Avatar name={profile.name} imageUrl={avatarUrl} size={sizes.buttonLarge * 2} />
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
        {nameEdit?.userId === profile.id ? (
          <View style={styles.editor}>
            <TextField
              label="Nimi"
              value={nameEdit.value}
              onChangeText={(value) => {
                setNameEdit((current) => (current ? { ...current, value } : current));
                setNameError(null);
              }}
              autoCapitalize="words"
              autoComplete="name"
              maxLength={100}
              editable={!editing}
              error={nameError ?? undefined}
              returnKeyType="done"
              onSubmitEditing={() => {
                void handleSaveName();
              }}
            />
            <View style={styles.editActions}>
              <Button
                label={savingName ? 'Salvestan…' : 'Salvesta'}
                onPress={() => {
                  void handleSaveName();
                }}
                disabled={editing}
                accessibilityState={{ disabled: editing, busy: savingName }}
                style={styles.editButton}
              />
              <Button
                label="Tühista"
                variant="secondary"
                onPress={() => {
                  setNameEdit(null);
                  setNameError(null);
                }}
                disabled={editing}
                style={styles.editButton}
              />
            </View>
          </View>
        ) : (
          <Button
            label="Muuda nime"
            variant="text"
            disabled={editing}
            onPress={() => {
              setNameEdit({ userId: profile.id, value: profile.name });
              setNameError(null);
            }}
          />
        )}
        <Button
          label={savingAvatar ? 'Salvestan pilti…' : avatarUrl ? 'Muuda pilti' : 'Lisa pilt'}
          variant="secondary"
          onPress={() => void handlePickAvatar()}
          disabled={editing}
          accessibilityState={{ disabled: editing, busy: savingAvatar }}
          style={editing && styles.disabled}
        />
        {avatarError && (
          <AppText color="danger" accessibilityRole="alert">
            {avatarError}
          </AppText>
        )}
      </View>

      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <AppText variant="label" color="muted" style={styles.sectionTitle}>
            {section.title}
          </AppText>
          <Card style={styles.settingsCard}>
            {section.rows.map((row, index) => (
              <Pressable
                key={row.label}
                accessible={Boolean(row.onPress)}
                accessibilityRole={row.onPress ? 'button' : undefined}
                accessibilityState={row.onPress ? { disabled: editing } : undefined}
                disabled={editing || !row.onPress}
                onPress={row.onPress}
                style={[styles.row, index < section.rows.length - 1 && styles.divider]}
              >
                <AppText style={styles.rowLabel}>{row.label}</AppText>
                <View style={styles.rowValue}>
                  <AppText color="muted" style={styles.valueText}>
                    {row.value}
                  </AppText>
                  {row.onPress && <Icon name="forward" size={spacing.lg} color={colors.muted} />}
                </View>
              </Pressable>
            ))}
          </Card>
          {section.title === 'Minu rütm' && goalEdit?.userId === profile.id && (
            <Card style={styles.editor}>
              <AppText variant="heading">Muuda eesmärke</AppText>
              <AppText>Nädala eesmärk</AppText>
              <View style={styles.editActions}>
                {[2, 3, 4, 5].map((days) => (
                  <Button
                    key={days}
                    label={String(days)}
                    accessibilityLabel={`${days} päeva nädalas`}
                    accessibilityState={{ selected: goalEdit.days === days, disabled: editing }}
                    variant={goalEdit.days === days ? 'dark' : 'secondary'}
                    disabled={editing}
                    onPress={() => {
                      setGoalEdit((current) => (current ? { ...current, days } : current));
                      setGoalError(null);
                    }}
                    style={styles.editButton}
                  />
                ))}
              </View>
              <TextField
                label="Päev loeb alates (min)"
                value={goalEdit.minutes}
                onChangeText={(minutes) => {
                  setGoalEdit((current) => (current ? { ...current, minutes } : current));
                  setGoalError(null);
                }}
                keyboardType="number-pad"
                maxLength={4}
                hint="1–1440 minutit päevas"
                editable={!editing}
                returnKeyType="done"
                onSubmitEditing={() => void handleSaveGoals()}
                error={goalError ?? undefined}
              />
              <AppText variant="caption" color="muted">
                Muudatus mõjutab ka varasemate nädalate progressi arvutamist.
              </AppText>
              <View style={styles.editActions}>
                <Button
                  label={savingGoals ? 'Salvestan…' : 'Salvesta'}
                  onPress={() => void handleSaveGoals()}
                  disabled={editing}
                  accessibilityState={{ disabled: editing, busy: savingGoals }}
                  style={styles.editButton}
                />
                <Button
                  label="Tühista"
                  variant="secondary"
                  disabled={editing}
                  onPress={() => {
                    setGoalEdit(null);
                    setGoalError(null);
                  }}
                  style={styles.editButton}
                />
              </View>
            </Card>
          )}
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
          disabled={editing}
          accessibilityState={{ disabled: editing }}
          onPress={() => {
            void handleLogout();
          }}
        />
        {deletion === 'confirm' ? (
          <Card style={styles.account}>
            <AppText color="danger" variant="heading">
              Kas kustutad konto jäädavalt?
            </AppText>
            <AppText>
              Sinu konto, profiil ja üles laaditud profiilipilt kustutatakse. Seda toimingut ei saa
              tagasi võtta.
            </AppText>
            {deleteError && (
              <AppText color="danger" accessibilityRole="alert">
                {deleteError}
              </AppText>
            )}
            <Button
              label="Jah, kustuta konto"
              variant="dark"
              disabled={editing}
              onPress={() => void handleDeleteAccount()}
            />
            <Button
              label="Tühista"
              variant="secondary"
              onPress={() => {
                setDeletion('idle');
                setDeleteError(null);
              }}
            />
          </Card>
        ) : (
          <Button
            label="Kustuta konto"
            variant="text"
            disabled={editing}
            accessibilityState={{ disabled: editing }}
            onPress={() => {
              setLogoutError(null);
              setDeleteError(null);
              setDeletion('confirm');
            }}
          />
        )}
        <AppText variant="caption" color="muted" style={styles.notice}>
          Terviseandmete lugemine lisandub hiljem, praegu salvestatakse selles seadmes ainult sinu
          nõusolek. Teavituste luba kehtib selle seadme kohta.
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
  editor: { alignSelf: 'stretch', gap: spacing.md },
  editActions: { flexDirection: 'row', gap: spacing.sm },
  editButton: { flex: 1 },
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
  disabled: { opacity: 0.5 },
  notice: { textAlign: 'center', paddingTop: spacing.sm },
});
