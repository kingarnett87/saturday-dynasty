const test = require("node:test");
const assert = require("node:assert/strict");

const {
  resolveJoinedWeek,
  resolveJoinedWeekForMidseasonAdd,
  getMemberJoinedWeek,
  isWeekEligibleForMember,
  filterEligibleScores,
  sumEligibleScorePoints,
  formatWeekScoreDisplay,
  countScoredEligibleWeeks,
  buildLateJoinMemberStatus,
} = require("../shared/memberJoinScoring.cjs");

test("join before week 1 is eligible for all weeks", () => {
  assert.equal(
    resolveJoinedWeek({
      currentWeek: 0,
      mode: "live",
    }),
    1
  );
});

test("join before week 2 excludes week 1", () => {
  assert.equal(
    resolveJoinedWeek({
      currentWeek: 1,
      mode: "live",
    }),
    2
  );
});

test("join before week 5 excludes weeks 1 through 4", () => {
  assert.equal(
    resolveJoinedWeek({
      currentWeek: 4,
      mode: "live",
    }),
    5
  );
});

test("join before week 10 excludes weeks 1 through 9", () => {
  assert.equal(
    resolveJoinedWeek({
      currentWeek: 9,
      mode: "live",
    }),
    10
  );
});

test("admin adds member midseason on current week", () => {
  assert.equal(
    resolveJoinedWeekForMidseasonAdd({
      currentWeek: 5,
      mode: "live",
    }),
    5
  );
});

test("invite accepted midseason uses explicit first eligible week", () => {
  assert.equal(
    resolveJoinedWeek({
      currentWeek: 4,
      mode: "live",
      firstEligibleWeek: 5,
    }),
    5
  );
});

test("legacy members without joinedWeek remain eligible for all weeks", () => {
  assert.equal(getMemberJoinedWeek({}), 1);
  assert.equal(
    isWeekEligibleForMember(1, {}),
    true
  );
});

test("season totals only include eligible weeks", () => {
  const memberData = { joinedWeek: 5 };
  const scores = [
    { week: 4, points: 11 },
    { week: 5, points: 10 },
    { week: 6, points: 8 },
  ];

  assert.equal(
    sumEligibleScorePoints(
      scores,
      memberData
    ),
    18
  );
});

test("weekly standings do not award ineligible weeks", () => {
  const memberData = { joinedWeek: 3 };

  assert.equal(
    formatWeekScoreDisplay(11, 1, memberData),
    "—"
  );
  assert.equal(
    formatWeekScoreDisplay(11, 1, memberData, { leagueType: "standard" }, "not-eligible"),
    "Not Eligible"
  );
  assert.equal(
    formatWeekScoreDisplay(12, 3, memberData),
    12
  );

  assert.deepEqual(
    filterEligibleScores(
      [
        { week: 1, points: 11 },
        { week: 2, points: 9 },
        { week: 3, points: 13 },
      ],
      memberData
    ),
    [{ week: 3, points: 13 }]
  );
});

test("totals ignore previous weeks", () => {
  const memberData = { joinedWeek: 6 };
  const scores = [
    { week: 1, points: 11 },
    { week: 5, points: 9 },
    { week: 6, points: 11 },
    { week: 7, points: 13 },
  ];

  assert.equal(
    sumEligibleScorePoints(scores, memberData),
    24
  );
  assert.equal(
    countScoredEligibleWeeks(
      scores,
      memberData,
      { leagueType: "standard" }
    ),
    2
  );
});

test("late join member status tracks waiting members", () => {
  const status = buildLateJoinMemberStatus({
    memberData: { joinedWeek: 5, username: "Player" },
    memberId: "uid-1",
    league: { id: "l1", leagueType: "standard", leagueName: "Test" },
    currentWeek: 4,
    mode: "live",
  });

  assert.equal(status.waiting, true);
  assert.equal(status.eligible, false);
  assert.equal(
    status.currentStatus,
    "Waiting For Eligibility"
  );
});
