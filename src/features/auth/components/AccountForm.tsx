/** Ühine e-posti kontovorm; sessiooni ja seadistuse järgi suunab juurpaigutus. */
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Link, Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Screen, ScreenHeader, TextField } from '@/components/ui';
import { sizes, spacing } from '@/theme';
import { accountErrorMessage, loginAccount, registerAccount } from '..';

/** Kuvab nii login/register ekraani ühised väljad, valideerimise ja päringu oleku. */
export function AccountForm({ mode }: { mode: 'login' | 'register' }) {
  const registration = mode === 'register';
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'pending' | 'confirmation' | 'signed-in'>('idle');
  const submitting = useRef(false);
  const busy = status === 'pending';
  const nameError =
    registration && (!name.trim() || name.trim().length > 100)
      ? 'Sisesta nimi (1–100 tähemärki).'
      : undefined;
  const emailError = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? 'Sisesta kehtiv e-posti aadress.'
    : undefined;
  const passwordError = !password
    ? 'Sisesta parool.'
    : registration && password.length < 8
      ? 'Kasuta vähemalt 8 tähemärki.'
      : undefined;

  /** Esitab ühe päringu korraga; kõik päringuvead jõuavad vormile. */
  async function submit(): Promise<void> {
    if (submitting.current) return;
    setAttempted(true);
    setError(null);
    if (nameError || emailError || passwordError) return;
    submitting.current = true;
    setStatus('pending');
    try {
      if (registration) {
        setStatus(await registerAccount(name, email, password));
      } else {
        await loginAccount(email, password);
        setStatus('signed-in');
      }
      setPassword('');
    } catch (cause) {
      setError(accountErrorMessage(cause));
      setStatus('idle');
    } finally {
      submitting.current = false;
    }
  }

  // submit käsitleb ise vead; sündmusekäsitleja ei jäta tagasilükatud Promise'it õhku.
  const handleSubmit = () => {
    void submit();
  };
  if (status === 'signed-in') return <Redirect href="/" />;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Screen style={styles.screen}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
        >
          <ScreenHeader
            onLeadingPress={() => {
              if (!busy) router.replace('/welcome');
            }}
          />
          {status === 'confirmation' ? (
            <>
              <AppText variant="title" accessibilityRole="header">
                Vaata oma postkasti
              </AppText>
              <AppText color="muted">
                Kui aadress vajab kinnitamist, leiad kirjast kinnituslingi. Kontrolli ka rämpsposti.
                Kinnita e-post ning tule seejärel tagasi ja logi sisse.
              </AppText>
              <Button label="Logi sisse" onPress={() => router.replace('/login')} />
            </>
          ) : (
            <>
              <View style={styles.heading}>
                <AppText variant="title" accessibilityRole="header">
                  {registration ? 'Loo konto' : 'Tere tulemast tagasi'}
                </AppText>
                <AppText color="muted">
                  {registration ? 'Mõne sammuga on sinu rütm paigas.' : 'Sinu rütm ootab.'}
                </AppText>
              </View>
              {registration && (
                <TextField
                  label="Nimi"
                  placeholder="Eesnimi"
                  value={name}
                  onChangeText={setName}
                  autoComplete="given-name"
                  autoCapitalize="words"
                  maxLength={100}
                  error={attempted ? nameError : undefined}
                  editable={!busy}
                />
              )}
              <TextField
                label="E-post"
                placeholder="nimi@näide.ee"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={254}
                error={attempted ? emailError : undefined}
                editable={!busy}
              />
              <TextField
                label="Parool"
                labelRight={
                  !registration ? (
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel="Unustasid parooli?"
                      disabled={busy}
                      onPress={() => router.push('/forgot-password')}
                      hitSlop={8}
                    >
                      <AppText variant="label" color="ink" style={styles.forgot}>
                        Unustasid parooli?
                      </AppText>
                    </Pressable>
                  ) : undefined
                }
                placeholder="Sisesta parool"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete={registration ? 'new-password' : 'current-password'}
                autoCapitalize="none"
                autoCorrect={false}
                hint={registration ? 'Vähemalt 8 tähemärki' : undefined}
                error={attempted ? passwordError : undefined}
                editable={!busy}
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
              />
              {error && (
                <AppText color="danger" accessibilityRole="alert">
                  {error}
                </AppText>
              )}
              <Button
                label={busy ? 'Palun oota…' : registration ? 'Loo konto' : 'Logi sisse'}
                onPress={handleSubmit}
                disabled={busy}
                accessibilityState={{ disabled: busy, busy }}
                style={busy && styles.disabled}
              />
              <View style={styles.footer}>
                <AppText color="muted" style={styles.center}>
                  {registration ? 'Konto juba olemas?' : 'Pole veel kontot?'}
                </AppText>
                <Link href={registration ? '/login' : '/register'} replace asChild>
                  <Button
                    label={registration ? 'Logi sisse' : 'Registreeru'}
                    variant="text"
                    disabled={busy}
                  />
                </Link>
              </View>
            </>
          )}
        </ScrollView>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1, width: '100%', maxWidth: sizes.buttonLarge * 7, alignSelf: 'center' },
  content: { flexGrow: 1, paddingTop: spacing.xxl, gap: spacing.xl },
  heading: { gap: spacing.sm, paddingVertical: spacing.md },
  footer: { marginTop: 'auto', paddingTop: spacing.xxl },
  center: { textAlign: 'center' },
  forgot: { textDecorationLine: 'underline' },
  disabled: { opacity: 0.5 },
});
