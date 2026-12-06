/**
 * Tiimikaaslaste teated: hoog ja müks.
 * Vastutaja: Liige 1 (hoo ja müksu salvestamine: Liige 6)
 *
 * Need on lokaalsed teavitused. Millal neid näidata, otsustab useTeamNotifications:
 * Supabase Realtime'i sündmuse peale (rakendus lahti) või rakenduse avamisel
 * vahepeal tulnud hoogude ja müksude kohta. Suletud rakendusele teavitust ei tule,
 * selleks oleks vaja serverist saadetud push-teavitust.
 */
import * as Notifications from 'expo-notifications';
import { joinNames } from '@/features/team/feed';
import { channels } from './setup';

/**
 * Teavitus: keegi andis sinu trennile hoogu.
 * @param from kes andis, nt "Martin" või ["Martin", "Kadri"] (mitu korraga)
 * @param activityTitle millisele trennile, nt "Õhtune kõnd"
 * @param total mitu hoogu sellel trennil nüüd kokku on
 * @param activityId trenni ID – teavitusele vajutades avatakse see postitus
 */
export async function notifyHoog(
  from: string | readonly string[],
  activityTitle: string,
  total: number,
  activityId: string,
): Promise<void> {
  const names = typeof from === 'string' ? [from] : from;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${joinNames(names)} ${names.length > 1 ? 'andsid' : 'andis'} sulle hoogu`,
      body: `Sinu trennil „${activityTitle}" on nüüd ${total === 1 ? '1 hoog' : `${total} hoogu`}.`,
      data: { url: `/team/post/${activityId}` },
    },
    trigger: { channelId: channels.team }, // kohe
  });
}

/**
 * Teavitus: tiimikaaslane müksas sind liikuma.
 * @param fromName kes müksas, nt "Kadri"
 * @param teamDaysLeft mitu päeva on tiimil nädala eesmärgist puudu (kui teada)
 */
export async function notifyNudge(fromName: string, teamDaysLeft?: number): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${fromName} müksas sind`,
      body:
        teamDaysLeft === undefined
          ? 'Tule liikuma! Tiim ootab sind.'
          : `Tule liikuma! Tiimil on nädala eesmärgist puudu veel ${teamDaysLeft} päeva.`,
      data: { url: '/record/select' },
    },
    trigger: { channelId: channels.team }, // kohe
  });
}
