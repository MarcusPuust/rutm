/**
 * Tiimi nädala ja rütmi arvutus ning müksu reeglid.
 * Vastutaja: Liige 6
 *
 * Puhtad funktsioonid ilma käitusaegsete importideta, et neid saaks testida otse Node'iga
 * (tests/team.test.cjs). Ühe liikme nädala annab Liige 5 funktsioon getWeekProgress.
 */

/** Ühe liikme nädala seis, mida tiimi kokkuvõte vajab. */
export interface MemberWeekCount {
  /** Mitu aktiivset päeva sel nädalal on täis */
  activeDays: number;
  /** Liikme enda nädala eesmärk (2–5 päeva) */
  goalDays: number;
}

/** Tiimi nädala kokkuvõte ülevaate kaardile. */
export interface TeamWeek {
  /** Liikmete aktiivsed päevad kokku, igaühel kuni tema eesmärgini */
  activeDays: number;
  /** Liikmete eesmärgid kokku */
  goalDays: number;
  /** 0–1, edenemisriba laius */
  ratio: number;
  /** Kas kõik liikmed on oma osa teinud */
  complete: boolean;
}

/**
 * Tiimi nädal = liikmete aktiivsete päevade summa / liikmete eesmärkide summa.
 * Iga liikme panus on piiratud tema eesmärgiga: kui üks teeb 7 päeva, ei täida see
 * teiste osa ära. Nii vastab "6 / 9" tekstile "kui kõik teevad oma osa".
 * @param members iga liikme selle nädala seis
 * @returns tiimi nädala kokkuvõte
 */
export function combineTeamWeek(members: readonly MemberWeekCount[]): TeamWeek {
  const goalDays = members.reduce((sum, member) => sum + Math.max(0, member.goalDays), 0);
  const activeDays = members.reduce(
    (sum, member) => sum + Math.min(Math.max(0, member.activeDays), Math.max(0, member.goalDays)),
    0,
  );
  return {
    activeDays,
    goalDays,
    ratio: goalDays > 0 ? activeDays / goalDays : 0,
    complete: goalDays > 0 && activeDays >= goalDays,
  };
}

/**
 * Tiimi rütm: mitu nädalat järjest on KÕIK liikmed oma eesmärgi täitnud.
 * See on liikmete eelmiste nädalate rütmide miinimum, millele lisandub käesolev nädal,
 * kui see on juba kõigil täis. Pooleliolev nädal rütmi ei katkesta.
 * @param previousStreaks iga liikme rütm eelmise nädala lõpu seisuga
 * @param currentWeekComplete kas käesolev nädal on kogu tiimil täis
 */
export function teamStreak(
  previousStreaks: readonly number[],
  currentWeekComplete: boolean,
): number {
  if (previousStreaks.length === 0) return 0;
  return Math.min(...previousStreaks) + (currentWeekComplete ? 1 : 0);
}

/**
 * Mitu päeva on pärast tänast nädala lõpuni (pühapäeval 0).
 * @param today tänane kuupäev kohaliku aja järgi
 */
export function daysLeftInWeek(today: Date): number {
  return 6 - ((today.getDay() + 6) % 7);
}

/**
 * Tekst "nädal lõpeb 4 päeva pärast" ülevaate kaardile.
 * @param daysLeft päevi pärast tänast (vt daysLeftInWeek)
 */
export function weekEndsLabel(daysLeft: number): string {
  if (daysLeft <= 0) return 'nädal lõpeb täna';
  if (daysLeft === 1) return 'nädal lõpeb homme';
  return `nädal lõpeb ${daysLeft} päeva pärast`;
}

/**
 * Selgitus tiimi kaardil: ühine eesmärk ja mis juhtub tiimi rütmiga.
 * @param goals liikmete nädala eesmärgid
 * @param streak tiimi rütm (teamStreak)
 * @param complete kas tiimi nädal on juba täis
 */
export function teamGoalText(goals: readonly number[], streak: number, complete: boolean): string {
  const same = goals.length > 0 && goals.every((goal) => goal === goals[0]);
  const goal = same
    ? `igaüks ${goals[0]} ${goals[0] === 1 ? 'päev' : 'päeva'}`
    : 'igaüks oma eesmärk';
  if (complete) {
    return `Ühine eesmärk: ${goal}. Nädal on täis – tiimi rütm on ${weeks(streak)}.`;
  }
  return `Ühine eesmärk: ${goal}. Kui kõik teevad oma osa, kasvab tiimi rütm ${weeks(streak + 1, true)}.`;
}

/** "1 nädal" / "6 nädalat"; saava käändega "1 nädalale" / "6 nädalale". */
function weeks(count: number, allative = false): string {
  if (allative) return `${count} nädalale`;
  return `${count} ${count === 1 ? 'nädal' : 'nädalat'}`;
}

/**
 * Pealkirja kohal olev rida "Tiim · 3 liiget".
 * @param count liikmete arv
 */
export function memberCountLabel(count: number): string {
  return `Tiim · ${count} ${count === 1 ? 'liige' : 'liiget'}`;
}

/**
 * Kas liikme real näidatakse "Müksa" nuppu numbrite asemel.
 * Iseennast ei müksata ja kes on nädala juba täis teinud, seda ka mitte.
 */
export function shouldOfferNudge(isMe: boolean, weekComplete: boolean): boolean {
  return !isMe && !weekComplete;
}

/** Müks: üks tiimikaaslane tuletab teisele meelde liikuda. */
export interface Nudge {
  fromUserId: string;
  toUserId: string;
  /** ISO aeg */
  createdAt: string;
}

/**
 * Kas `fromUserId` on täna juba `toUserId`-d müksanud. Ühte inimest saab müksata
 * kord päevas, et teavitused ei muutuks tüütuks.
 * @param nudges kõik müksud
 * @param now praegune aeg (päev arvutatakse kohaliku aja järgi)
 */
export function hasNudgedToday(
  nudges: readonly Nudge[],
  fromUserId: string,
  toUserId: string,
  now: Date,
): boolean {
  return nudges.some((nudge) => {
    if (nudge.fromUserId !== fromUserId || nudge.toUserId !== toUserId) return false;
    const sent = new Date(nudge.createdAt);
    return (
      sent.getFullYear() === now.getFullYear() &&
      sent.getMonth() === now.getMonth() &&
      sent.getDate() === now.getDate()
    );
  });
}
