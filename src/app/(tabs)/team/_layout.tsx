/**
 * Paigutus grupile (tabs)/team: tavaline Stack ilma päiseta.
 * Vastutaja: Liige 6
 *
 * Ülevaade ja voog vahetuvad lülitiga ilma animatsioonita (nagu üks ekraan kahe vaatega),
 * postitus avaneb tavalise üleminekuga.
 */
import { Stack } from 'expo-router';

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ animation: 'none' }} />
      <Stack.Screen name="feed" options={{ animation: 'none' }} />
      <Stack.Screen name="post/[id]" />
    </Stack>
  );
}
