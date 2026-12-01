/**
 * Juurpaigutus: laeb fondid ja määrab ekraanigrupid.
 * Vastutaja: Liige 1 (suunamisloogika: Liige 2)
 *
 * Voog:
 *   sisse logimata        -> (auth)/welcome
 *   sisse logitud, uus     -> (onboarding)/goal
 *   sisse logitud, valmis  -> (tabs) ehk "/"
 */
import { useEffect, useRef } from 'react';
import { Stack, router, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { colors } from '@/theme';
import { configureNotifications, useNotificationNavigation } from '@/features/notifications';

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
  const welcomeShown = useRef(false);
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  // Suuname ainult käivitamisel, et alustusekraanilt saaks samale "/" aadressile naasta.
  useEffect(() => {
    if (!fontsLoaded || !navigation?.key || welcomeShown.current) return;
    welcomeShown.current = true;
    router.replace('/welcome');
  }, [fontsLoaded, navigation?.key]);

  // Teavitusele vajutamine avab õige ekraani
  useNotificationNavigation(fontsLoaded);

  // Kuni fondid laevad, ei näita midagi (muidu vilksataks vale font).
  if (!fontsLoaded) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(onboarding)" />
        {/* Salvestus avaneb täisekraanina menüü kohal */}
        <Stack.Screen name="record" options={{ presentation: 'fullScreenModal' }} />
      </Stack>
    </>
  );
}
