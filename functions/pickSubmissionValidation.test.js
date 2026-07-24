const test = require("node:test");
const assert = require("node:assert/strict");

const {
  isMemberWaitingForEligibility,
  isMemberEligibleForPickEdits,
  getWaitingForEligibilityMessage,
  validatePickSubmission,
} = require("../shared/pickSubmissionValidation.cjs");

const {
  getWeeklyPickLockMessage,
  getSeasonKickoffDate,
} = require("../shared/weeklyPickLock.cjs");

const weeklyPickLeague = {
  id: "league-1",
  leagueType: "standard",
};

const seasonLongLeague = {
  id: "league-2",
  leagueType: "season-long",
};

test("cannot submit before joinedWeek", () => {
  const result = validatePickSubmission({
    league: weeklyPickLeague,
    memberData: { joinedWeek: 5 },
    currentWeek: 4,
    mode: "live",
    rosterPickOverride: "unlocked",
  });

  assert.equal(result.allowed, false);
  assert.equal(result.errorCode, "not_eligible_yet");
});

test("cannot edit before joinedWeek", () => {
  assert.equal(
    isMemberEligibleForPickEdits({
      memberData: { joinedWeek: 3 },
      currentWeek: 2,
      league: weeklyPickLeague,
    }),
    false
  );
});

test("backend-style validation rejects early submission", () => {
  const result = validatePickSubmission({
    league: weeklyPickLeague,
    memberData: { joinedWeek: 8 },
    currentWeek: 7,
    mode: "live",
    rosterPickOverride: "unlocked",
    changingConferencePicks: true,
  });

  assert.match(
    result.message,
    /first eligible week is Week 8/i
  );
});

test("UI eligibility waiting message is shown before joinedWeek", () => {
  const message =
    getWaitingForEligibilityMessage({
      memberData: { joinedWeek: 6 },
      currentWeek: 5,
      league: weeklyPickLeague,
    });

  assert.match(
    message,
    /first eligible week is Week 6/i
  );
});

test("season-long leagues bypass eligibility blocking", () => {
  const result = validatePickSubmission({
    league: seasonLongLeague,
    memberData: { joinedWeek: 8 },
    currentWeek: 2,
    mode: "live",
    rosterPickOverride: "unlocked",
  });

  assert.equal(result.allowed, true);
});

test("launch lock message appears for week 1 after kickoff", () => {
  const kickoff = getSeasonKickoffDate();
  const message = getWeeklyPickLockMessage({
    mode: "live",
    currentWeek: 1,
    now: kickoff,
    isLocked: true,
  });

  assert.match(message, /Week 1 Picks Locked/i);
  assert.match(message, /2026 season has officially begun/i);
});

test("normal lock message appears for week 2", () => {
  const wednesdayWeek2 = new Date(
    "2026-09-09T20:00:00.000Z"
  );
  const message = getWeeklyPickLockMessage({
    mode: "live",
    currentWeek: 2,
    now: wednesdayWeek2,
    isLocked: true,
  });

  assert.match(
    message,
    /locked outside the weekly window/i
  );
  assert.doesNotMatch(
    message,
    /2026 season has officially begun/i
  );
});
