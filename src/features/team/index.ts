/**
 * Valdkond: team
 * Vastutaja: Liige 6
 *
 * Tiimi liikmed ja nende nädal, voog, hoog, müks (andmed). Teavitused: features/notifications.
 *
 * Reegel: ekraanid (src/app/) kutsuvad siit hook'e ja funktsioone,
 * aga ei räägi ise otse Supabase'iga.
 */
/** Liige 3: kasutaja tiimid Supabase'ist (Täna ekraan). */
export * from './useTeams';
/** Liige 6: tiimi ülevaade, voog ja postitus. */
export { useFeedPost, useTeamFeed, useTeamOverview } from './hooks';
export type { FeedPost, MemberWeek } from './hooks';
export type { TeamWeek } from './progress';
