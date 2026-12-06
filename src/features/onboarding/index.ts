/**
 * Valdkond: onboarding
 * Vastutaja: Liige 3
 *
 * Eesmärgi salvestamine, õiguste küsimine, terviseandmete nõusolek, tiimi loomine ja liitumine.
 *
 * Reegel: ekraanid (src/app/) kutsuvad siit hook'e ja funktsioone,
 * aga ei räägi ise otse Supabase'iga.
 */
export * from './health';
export * from './permissions';
export * from './profile';
export * from './team';
