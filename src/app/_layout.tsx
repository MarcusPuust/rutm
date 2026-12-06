/**
 * Juurpaigutus: laeb fondid ja määrab ekraanigrupid.
 * Vastutaja: Liige 1 (suunamisloogika: Liige 2)
 *
 * Voog:
 *   sisse logimata        -> (auth)/welcome
 *   sisse logitud, uus     -> (onboarding)/goal
 *   sisse logitud, valmis  -> (tabs) ehk "/"
 */
import { ActivityIndicator, StyleSheet } from 'react-native';
import { Stack, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { colors } from '@/theme';
import {
  configureNotifications,
  useClearRemindersOnLogout,
  useNotificationNavigation,
  useTeamNotifications,
} from '@/features/notifications';
import { AppText, Button, Screen } from '@/components/ui';
import { SessionProvider, useSession } from '@/features/auth';
import { useOnboardingStatus } from '@/features/onboarding';

// Käivitame teavituste seadistuse (kuvamine ja Androidi kanalid) rakenduse laadimist ootama panemata.
// Seadistuse tõrge logitakse hoiatusena ega takista rakenduse käivitumist.
configureNotifications().catch((error: unknown) => {
  console.warn('Teavituste seadistamine ebaõnnestus:', error);
});

/**
 * Avalehe aadress jääb menüüga ekraanigrupi juurteeks "/".
 */
export const unstable_settings = {
  anchor: '(tabs)',
};

/** Juur: fondid, sessioon ja ekraanigrupid; sessioon on SessionProvideris. */
export default function RootLayout() {
  return (
    <SessionProvider>
      <RootNavigator />
    </SessionProvider>
  );
}

function RootNavigator() {
  const navigation = useRootNavigationState();
  const { session, loading, error, retry, passwordRecovery } = useSession();
  const onboarding = useOnboardingStatus(session?.user.id);
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  // Teavitused ei tohi uut kasutajat pooleliolevast seadistusest välja suunata.
  useNotificationNavigation(
    Boolean(
      fontsLoaded &&
      !loading &&
      !error &&
      session &&
      !passwordRecovery &&
      !onboarding.loading &&
      !onboarding.error &&
      onboarding.completed &&
      navigation?.key,
    ),
  );

  // Hoo ja müksu teavitused ainult sisselogitud ja seadistuse lõpetanud kasutajale.
  useTeamNotifications(
    session && !passwordRecovery && onboarding.completed ? session.user.id : undefined,
  );

  // Väljalogimisel ei jää eelmise kasutaja meeldetuletused telefoni.
  useClearRemindersOnLogout(session?.user.id);

  // Õiget ekraani ei valita enne fondi, sessiooni ja seadistuse oleku laadimist.
  if (!fontsLoaded || loading || onboarding.loading) {
    return (
      <Screen style={styles.status}>
        <ActivityIndicator
          color={colors.ink}
          accessibilityLabel={
            onboarding.loading ? 'Seadistuse kontrollimine' : 'Sessiooni taastamine'
          }
        />
      </Screen>
    );
  }
  const statusError = error ?? onboarding.error;
  if (statusError) {
    return (
      <Screen style={styles.status}>
        <AppText color="danger" accessibilityRole="alert">
          {statusError}
        </AppText>
        <Button label="Proovi uuesti" onPress={error ? retry : onboarding.retry} />
      </Screen>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      >
        <Stack.Protected
          guard={Boolean(session) && passwordRecovery}
          redirectTo={session ? '/' : '/welcome'}
        >
          <Stack.Screen name="reset-password" />
        </Stack.Protected>
        <Stack.Protected
          guard={Boolean(session) && !passwordRecovery}
          redirectTo={passwordRecovery ? '/reset-password' : '/welcome'}
        >
          <Stack.Protected guard={onboarding.completed} redirectTo="/goal">
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="record" options={{ presentation: 'fullScreenModal' }} />
            <Stack.Screen name="dev/ui" />
          </Stack.Protected>
          {/* /invite jääb kättesaadavaks ka hiljem tiimi loomisel või liitumisel. */}
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
        <Stack.Protected
          guard={!session}
          redirectTo={passwordRecovery ? '/reset-password' : onboarding.completed ? '/' : '/goal'}
        >
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  status: { flex: 1, justifyContent: 'center' },
});
