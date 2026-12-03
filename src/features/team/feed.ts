/**
 * Tiimi voo reeglid ja tekstid: postituse pealkiri, aeg, hoo andjad, hoo lisamine/eemaldamine.
 * Vastutaja: Liige 6
 *
 * Puhtad funktsioonid ilma käitusaegsete importideta (testid: tests/team.test.cjs).
 */
import type { ActivityType, Reaction } from '@/types';

/** Mitme päeva trennid voos näha on. */
export const FEED_DAYS = 14;

const weekdays = [
  'pühapäev',
  'esmaspäev',
  'teisipäev',
  'kolmapäev',
  'neljapäev',
  'reede',
  'laupäev',
];
const months = [
  'jaan',
  'veebr',
  'märts',
  'apr',
  'mai',
  'juuni',
  'juuli',
  'aug',
  'sept',
  'okt',
  'nov',
  'dets',
];

/** Kohaliku päeva algus. */
function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Mitu kalendripäeva on `date`-st `now`-ni (sama päev = 0). */
function daysAgo(date: Date, now: Date): number {
  return Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000);
}

/** Kellaaeg kujul "07:10". */
function clock(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Postituse aeg nagu disainis: "täna 07:10", "eile 18:40", "teisipäev 18:40",
 * vanemad "12. nov 07:10".
 * @param date trenni algus
 * @param now praegune aeg
 */
export function formatPostTime(date: Date, now: Date): string {
  const ago = daysAgo(date, now);
  if (ago === 0) return `täna ${clock(date)}`;
  if (ago === 1) return `eile ${clock(date)}`;
  if (ago > 1 && ago < 7) return `${weekdays[date.getDay()]} ${clock(date)}`;
  return `${date.getDate()}. ${months[date.getMonth()]} ${clock(date)}`;
}

/**
 * Trenni pealkiri kellaaja ja liigi järgi: "Hommikujooks", "Õhtune rattasõit".
 * @param type trenni liik
 * @param date trenni algus
 */
export function activityTitle(type: ActivityType, date: Date): string {
  const hour = date.getHours();
  const noun = { run: 'jooks', walk: 'kõnd', bike: 'rattasõit' }[type];
  if (hour >= 5 && hour < 11) return type === 'run' ? 'Hommikujooks' : `Hommikune ${noun}`;
  if (hour >= 11 && hour < 17) return `Päevane ${noun}`;
  if (hour >= 17 && hour < 23) return `Õhtune ${noun}`;
  return `Öine ${noun}`;
}

/**
 * Mitmes aktiivne päev see nädalal oli: "3. päev sel nädalal".
 * @param day trenni päev (YYYY-MM-DD)
 * @param activeDaysOfWeek selle inimese selle nädala aktiivsed päevad (YYYY-MM-DD)
 * @returns järjekorranumber või null, kui see päev aktiivseks ei saanud
 */
export function activeDayOrdinal(day: string, activeDaysOfWeek: readonly string[]): number | null {
  const sorted = [...activeDaysOfWeek].sort();
  const index = sorted.indexOf(day);
  return index === -1 ? null : index + 1;
}

/**
 * Nimed loeteluna: "Kadri", "Kadri ja Tõnis", "Kadri, Tõnis ja Mari".
 * @param names nimed järjekorras
 */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} ja ${names[names.length - 1]}`;
}

/**
 * Lause postituse all: "Tõnis andis hoogu", "Kadri ja Tõnis andsid hoogu".
 * @param names hoo andjate nimed ("Sina" tähistab kasutajat ennast)
 * @param isMine kas postitus on kasutaja enda oma
 */
export function hoogSentence(names: readonly string[], isMine: boolean): string {
  if (names.length === 0) return isMine ? 'Hoogu pole veel antud' : 'Anna esimesena hoogu';
  // "Sina andsid" – ainsuse 2. pööre on sama kuju mis mitmus
  const plural = names.length > 1 || names[0] === 'Sina';
  return `${joinNames(names)} ${plural ? 'andsid' : 'andis'} hoogu`;
}

/**
 * Lisab või eemaldab kasutaja hoo trennile (lüliti). Ei muuda sisendit.
 * @param reactions kõik hood
 * @param activityId mis trennile
 * @param userId kes annab
 * @param now aeg uuele hoole
 * @returns uus hoogude nimekiri
 */
export function toggleReaction(
  reactions: readonly Reaction[],
  activityId: string,
  userId: string,
  now: Date,
): Reaction[] {
  const given = reactions.some((r) => r.activityId === activityId && r.userId === userId);
  if (given) return reactions.filter((r) => !(r.activityId === activityId && r.userId === userId));
  return [...reactions, { activityId, userId, createdAt: now.toISOString() }];
}

/**
 * Kas trenn kuulub voogu: jagatud, mitte tulevikus ja viimase FEED_DAYS päeva sees.
 * @param startedAt trenni algus
 * @param sharedToTeam kas omanik jagas trenni tiimiga
 * @param now praegune aeg
 */
export function isInFeed(startedAt: Date, sharedToTeam: boolean, now: Date): boolean {
  const ago = daysAgo(startedAt, now);
  return sharedToTeam && startedAt <= now && ago < FEED_DAYS;
}

/**
 * Distants kilomeetrites ilma ühikuta, kujul "5,4" (ühik kuvatakse numbrikastis väiksemalt).
 * @param meters distants meetrites
 */
export function formatKm(meters: number): string {
  return (meters / 1000).toFixed(1).replace('.', ',');
}

/**
 * Keskmine kiirus rattasõidu jaoks, kujul "16,9".
 * @param distanceMeters distants meetrites
 * @param durationSeconds kestus sekundites
 */
export function formatSpeed(distanceMeters: number, durationSeconds: number): string {
  if (durationSeconds <= 0) return '–';
  return ((distanceMeters / durationSeconds) * 3.6).toFixed(1).replace('.', ',');
}
