/**
 * Valdkond: notifications – teavitused
 * Vastutaja: Liige 1
 *
 * Lokaalsed teavitused (töötavad ka Expo Go's):
 *  - meeldetuletused: "Täna on veel liikumata", nädalavahetuse meeldetuletus
 *  - tiim: hoog ja müks (Supabase Realtime + kontroll rakenduse avamisel)
 * Push-teavitusi serverist pole: suletud rakendusele hoo ja müksu teavitust ei tule.
 *
 * Kasutus mujal:
 *   import { requestNotificationPermission } from '@/features/notifications';
 */
export * from './permissions';
export * from './reminders';
export * from './setup';
export * from './team';
export * from './useNotificationNavigation';
export * from './useReminders';
export * from './useTeamNotifications';
