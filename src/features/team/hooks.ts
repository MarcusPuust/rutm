/**
 * Tiimi ekraanide hook'id: ülevaade (16), voog (17) ja postitus (18).
 * Vastutaja: Liige 6
 *
 * Ekraanid kutsuvad ainult neid. Andmed:
 *  - tiim ja liikmed: Supabase (useCurrentTeam.ts)
 *  - kasutaja enda trennid: Liige 5 andmeallikas (useActivities)
 *  - tiimikaaslaste jagatud trennid: Supabase (useTeammateActivities.ts)
 *  - hood, müksud: Supabase (repository.ts, tabelid reactions ja nudges)
 * Nädala ja rütmi arvutus tuleb Liige 5 loogikast (features/activities).
 */
import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  activeDayKeys,
  addDays,
  dayKey,
  getStreak,
  getWeekProgress,
  startOfWeek,
  useActivities,
  type WeekDayStatus,
} from '@/features/activities';
import { activityPace } from '@/features/activities/presentation';
import { formatDistance, formatDuration } from '@/lib/format';
import type { Activity, Profile, Reaction } from '@/types';
import {
  activeDayOrdinal,
  activityTitle,
  formatPostTime,
  hoogSentence,
  isInFeed,
  joinNames,
} from './feed';
import { loadTeamActivity, markFeedSeen, sendNudge, toggleHoog, useTeamState } from './repository';
import {
  combineTeamWeek,
  daysLeftInWeek,
  hasNudgedToday,
  memberCountLabel,
  shouldOfferNudge,
  teamGoalText,
  teamStreak,
  weekEndsLabel,
  type Nudge,
  type TeamWeek,
} from './progress';
import { useCurrentTeam, type CurrentTeamState } from './useCurrentTeam';
import { useTeammateActivities } from './useTeammateActivities';

/** Ühe liikme rida ülevaates. */
export interface MemberWeek {
  profile: Profile;
  isMe: boolean;
  /** 7 päeva olekud esmaspäevast */
  days: WeekDayStatus[];
  activeDays: number;
  goalDays: number;
  complete: boolean;
  /** Kas näidata "Müksa" nuppu */
  offerNudge: boolean;
  /** Kas kasutaja on teda täna juba müksanud */
  nudgedToday: boolean;
}

/** Üks postitus voos (tiimikaaslase või enda jagatud trenn). */
export interface FeedPost {
  activity: Activity;
  author: Profile;
  isMine: boolean;
  /** "Hommikujooks" */
  title: string;
  /** "täna 07:10 · 3. päev sel nädalal" */
  meta: string;
  /** "32:08 · 5,4 km · 5:57 /km" */
  stats: string;
  hasRoute: boolean;
  hoogCount: number;
  iGaveHoog: boolean;
  /** Hoo andjad, kasutaja ise esimesena */
  hoogGivers: Profile[];
  /** "Kadri ja Tõnis" */
  hoogNames: string;
  /** "Kadri ja Tõnis andsid hoogu" */
  hoogSentence: string;
}

/** Laaditud tiim koos kõigi andmetega, mida ekraanid vajavad. */
interface TeamContext {
  me: Profile;
  members: Profile[];
  teamName: string;
  activities: Activity[];
  reactions: Reaction[];
  nudges: Nudge[];
  feedSeenAt: string;
}

/** Laadimata või tiimita olek ekraanide jaoks ("loading", "error", "no-team"). */
export type TeamStatus = Exclude<CurrentTeamState, { status: 'ready' }>;

/**
 * Tiim, hood ja müksud Supabase'ist + trennid.
 * @returns ctx on null, kuni tiim pole laaditud (vt status)
 */
function useTeamContext(): { ctx: TeamContext | null; status: TeamStatus; retry: () => void } {
  const { state, retry } = useCurrentTeam();
  const own = useActivities();
  const store = useTeamState();
  const meId = state.status === 'ready' ? state.me.id : null;
  const teammateIds =
    state.status === 'ready'
      ? state.members.map((member) => member.id).filter((id) => id !== meId)
      : [];
  const teammates = useTeammateActivities(teammateIds);
  // Hood ja müksud värskendatakse iga kord, kui ekraan avatakse. Vea korral jäävad
  // nähtavale eelmised andmed – tiimi ekraan töötab ka siis.
  useFocusEffect(
    useCallback(() => {
      if (meId) loadTeamActivity(meId).catch(() => {});
    }, [meId]),
  );
  if (state.status !== 'ready') return { ctx: null, status: state, retry };

  // Enda kõik trennid (Liige 5) + tiimikaaslaste jagatud trennid.
  // Tiimikaaslase jagamata trenne RLS ei anna, seega need tema nädalas ei loe.
  const activities = [
    ...own.map((activity) => ({ ...activity, userId: state.me.id })),
    ...teammates,
  ];
  return {
    ctx: {
      me: state.me,
      members: state.members,
      teamName: state.teamName,
      activities,
      // Teise kasutaja andmeid (enne väljalogimist) ei näidata, kuni uued on laaditud
      reactions: store.userId === state.me.id ? store.reactions : [],
      nudges: store.userId === state.me.id ? store.nudges : [],
      feedSeenAt: store.feedSeenAt,
    },
    status: { status: 'loading' },
    retry,
  };
}

/**
 * Hoo lisamine/eemaldamine trenni ID järgi; autor leitakse tiimi trennide seast.
 * @param ctx tiimi andmed
 * @returns funktsioon, mille ekraan saab nupule anda
 */
function hoogToggler(ctx: TeamContext): (activityId: string) => void {
  return (activityId) => {
    const ownerId = ctx.activities.find((activity) => activity.id === activityId)?.userId;
    if (ownerId) void toggleHoog(activityId, ownerId, ctx.me.id);
  };
}

/** Ühe inimese trennid. */
function activitiesOf(activities: readonly Activity[], userId: string): Activity[] {
  return activities.filter((activity) => activity.userId === userId);
}

/**
 * Teeb trennist voo postituse kõigi kuvatavate tekstidega.
 * @param activity jagatud trenn
 * @param ctx tiimi andmed
 * @param now praegune aeg
 */
function toPost(activity: Activity, ctx: TeamContext, now: Date): FeedPost | null {
  const author = ctx.members.find((member) => member.id === activity.userId);
  if (!author) return null;
  const isMine = author.id === ctx.me.id;
  const started = new Date(activity.startedAt);

  // "3. päev sel nädalal" ainult käesoleva nädala trennidel
  let ordinal: number | null = null;
  const weekStart = dayKey(startOfWeek(now));
  const key = dayKey(started);
  if (key >= weekStart) {
    const active = [...activeDayKeys(activitiesOf(ctx.activities, author.id), author.minMinutes)];
    ordinal = activeDayOrdinal(
      key,
      active.filter((day) => day >= weekStart),
    );
  }

  const givers = ctx.reactions
    .filter((reaction) => reaction.activityId === activity.id)
    .map((reaction) => ctx.members.find((member) => member.id === reaction.userId))
    .filter((member): member is Profile => member !== undefined)
    .sort((a, b) => Number(b.id === ctx.me.id) - Number(a.id === ctx.me.id));
  const names = givers.map((giver) => (giver.id === ctx.me.id ? 'Sina' : giver.name));
  const pace = activity.type === 'run' ? activityPace(activity) : '–';

  return {
    activity,
    author,
    isMine,
    title: activityTitle(activity.type, started),
    meta: [formatPostTime(started, now), ordinal ? `${ordinal}. päev sel nädalal` : null]
      .filter(Boolean)
      .join(' · '),
    stats: [
      formatDuration(activity.durationSeconds),
      formatDistance(activity.distanceMeters),
      pace !== '–' ? `${pace} /km` : null,
    ]
      .filter(Boolean)
      .join(' · '),
    hasRoute: activity.route.length >= 2,
    hoogCount: givers.length,
    iGaveHoog: givers.some((giver) => giver.id === ctx.me.id),
    hoogGivers: givers,
    hoogNames: joinNames(names),
    hoogSentence: hoogSentence(names, isMine),
  };
}

/** Voo postitused uuemast vanemani. */
function buildFeed(ctx: TeamContext, now: Date): FeedPost[] {
  return ctx.activities
    .filter((activity) => isInFeed(new Date(activity.startedAt), activity.sharedToTeam, now))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map((activity) => toPost(activity, ctx, now))
    .filter((post): post is FeedPost => post !== null);
}

/** Andmed ekraanile 16 "Tiim – ülevaade". */
export function useTeamOverview() {
  const { ctx, status, retry } = useTeamContext();
  if (!ctx) return { overview: null, status, retry };

  const now = new Date();
  const lastSunday = addDays(startOfWeek(now), -1);
  const rows = ctx.members.map((profile) => {
    const own = activitiesOf(ctx.activities, profile.id);
    const week = getWeekProgress(own, profile, now, now);
    const isMe = profile.id === ctx.me.id;
    const member: MemberWeek = {
      profile,
      isMe,
      days: week.days,
      activeDays: week.activeDays,
      goalDays: week.goalDays,
      complete: week.complete,
      offerNudge: shouldOfferNudge(isMe, week.complete),
      nudgedToday: hasNudgedToday(ctx.nudges, ctx.me.id, profile.id, now),
    };
    return { member, previousStreak: getStreak(own, profile, lastSunday) };
  });

  const week: TeamWeek = combineTeamWeek(rows.map((row) => row.member));
  const streak = teamStreak(
    rows.map((row) => row.previousStreak),
    week.complete,
  );
  // Enim päevi teinud eespool, sama arvu korral tähestiku järgi
  const members = rows
    .map((row) => row.member)
    .sort(
      (a, b) => b.activeDays - a.activeDays || a.profile.name.localeCompare(b.profile.name, 'et'),
    );
  const unseenPosts = buildFeed(ctx, now).filter(
    (post) => !post.isMine && post.activity.startedAt > ctx.feedSeenAt,
  ).length;
  const me = ctx.me.id;

  return {
    overview: {
      teamName: ctx.teamName,
      memberCount: memberCountLabel(ctx.members.length),
      week,
      streak,
      weekEnds: weekEndsLabel(daysLeftInWeek(now)),
      goalText: teamGoalText(
        ctx.members.map((member) => member.weeklyGoalDays),
        streak,
        week.complete,
      ),
      members,
      unseenPosts,
      nudge: (toUserId: string) => void sendNudge(me, toUserId),
    },
    status,
    retry,
  };
}

/** Andmed ekraanile 17 "Tiim – voog". */
export function useTeamFeed() {
  const { ctx, status, retry } = useTeamContext();
  if (!ctx) return { feed: null, status, retry, markFeedSeen };
  return {
    feed: {
      teamName: ctx.teamName,
      memberCount: memberCountLabel(ctx.members.length),
      posts: buildFeed(ctx, new Date()),
      toggleHoog: hoogToggler(ctx),
    },
    status,
    retry,
    markFeedSeen,
  };
}

/**
 * Andmed ekraanile 18 "Voo postitus".
 * @param id trenni ID aadressist /team/post/[id]
 * @returns post on null, kui seda pole, see pole tiimile jagatud või tiim alles laeb
 */
export function useFeedPost(id: string | undefined) {
  const { ctx, status, retry } = useTeamContext();
  if (!ctx) return { post: null, loaded: false, status, retry, toggleHoog: () => {} };
  const now = new Date();
  const activity = ctx.activities.find((item) => item.id === id);
  // Ka vanem jagatud trenn avaneb (nt teavitusest), kuigi voos seda enam pole
  const post =
    activity && activity.sharedToTeam && new Date(activity.startedAt) <= now
      ? toPost(activity, ctx, now)
      : null;
  return {
    post,
    loaded: true,
    status,
    retry,
    toggleHoog: hoogToggler(ctx),
  };
}
