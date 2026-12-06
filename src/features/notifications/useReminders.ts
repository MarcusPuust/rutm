/**
 * Meeldetuletuste ajastamine.
 * Vastutaja: Liige 1
 *
 *  - useReminders (Täna ekraan): kui teavitused on lubatud, hoiab ajastatuna
 *    hommikuse meeldetuletuse (iga päev kell 8) ja nädala meeldetuletuse
 *    (laupäeviti kell 10). Nii hakkavad need tööle ka siis, kui kasutaja lubas
 *    teavitused alles hiljem profiilist.
 *  - useClearRemindersOnLogout (juurpaigutus): väljalogimisel või konto vahetusel
 *    tühistatakse eelmise kasutaja meeldetuletused.
 */
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { hasNotificationPermission } from './permissions';
import { cancelAllReminders, scheduleDailyReminder, scheduleWeeklyReminder } from './reminders';

/**
 * Ajastab meeldetuletused Täna ekraani avamisel. Sama ID asendab varasema,
 * seega kordamine on ohutu ja minutite arvu muutus jõuab teksti.
 * @param minMinutes mitu minutit liikumist teeb päeva täis (profiilist)
 */
export function useReminders(minMinutes: number): void {
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      let active = true;

      async function update() {
        if (!(await hasNotificationPermission()) || !active) return;
        await scheduleDailyReminder(minMinutes);
        await scheduleWeeklyReminder();
      }

      update().catch((error: unknown) => {
        console.warn('Meeldetuletuste ajastamine ebaõnnestus:', error);
      });
      return () => {
        active = false;
      };
    }, [minMinutes]),
  );
}

/**
 * Tühistab meeldetuletused, kui kasutaja logib välja või sisse logib teine kasutaja,
 * et järgmine inimene samas telefonis ei saaks eelmise kasutaja teavitusi.
 * @param userId sisselogitud kasutaja ID või undefined
 */
export function useClearRemindersOnLogout(userId: string | undefined): void {
  const previous = useRef(userId);
  useEffect(() => {
    if (Platform.OS !== 'web' && previous.current && previous.current !== userId) {
      cancelAllReminders().catch(() => {});
    }
    previous.current = userId;
  }, [userId]);
}
