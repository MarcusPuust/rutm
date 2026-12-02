/** Sisselogitud kasutaja tiimid koos liikmetega. Vastutaja: Liige 3 (kasutab ka Liige 6). */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getSupabase } from '@/lib/supabase';

export type TeamWithMembers = {
  id: string;
  name: string;
  /** Liitumise järjekorras */
  members: { id: string; name: string }[];
};

/** Andmebaasi reeglid (RLS) tagastavad ainult kasutaja enda tiimid. */
async function loadTeams(): Promise<TeamWithMembers[]> {
  const { data, error } = await getSupabase()
    .from('teams')
    .select('id, name, team_members(profiles(id, name))')
    .order('created_at')
    .order('joined_at', { referencedTable: 'team_members' });
  if (error) throw error;
  return data.map((team) => ({
    id: team.id,
    name: team.name,
    members: team.team_members.map((member) => member.profiles),
  }));
}

/**
 * Laeb tiimid iga kord, kui ekraan avatakse; seni jäävad nähtavale eelmised andmed.
 * @returns teams on null, kuni esimene laadimine õnnestub
 */
export function useTeams() {
  const [teams, setTeams] = useState<TeamWithMembers[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    let active = true;
    setFailed(false);
    loadTeams()
      .then((result) => {
        if (active) setTeams(result);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);
  useFocusEffect(load);

  return { teams, failed, retry: load };
}
