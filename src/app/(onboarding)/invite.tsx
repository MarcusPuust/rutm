/** Ekraan 8: Kutsu tiimi. Vastutaja: Liige 3. */
import { useState } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Button, Screen, ScreenHeader, StepIndicator, TextField } from '@/components/ui';
import { completeOnboarding, createTeam, joinTeam, teamErrorMessage } from '@/features/onboarding';
import { InviteCard } from '@/features/onboarding/components/InviteCard';
import { colors, spacing } from '@/theme';
import type { TeamRow } from '@/types/database';

type Place = 'name' | 'code' | 'finish';

/** Kutselink (…/invite?code=…) avab liitumise kohe täidetud koodiga. */
export default function InviteScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  return <InviteForm key={code} invitedCode={code} />;
}

function InviteForm({ invitedCode = '' }: { invitedCode?: string }) {
  const [team, setTeam] = useState<TeamRow | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState(invitedCode);
  const [joining, setJoining] = useState(invitedCode !== '');
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<{ place: Place; message: string } | null>(null);
  const errorAt = (place: Place) => (error?.place === place ? error.message : undefined);

  /** Teeb ühe päringu korraga ja näitab viga õige välja juures. */
  async function run(place: Place, action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError({ place, message: teamErrorMessage(cause) });
    } finally {
      setBusy(false);
    }
  }

  async function create() {
    if (!name.trim()) {
      setError({ place: 'name', message: 'Sisesta tiimi nimi.' });
      return;
    }
    await run('name', async () => setTeam(await createTeam(name)));
  }

  async function join() {
    if (!joining) {
      setJoining(true);
      return;
    }
    if (!code.trim()) {
      setError({ place: 'code', message: 'Sisesta kutsekood.' });
      return;
    }
    await run('code', async () => setTeam(await joinTeam(code)));
  }

  async function finish() {
    await run('finish', async () => {
      await completeOnboarding();
      setFinished(true);
    });
  }
  
  if (finished) return <Redirect href="/" />;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Screen style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <ScreenHeader center={<StepIndicator step={5} total={5} />} />

          <View style={styles.intro}>
            <AppText variant="title">Koos on lihtsam</AppText>
            <AppText color="muted" style={styles.subtitle}>
              Loo tiim 2–6 sõbrale. Teil on ühine nädalaeesmärk ja te saate üksteist müksata.
            </AppText>
          </View>

          <TextField
            label="Tiimi nimi"
            placeholder="Hommikujooksjad"
            value={team?.name ?? name}
            onChangeText={setName}
            maxLength={50}
            editable={!busy && !team}
            error={errorAt('name')}
          />

          {team ? (
            <InviteCard team={team} />
          ) : (
            <>
              <Button
                label="Loo tiim"
                onPress={create}
                disabled={busy}
                style={busy && styles.disabled}
              />
              <View style={styles.or}>
                <View style={styles.line} />
                <AppText color="muted">või</AppText>
                <View style={styles.line} />
              </View>
              {joining && (
                <TextField
                  label="Kutsekood"
                  placeholder="K7MPQ4"
                  value={code}
                  onChangeText={setCode}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  editable={!busy}
                  error={errorAt('code')}
                />
              )}
              <Button
                variant="secondary"
                label={joining ? 'Liitu' : 'Liitu olemasoleva tiimiga'}
                onPress={join}
                disabled={busy}
                style={busy && styles.disabled}
              />
            </>
          )}

          <View style={styles.spacer} />
          {errorAt('finish') && (
            <AppText color="danger" accessibilityRole="alert">
              {errorAt('finish')}
            </AppText>
          )}
          <Button
            variant={team ? 'primary' : 'text'}
            label={team ? 'Valmis' : 'Alustan praegu üksi'}
            onPress={finish}
            disabled={busy}
            style={busy && styles.disabled}
          />
        </ScrollView>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    gap: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  intro: { gap: spacing.md },
  subtitle: { fontSize: 16, lineHeight: 24 },
  or: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  spacer: { flex: 1 },
  disabled: { opacity: 0.5 },
});
