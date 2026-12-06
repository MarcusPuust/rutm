/** Ekraan: unustatud parooli taastamise e-posti saatmine. */
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Screen, ScreenHeader, TextField } from '@/components/ui';
import { accountErrorMessage, requestPasswordReset } from '@/features/auth';
import { sizes, spacing } from '@/theme';

/** Küsib e-posti ja saadab Supabase'i parooli taastamise kirja. */
export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'pending' | 'sent'>('idle');
  const submitting = useRef(false);
  const busy = status === 'pending';
  const emailError = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? 'Sisesta kehtiv e-posti aadress.'
    : undefined;

  async function submit(): Promise<void> {
    if (submitting.current) return;
    setAttempted(true);
    setError(null);
    if (emailError) return;
    submitting.current = true;
    setStatus('pending');
    try {
      await requestPasswordReset(email);
      setStatus('sent');
    } catch (cause) {
      setError(accountErrorMessage(cause));
      setStatus('idle');
    } finally {
      submitting.current = false;
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <Screen style={styles.screen}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
        >
          <ScreenHeader
            onLeadingPress={() => {
              if (!busy) router.back();
            }}
          />
          {status === 'sent' ? (
            <>
              <AppText variant="title" accessibilityRole="header">
                Vaata oma postkasti
              </AppText>
              <AppText color="muted">
                Kui selle aadressiga konto on olemas, saadeti taastamislink. Kontrolli ka
                rämpsposti. Lingiga avaneb rakendus, kus saad uue parooli valida.
              </AppText>
              <Button label="Tagasi sisselogimisele" onPress={() => router.replace('/login')} />
            </>
          ) : (
            <>
              <View style={styles.heading}>
                <AppText variant="title" accessibilityRole="header">
                  Unustasid parooli?
                </AppText>
                <AppText color="muted">
                  Sisesta konto e-post. Saadame lingi, millega saad uue parooli määrata.
                </AppText>
              </View>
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
                label={busy ? 'Palun oota…' : 'Saada taastamislink'}
                onPress={() => {
                  void submit();
                }}
                disabled={busy}
                accessibilityState={{ disabled: busy, busy }}
                style={busy && styles.disabled}
              />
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
  disabled: { opacity: 0.5 },
});
