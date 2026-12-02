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
import { configureNotifications, useNotificationNavigation } from '@/features/notifications';
import { AppText, Button, Screen } from '@/components/ui';
import { useSession } from '@/features/auth';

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

export default function RootLayout() {
  const navigation = useRootNavigationState();
  const { session, loading, error, retry } = useSession();
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  // Kaitstud sihtkohti avame alles siis, kui sessioon ja navigatsioon on valmis.
  useNotificationNavigation(
    Boolean(fontsLoaded && !loading && !error && session && navigation?.key),
  );

  // Õiget ekraani ei valita enne fondi ja salvestatud sessiooni laadimist.
  if (!fontsLoaded || loading) {
    return (
      <Screen style={styles.status}>
        <ActivityIndicator color={colors.ink} accessibilityLabel="Sessiooni taastamine" />
      </Screen>
    );
  }
  if (error) {
    return (
      <Screen style={styles.status}>
        <AppText color="danger" accessibilityRole="alert">
          {error}
        </AppText>
        <Button label="Proovi uuesti" onPress={retry} />
      </Screen>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      >
        <Stack.Protected guard={Boolean(session)} redirectTo="/welcome">
          <Stack.Screen name="(tabs)" />
          {/* Onboarding'u lõpetamise kontroll lisandub eraldi sammus. */}
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="record" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="dev/ui" />
        </Stack.Protected>
        <Stack.Protected guard={!session} redirectTo="/">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  status: { flex: 1, justifyContent: 'center' },
});
