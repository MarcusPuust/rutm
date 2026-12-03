/**
 * Sisselogitud kasutaja tiim ja selle liikmed Supabase'ist (tabelid teams, team_members, profiles).
 * Vastutaja: Liige 6
 *
 * RLS tagastab ainult kasutaja enda tiimid ja tiimikaaslaste profiilid.
 * Kui kasutaja on mitmes tiimis, näidatakse vanimat (tiimi valik lisandub hiljem).
 */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getSupabase } from '@/lib/supabase';
import type { Profile } from '@/types';

export type CurrentTeamState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'no-team' }
  | { status: 'ready'; teamId: string; teamName: string; me: Profile; members: Profile[] };

type ProfileFields = {
  id: string;
  name: string;
  weekly_goal_days: number;
  min_minutes: number;
};

/**
 * Andmebaasi rida rakenduse Profile-tüübiks.
 * avatar_url on privaatne failitee, mitte pildi aadress – pilt lisandub Storage'i etapis.
 */
function toProfile(row: ProfileFields): Profile {
  return {
    id: row.id,
    name: row.name,
    avatarUrl: null,
    weeklyGoalDays: row.weekly_goal_days,
    minMinutes: row.min_minutes,
  };
}

/** Laeb kasutaja vanima tiimi koos liikmetega liitumise järjekorras. */
async function loadCurrentTeam(): Promise<CurrentTeamState> {
  const client = getSupabase();
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError || !user) throw authError ?? new Error('Kasutaja puudub');

  const { data, error } = await client
    .from('teams')
    .select('id, name, team_members(profiles(id, name, weekly_goal_days, min_minutes))')
    .order('created_at')
    .order('joined_at', { referencedTable: 'team_members' })
    .limit(1);
  if (error) throw error;

  const team = data[0];
  if (!team) return { status: 'no-team' };
  const members = team.team_members.map((member) => toProfile(member.profiles));
  const me = members.find((member) => member.id === user.id);
  if (!me) throw new Error('Kasutaja ei ole tiimi liige');
  return { status: 'ready', teamId: team.id, teamName: team.name, me, members };
}

/**
 * Laeb tiimi iga kord, kui ekraan avatakse; seni jäävad nähtavale eelmised andmed.
 * @returns state – laadimise olek ja andmed; retry – proovi uuesti
 */
export function useCurrentTeam() {
  const [state, setState] = useState<CurrentTeamState>({ status: 'loading' });

  const load = useCallback(() => {
    let active = true;
    loadCurrentTeam()
      .then((result) => {
        if (active) setState(result);
      })
      .catch(() => {
        if (active) setState({ status: 'error' });
      });
    return () => {
      active = false;
    };
  }, []);
  useFocusEffect(load);

  return {
    state,
    retry: () => {
      setState({ status: 'loading' });
      load();
    },
  };
}
