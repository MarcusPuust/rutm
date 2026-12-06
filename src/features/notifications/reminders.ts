/**
 * Lokaalsed meeldetuletused oma nädala kohta. Telefon ajastab need ise, serverit pole vaja.
 * Vastutaja: Liige 1
 *
 *  - Hommikune meeldetuletus: iga päev kell 8, et päeva saab täis teha.
 *  - Nädala meeldetuletus: iga laupäeva hommikul, et nädal on lõppemas.
 *
 * Mõlemad on kalendripõhised ja korduvad, seega tulevad ka siis, kui kasutaja
 * rakendust vahepeal ei ava. Ajastab useReminders (Täna ekraan).
 */
import * as Notifications from 'expo-notifications';
import { channels } from './setup';

/** Kindlad ID-d, et sama meeldetuletust saaks asendada või tühistada. */
const ids = {
  daily: 'reminder-daily',
  weekly: 'reminder-weekly',
  /** Varasem õhtune meeldetuletus; tühistatakse, kui see on telefonis veel alles. */
  legacyToday: 'reminder-today',
} as const;

/** Mis kell tuleb hommikune meeldetuletus. */
const DAILY_REMINDER_HOUR = 8;

/**
 * Ajastab igapäevase hommikuse meeldetuletuse kella 8-ks.
 * Tekstis pole nädala seisu, sest korduv teavitus ei uuene iseenesest ja vana arv eksitaks.
 * @param minMinutes mitu minutit liikumist teeb päeva täis (profiilist)
 */
export async function scheduleDailyReminder(minMinutes = 15): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: ids.daily, // sama ID asendab varasema
    content: {
      title: 'Tee täna oma päev täis',
      body: `${minMinutes} minutit liikumist on piisav. Ükskõik kui kiiresti või kaugele.`,
      data: { url: '/record/select' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: DAILY_REMINDER_HOUR,
      minute: 0,
      channelId: channels.reminders,
    },
  });
}

/**
 * Ajastab korduva meeldetuletuse igaks laupäevaks kell 10.
 * Kutsu pärast seda, kui kasutaja on teavitused lubanud.
 */
export async function scheduleWeeklyReminder(): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: ids.weekly,
    content: {
      title: 'Nädalavahetus on käes',
      body: 'Vaata, kas su nädala eesmärk on täis – veel on aega.',
      data: { url: '/' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 7, // 1 = pühapäev … 7 = laupäev
      hour: 10,
      minute: 0,
      channelId: channels.reminders,
    },
  });
}

/** Tühistab kõik meeldetuletused, nt väljalogimisel. */
export async function cancelAllReminders(): Promise<void> {
  await Promise.all(
    Object.values(ids).map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
}
