/**
 * Teavituste loa kontrollimine ja küsimine.
 * Vastutaja: Liige 1 (loa küsimise ekraan 7: Liige 3)
 *
 * Kasutus ekraanil 7 "Teavitused":
 *   const granted = await requestNotificationPermission();
 */
import { useCallback, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import { IosAuthorizationStatus } from 'expo-notifications';

/** Süsteemi luba ei kinnita, et serveri push või kõik Androidi kanalid on lubatud. */
function permissionLabel(permission: Notifications.NotificationPermissionsStatus): string {
  if (permission.ios?.status === IosAuthorizationStatus.PROVISIONAL) {
    return 'Vaikselt lubatud';
  }
  if (
    permission.granted ||
    permission.ios?.status === IosAuthorizationStatus.AUTHORIZED ||
    permission.ios?.status === IosAuthorizationStatus.EPHEMERAL
  ) {
    return 'Lubatud';
  }
  return permission.status === 'undetermined' ? 'Luba küsimata' : 'Pole lubatud';
}

/** Uuendab profiili loaolekut ka pärast telefoni seadetest tagasi tulemist. */
export function useNotificationSettings() {
  const [label, setLabel] = useState(Platform.OS === 'web' ? 'Ainult mobiilis' : 'Kontrollin…');
  const opening = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      let active = true;
      let sequence = 0;
      async function refresh(): Promise<void> {
        const request = ++sequence;
        try {
          const permission = await Notifications.getPermissionsAsync();
          if (active && request === sequence) setLabel(permissionLabel(permission));
        } catch {
          if (active && request === sequence) setLabel('Olek teadmata');
        }
      }
      void refresh();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void refresh();
      });
      return () => {
        active = false;
        subscription.remove();
      };
    }, []),
  );

  async function managePermission(): Promise<void> {
    if (Platform.OS === 'web' || opening.current) return;
    opening.current = true;
    try {
      const permission = await Notifications.getPermissionsAsync();
      if (permission.status === 'undetermined' && permission.canAskAgain) {
        await requestNotificationPermission();
        setLabel(permissionLabel(await Notifications.getPermissionsAsync()));
      } else {
        await Linking.openSettings();
      }
    } catch {
      setLabel('Seadete avamine ebaõnnestus');
    } finally {
      opening.current = false;
    }
  }

  return {
    label,
    onPress: Platform.OS === 'web' ? undefined : () => void managePermission(),
  };
}

/**
 * Kas kasutaja on teavitused lubanud?
 * @returns true, kui luba on olemas
 */
export async function hasNotificationPermission(): Promise<boolean> {
  const { granted } = await Notifications.getPermissionsAsync();
  return granted;
}

/**
 * Küsib teavituste luba (näitab süsteemi akent, kui seda pole veel küsitud).
 * @returns true, kui kasutaja lubas
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (await hasNotificationPermission()) return true;
  const { granted } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });
  return granted;
}
