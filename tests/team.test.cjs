/** Liige 6: tiimi nädala, rütmi, müksu ja voo loogika testid (Node 22+). */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  combineTeamWeek,
  teamStreak,
  daysLeftInWeek,
  weekEndsLabel,
  teamGoalText,
  memberCountLabel,
  shouldOfferNudge,
  hasNudgedToday,
} = require('../src/features/team/progress.ts');
const {
  formatPostTime,
  activityTitle,
  activeDayOrdinal,
  joinNames,
  hoogSentence,
  toggleReaction,
  isInFeed,
  formatSpeed,
} = require('../src/features/team/feed.ts');

// 2. detsember 2026 on kolmapäev
const wednesday = new Date(2026, 11, 2, 10, 0);
const at = (day, hour = 12, minute = 0, month = 12) => new Date(2026, month - 1, day, hour, minute);

test('Tiimi nädal: disaini näide 3 + 2 + 1 = 6 / 9', () => {
  const week = combineTeamWeek([
    { activeDays: 3, goalDays: 3 },
    { activeDays: 2, goalDays: 3 },
    { activeDays: 1, goalDays: 3 },
  ]);
  assert.deepEqual(week, { activeDays: 6, goalDays: 9, ratio: 6 / 9, complete: false });
});
test('Tiimi nädal: ühe liikme lisapäevad ei täida teiste osa', () => {
  const week = combineTeamWeek([
    { activeDays: 7, goalDays: 3 },
    { activeDays: 0, goalDays: 3 },
  ]);
  assert.equal(week.activeDays, 3);
  assert.equal(week.complete, false);
});
test('Tiimi nädal: täis, kui kõik on oma eesmärgi teinud; tühi tiim ei ole täis', () => {
  assert.equal(
    combineTeamWeek([
      { activeDays: 3, goalDays: 3 },
      { activeDays: 2, goalDays: 2 },
    ]).complete,
    true,
  );
  assert.deepEqual(combineTeamWeek([]), { activeDays: 0, goalDays: 0, ratio: 0, complete: false });
});
test('Tiimi rütm: nõrgim liige määrab, käesolev täis nädal lisab ühe', () => {
  assert.equal(teamStreak([5, 5, 5], false), 5);
  assert.equal(teamStreak([6, 2, 5], true), 3);
  // Üks liige alustas alles sel nädalal: rütm 1 ainult siis, kui kõik on täis
  assert.equal(teamStreak([5, 0], false), 0);
  assert.equal(teamStreak([], true), 0);
});
test('Nädala lõpp: kolmapäeval 4 päeva, pühapäeval täna', () => {
  assert.equal(daysLeftInWeek(wednesday), 4);
  assert.equal(daysLeftInWeek(at(6)), 0);
  assert.equal(daysLeftInWeek(at(30, 12, 0, 11)), 6); // 30. nov on esmaspäev
  assert.equal(weekEndsLabel(4), 'nädal lõpeb 4 päeva pärast');
  assert.equal(weekEndsLabel(1), 'nädal lõpeb homme');
  assert.equal(weekEndsLabel(0), 'nädal lõpeb täna');
});
test('Ühise eesmärgi tekst', () => {
  assert.equal(
    teamGoalText([3, 3, 3], 5, false),
    'Ühine eesmärk: igaüks 3 päeva. Kui kõik teevad oma osa, kasvab tiimi rütm 6 nädalale.',
  );
  assert.equal(
    teamGoalText([3, 2], 1, true),
    'Ühine eesmärk: igaüks oma eesmärk. Nädal on täis – tiimi rütm on 1 nädal.',
  );
});
test('Liikmete arv', () => {
  assert.equal(memberCountLabel(1), 'Tiim · 1 liige');
  assert.equal(memberCountLabel(3), 'Tiim · 3 liiget');
});
test('Müks: ainult teistele, kelle nädal pole veel täis; kord päevas', () => {
  assert.equal(shouldOfferNudge(false, false), true);
  assert.equal(shouldOfferNudge(true, false), false);
  assert.equal(shouldOfferNudge(false, true), false);
  const nudges = [{ fromUserId: 'u1', toUserId: 'u3', createdAt: at(2, 8).toISOString() }];
  assert.equal(hasNudgedToday(nudges, 'u1', 'u3', wednesday), true);
  assert.equal(hasNudgedToday(nudges, 'u1', 'u2', wednesday), false);
  assert.equal(hasNudgedToday(nudges, 'u2', 'u3', wednesday), false);
  assert.equal(hasNudgedToday(nudges, 'u1', 'u3', at(3, 8)), false);
});
test('Postituse aeg: täna, eile, nädalapäev, kuupäev', () => {
  assert.equal(formatPostTime(at(2, 7, 10), wednesday), 'täna 07:10');
  assert.equal(formatPostTime(at(1, 18, 40), wednesday), 'eile 18:40');
  assert.equal(formatPostTime(at(30, 19, 5, 11), wednesday), 'esmaspäev 19:05');
  assert.equal(formatPostTime(at(25, 7, 0, 11), wednesday), '25. nov 07:00');
});
test('Trenni pealkiri kellaaja järgi', () => {
  assert.equal(activityTitle('run', at(2, 7, 10)), 'Hommikujooks');
  assert.equal(activityTitle('bike', at(1, 18, 40)), 'Õhtune rattasõit');
  assert.equal(activityTitle('walk', at(30, 19, 5, 11)), 'Õhtune kõnd');
  assert.equal(activityTitle('walk', at(2, 13)), 'Päevane kõnd');
  assert.equal(activityTitle('run', at(2, 23, 30)), 'Öine jooks');
});
test('Mitmes aktiivne päev sel nädalal', () => {
  const days = ['2026-12-02', '2026-11-30', '2026-12-01'];
  assert.equal(activeDayOrdinal('2026-12-02', days), 3);
  assert.equal(activeDayOrdinal('2026-11-30', days), 1);
  assert.equal(activeDayOrdinal('2026-12-03', days), null);
});
test('Hoo andjad tekstina', () => {
  assert.equal(joinNames([]), '');
  assert.equal(joinNames(['Tõnis']), 'Tõnis');
  assert.equal(joinNames(['Kadri', 'Tõnis']), 'Kadri ja Tõnis');
  assert.equal(joinNames(['Sina', 'Kadri', 'Tõnis']), 'Sina, Kadri ja Tõnis');
  assert.equal(hoogSentence(['Tõnis'], false), 'Tõnis andis hoogu');
  assert.equal(hoogSentence(['Kadri', 'Tõnis'], true), 'Kadri ja Tõnis andsid hoogu');
  assert.equal(hoogSentence(['Sina'], false), 'Sina andsid hoogu');
  assert.equal(hoogSentence([], true), 'Hoogu pole veel antud');
  assert.equal(hoogSentence([], false), 'Anna esimesena hoogu');
});
test('Hoog: teine vajutus eemaldab, sisendit ei muudeta', () => {
  const start = [{ activityId: 'a1', userId: 'u3', createdAt: 'x' }];
  const given = toggleReaction(start, 'a1', 'u1', wednesday);
  assert.equal(given.length, 2);
  assert.equal(start.length, 1);
  const removed = toggleReaction(given, 'a1', 'u1', wednesday);
  assert.deepEqual(removed, start);
  // Teise trenni hoog ei mõjuta
  assert.equal(toggleReaction(given, 'a2', 'u1', wednesday).length, 3);
});
test('Voog: ainult jagatud, mitte tulevased ega üle 14 päeva vanad', () => {
  assert.equal(isInFeed(at(2, 7), true, wednesday), true);
  assert.equal(isInFeed(at(2, 7), false, wednesday), false);
  assert.equal(isInFeed(at(2, 18), true, wednesday), false);
  assert.equal(isInFeed(at(19, 12, 0, 11), true, wednesday), true);
  assert.equal(isInFeed(at(18, 12, 0, 11), true, wednesday), false);
});
test('Rattasõidu kiirus', () => {
  assert.equal(formatSpeed(18300, 3130), '21,0');
  assert.equal(formatSpeed(1000, 0), '–');
});
