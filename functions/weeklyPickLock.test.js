const test = require("node:test");
const assert = require("node:assert/strict");

const {
  WEEKLY_PICK_LOCK_CONFIG,
  getSeasonKickoffDate,
  getWeeklyPickLockStatus,
  isRosterWindowOpen,
  isLaunchRuleCurrentlyActive,
} = require("../shared/weeklyPickLock.cjs");

const kickoff = getSeasonKickoffDate();

test("launch config applies only to 2026 live week 1", () => {
  assert.equal(
    WEEKLY_PICK_LOCK_CONFIG.useSeasonLaunchRule,
    true
  );
  assert.equal(
    WEEKLY_PICK_LOCK_CONFIG.seasonYear,
    2026
  );
});

test("before season kickoff week 1 picks are editable", () => {
  const beforeKickoff = new Date(
    kickoff.getTime() - 60_000
  );

  assert.equal(
    isRosterWindowOpen(beforeKickoff, {
      mode: "live",
      currentWeek: 1,
    }),
    true
  );

  const status = getWeeklyPickLockStatus({
    mode: "live",
    currentWeek: 1,
    now: beforeKickoff,
  });

  assert.equal(status.isLocked, false);
  assert.equal(status.launchRuleActive, true);
});

test("exactly at kickoff week 1 picks lock", () => {
  const status = getWeeklyPickLockStatus({
    mode: "live",
    currentWeek: 1,
    now: kickoff,
  });

  assert.equal(status.isLocked, true);
  assert.equal(
    isLaunchRuleCurrentlyActive(
      "live",
      1,
      kickoff
    ),
    false
  );
});

test("one minute after kickoff week 1 picks stay locked", () => {
  const afterKickoff = new Date(
    kickoff.getTime() + 60_000
  );

  assert.equal(
    isRosterWindowOpen(afterKickoff, {
      mode: "live",
      currentWeek: 1,
    }),
    false
  );
});

test("week 2 uses the normal weekly schedule", () => {
  const wednesdayWeek2 = new Date(
    "2026-09-09T20:00:00.000Z"
  );

  const status = getWeeklyPickLockStatus({
    mode: "live",
    currentWeek: 2,
    now: wednesdayWeek2,
  });

  assert.equal(status.launchRuleActive, false);
  assert.equal(status.lockSource, "standard_window");
});

test("week 5 uses the normal weekly schedule", () => {
  const mondayWeek5 = new Date(
    "2026-10-05T14:00:00.000Z"
  );

  const status = getWeeklyPickLockStatus({
    mode: "live",
    currentWeek: 5,
    now: mondayWeek5,
  });

  assert.equal(status.launchRuleActive, false);
  assert.equal(status.lockSource, "standard_window");
});

test("beta mode ignores the launch rule", () => {
  const beforeKickoff = new Date(
    kickoff.getTime() - 60_000
  );

  assert.equal(
    isLaunchRuleCurrentlyActive(
      "beta",
      1,
      beforeKickoff
    ),
    false
  );
});
