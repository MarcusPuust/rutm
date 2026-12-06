/**
 * Terviseandmete nõusolek (ekraan 6 ja profiil). Vastutaja: Liige 3.
 *
 * Expo SDK-s pole Health Connecti ega Apple Healthi moodulit, seega salvestatakse praegu ainult
 * kasutaja nõusolek selles seadmes (AsyncStorage, kasutaja kaupa). Trennide lugemine lisandub hiljem.
 */
import { useCallback, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSupabase } from '@/lib/supabase';

/** Teenuse nimi ekraanidel. */
export const healthService = Platform.OS === 'android' ? 'Health Connect' : 'Apple Health';

/** Mida kasutaja lubas. */
export type HealthConsent = {
  /** Salvesta Rütmi trennid terviseandmetesse */
  writeWorkouts: boolean;
  /** Loe teistes äppides ja kellas tehtud trenne */
  readOther: boolean;
};

/** Nõusoleku võti seadme mälus, eraldi iga kasutaja jaoks. */
async function consentKey(): Promise<string> {
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error('Kasutaja ei ole sisse logitud.');
  return `rutm.health.${data.session.user.id}`;
}

/** Loeb salvestatud nõusoleku; null, kui terviseandmed pole ühendatud. */
async function loadHealthConsent(): Promise<HealthConsent | null> {
  const value = await AsyncStorage.getItem(await consentKey());
  return value ? (JSON.parse(value) as HealthConsent) : null;
}

/**
 * Salvestab nõusoleku; kui midagi pole valitud, eemaldab selle.
 * @param consent kasutaja valikud ekraanil 6
 */
export async function saveHealthConsent(consent: HealthConsent): Promise<void> {
  if (!consent.writeWorkouts && !consent.readOther) return clearHealthConsent();
  await AsyncStorage.setItem(await consentKey(), JSON.stringify(consent));
}

/** Võtab nõusoleku tagasi. */
export async function clearHealthConsent(): Promise<void> {
  await AsyncStorage.removeItem(await consentKey());
}

/** Küsib kinnitust; true, kui kasutaja vajutas `action` nuppu. */
function confirm(title: string, message: string, action: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Tühista', style: 'cancel', onPress: () => resolve(false) },
      { text: action, onPress: () => resolve(true) },
    ]);
  });
}

/** Profiili rida "Terviseandmed": nõusoleku olek, andmine ja tagasivõtmine (kuju nagu teavituste real). */
export function useHealthSettings() {
  const [label, setLabel] = useState(Platform.OS === 'web' ? 'Ainult mobiilis' : 'Kontrollin…');
  const [connected, setConnected] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      let active = true;
      loadHealthConsent()
        .then((consent) => {
          if (!active) return;
          setConnected(consent !== null);
          setLabel(consent ? 'Lubatud' : 'Pole lubatud');
        })
        .catch(() => {
          if (active) setLabel('Olek teadmata');
        });
      return () => {
        active = false;
      };
    }, []),
  );

  async function toggle(): Promise<void> {
    try {
      if (connected) {
        const message = 'Kas võtad terviseandmete nõusoleku tagasi?';
        if (!(await confirm(healthService, message, 'Võta tagasi'))) return;
        await clearHealthConsent();
        setConnected(false);
        setLabel('Pole lubatud');
      } else {
        const message = 'Trennide lugemine lisandub hiljem, praegu salvestatakse sinu nõusolek.';
        if (!(await confirm(`Ühenda ${healthService}?`, message, 'Ühenda'))) return;
        await saveHealthConsent({ writeWorkouts: true, readOther: true });
        setConnected(true);
        setLabel('Lubatud');
      }
    } catch {
      setLabel('Salvestamine ebaõnnestus');
    }
  }

  return {
    label,
    onPress: Platform.OS === 'web' || connected === null ? undefined : () => void toggle(),
  };
}
