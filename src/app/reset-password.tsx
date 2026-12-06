/** Ekraan: uue parooli määramine pärast taastamislingi avamist. */
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Screen, ScreenHeader, TextField } from '@/components/ui';
import {
  accountErrorMessage,
  logoutAccount,
  updateAccountPassword,
  useSession,
} from '@/features/auth';
import { sizes, spacing } from '@/theme';

/** Nõuab recovery-sessiooni; salvestab uue parooli ja jätkab tavalise suunamisega. */
export default function ResetPasswordScreen() {
  const insets = useSafeAreaInsets();
  const { passwordRecovery, clearPasswordRecovery } = useSession();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'pending' | 'done'>('idle');
  const submitting = useRef(false);
  const busy = status === 'pending';

  const passwordError = !password
    ? 'Sisesta uus parool.'
    : password.length < 8
      ? 'Kasuta vähemalt 8 tähemärki.'
      : undefined;
  const confirmError =
    !confirm || confirm !== password ? 'Paroolid peavad olema samad.' : undefined;

  async function submit(): Promise<void> {
    if (submitting.current) return;
    setAttempted(true);
    setError(null);
    if (passwordError || confirmError) return;
    submitting.current = true;
    setStatus('pending');
    try {
      await updateAccountPassword(password);
      setPassword('');
      setConfirm('');
      clearPasswordRecovery();
      setStatus('done');
    } catch (cause) {
      setError(accountErrorMessage(cause));
      setStatus('idle');
    } finally {
      submitting.current = false;
    }
  }

  async function cancelRecovery(): Promise<void> {
    if (submitting.current) return;
    submitting.current = true;
    setError(null);
    try {
      await logoutAccount();
      clearPasswordRecovery();
    } catch (cause) {
      setError(accountErrorMessage(cause));
    } finally {
      submitting.current = false;
    }
  }

  if (!passwordRecovery || status === 'done') {
    return <Redirect href="/" />;
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Screen style={styles.screen}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
        >
          <ScreenHeader
            leading="close"
            onLeadingPress={() => {
              if (!busy) void cancelRecovery();
            }}
          />
          <View style={styles.heading}>
            <AppText variant="title" accessibilityRole="header">
              Uus parool
            </AppText>
            <AppText color="muted">Vali uus parool oma kontole. Vähemalt 8 tähemärki.</AppText>
          </View>
          <TextField
            label="Uus parool"
            placeholder="Sisesta uus parool"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect={false}
            hint="Vähemalt 8 tähemärki"
            error={attempted ? passwordError : undefined}
            editable={!busy}
          />
          <TextField
            label="Korda parooli"
            placeholder="Sisesta parool uuesti"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect={false}
            error={attempted ? confirmError : undefined}
            editable={!busy}
            returnKeyType="go"
            onSubmitEditing={() => {
              void submit();
            }}
          />
          {error && (
            <AppText color="danger" accessibilityRole="alert">
              {error}
            </AppText>
          )}
          <Button
            label={busy ? 'Palun oota…' : 'Salvesta parool'}
            onPress={() => {
              void submit();
            }}
            disabled={busy}
            accessibilityState={{ disabled: busy, busy }}
            style={busy && styles.disabled}
          />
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
  disabled: { opacity: 0.5 },
});
