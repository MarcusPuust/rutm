/** Tiimi loomine, kutsumine ja liitumine. Vastutaja: Liige 3. */
import * as Linking from 'expo-linking';
import { getSupabase } from '@/lib/supabase';
import type { TeamRow } from '@/types/database';

/** Loob tiimi ja lisab kasutaja selle liikmeks; kutsekoodi teeb andmebaas. */
export async function createTeam(name: string): Promise<TeamRow> {
  const { data, error } = await getSupabase().rpc('create_team', { team_name: name });
  if (error) throw error;
  return data;
}

/** Lisab kasutaja kutsekoodi järgi tiimi. */
export async function joinTeam(code: string): Promise<TeamRow> {
  const { data, error } = await getSupabase().rpc('join_team', { code });
  if (error) throw error;
  return data;
}

/** Link, mis avab kutse ekraani koos koodiga: rutm://… (Expo Go's exp://…). */
export function inviteLink(code: string): string {
  return Linking.createURL('invite', { queryParams: { code } });
}

/** Annab eestikeelse veateate tiimi loomise ja liitumise vigadele. */
export function teamErrorMessage(error: unknown): string {
  const message =
    error && typeof error === 'object' && 'message' in error ? error.message : undefined;
  switch (message) {
    case 'team_not_found':
      return 'Sellise koodiga tiimi ei leitud.';
    case 'team_full':
      return 'Tiim on täis (kuni 6 liiget).';
    default:
      return 'Midagi läks valesti. Kontrolli ühendust ja proovi uuesti.';
  }
}
