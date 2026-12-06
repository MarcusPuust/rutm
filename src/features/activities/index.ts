/**
 * Valdkond: activities
 * Vastutaja: Liige 5
 *
 * Treeningute lugemine, tiimile jagamine ning
 * aktiivse päeva, nädala ja rütmi arvutamine.
 *
 * Reegel: ekraanid (src/app/) kutsuvad siit hook'e
 * ja funktsioone, mitte ei tee otse Supabase'i päringuid.
 */

export * from './progress';
export * from './repository';
export * from './useActivities';

// Ajutised ekspordid kuni kokkuvõtte ja ajaloo
// vaadete täieliku integreerimiseni pärisandmetega.
export { createDemoActivity, demoProfile, saveActivity } from './mockRepository';
