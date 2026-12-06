/** Sisselogitud kasutaja tiimid koos liikmetega. Vastutaja: Liige 3 (kasutab ka Liige 6). */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getWeekProgress, useActivities } from '@/features/activities';
import { getSupabase } from '@/lib/supabase';
import type { Activity } from '@/types';
import { combineTeamWeek, type TeamWeek } from './progress';

type TeamMember = { id: string; name: string; weeklyGoalDays: number; minMinutes: number };

type LoadedTeam = {
  id: string;
  name: string;
  /** Liitumise järjekorras */
  members: TeamMember[];
};

export type TeamWithMembers = LoadedTeam & { week: TeamWeek };

/** Andmebaasi reeglid (RLS) tagastavad ainult kasutaja enda tiimid. */
async function loadTeams(): Promise<LoadedTeam[]> {
  const { data, error } = await getSupabase()
    .from('teams')
    .select('id, name, team_members(profiles(id, name, weekly_goal_days, min_minutes))')
    .order('created_at')
    .order('joined_at', { referencedTable: 'team_members' });
  if (error) throw error;
  return data.map((team) => ({
    id: team.id,
    name: team.name,
    members: team.team_members.map(({ profiles }) => ({
      id: profiles.id,
      name: profiles.name,
      weeklyGoalDays: profiles.weekly_goal_days,
      minMinutes: profiles.min_minutes,
    })),
  }));
}

/**
 * Tiimi nädal nagu tiimi ekraanil (Liige 6 combineTeamWeek).
 * Tiimikaaslaste trenne veel pole, seega loetakse ainult kasutaja enda trenne.
 * @param members tiimi liikmed
 * @param userId sisselogitud kasutaja (puudub → kõigi päevad 0)
 * @param own kasutaja enda trennid
 */
function teamWeek(
  members: TeamMember[],
  userId: string | undefined,
  own: readonly Activity[],
): TeamWeek {
  return combineTeamWeek(
    members.map((member) => getWeekProgress(member.id === userId ? own : [], member)),
  );
}

/**
 * Laeb tiimid iga kord, kui ekraan avatakse; seni jäävad nähtavale eelmised andmed.
 * @param userId sisselogitud kasutaja; profiil vajab ainult nimesid ja võib selle ära jätta
 * @returns teams on null, kuni esimene laadimine õnnestub
 */
export function useTeams(userId?: string) {
  const own = useActivities();
  const [teams, setTeams] = useState<LoadedTeam[] | null>(null);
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

  return {
    teams: teams?.map((team) => ({ ...team, week: teamWeek(team.members, userId, own) })) ?? null,
    failed,
    retry: load,
  };
}
