const LIVE_MIN_WEEK = 0;
const LIVE_MAX_WEEK = 13;

function clampSeasonWeek(week, mode = "live") {
  const numericWeek = Number(week);

  if (!Number.isFinite(numericWeek)) {
    return mode === "beta" ? 0 : 1;
  }

  const minWeek = mode === "beta" ? 0 : 1;
  const maxWeek = mode === "beta" ? 14 : LIVE_MAX_WEEK;

  return Math.min(
    maxWeek,
    Math.max(minWeek, Math.trunc(numericWeek))
  );
}

function getMemberJoinedWeek(memberData) {
  const stored = Number(memberData?.joinedWeek);

  if (Number.isFinite(stored) && stored >= 1) {
    return stored;
  }

  return 1;
}

function isWeeklyPickLeague(league) {
  return league?.leagueType !== "season-long";
}

function isWeekEligibleForMember(scoreWeek, memberData) {
  const week = Number(scoreWeek);

  if (!Number.isFinite(week)) {
    return false;
  }

  return week >= getMemberJoinedWeek(memberData);
}

function filterEligibleScores(scores, memberData) {
  const joinedWeek = getMemberJoinedWeek(memberData);

  return (scores || []).filter(
    (score) => Number(score.week) >= joinedWeek
  );
}

function sumEligibleScorePoints(scores, memberData) {
  return filterEligibleScores(scores, memberData).reduce(
    (sum, score) => sum + Number(score.points || 0),
    0
  );
}

function formatWeekScoreDisplay(
  points,
  week,
  memberData,
  league = null,
  displayStyle = "dash"
) {
  if (
    league &&
    !isWeeklyPickLeague(league)
  ) {
    return points;
  }

  if (!isWeekEligibleForMember(week, memberData)) {
    if (displayStyle === "not-eligible") {
      return "Not Eligible";
    }

    if (displayStyle === "joined-week") {
      return `Joined Week ${getMemberJoinedWeek(memberData)}`;
    }

    return "—";
  }

  return points;
}

function countScoredEligibleWeeks(
  scores,
  memberData,
  league = null
) {
  const eligibleScores = league
    ? isWeeklyPickLeague(league)
      ? filterEligibleScores(
          scores,
          memberData
        )
      : scores || []
    : filterEligibleScores(
        scores,
        memberData
      );

  const weeks = new Set(
    eligibleScores.map((score) =>
      Number(score.week)
    )
  );

  return weeks.size;
}

function buildLateJoinMemberStatus({
  memberData,
  memberId,
  memberName,
  league,
  currentWeek,
  mode = "live",
  rosterPickOverride = "auto",
  now = new Date(),
}) {
  const joinedWeek =
    getMemberJoinedWeek(memberData);
  const waiting =
    isWeeklyPickLeague(league) &&
    Number(currentWeek) < joinedWeek;
  const eligible =
    !waiting ||
    !isWeeklyPickLeague(league);
  const lockStatus = getWeeklyPickLockStatusSafe({
    mode,
    currentWeek,
    rosterPickOverride,
    now,
  });

  let currentStatus = "Active";

  if (waiting) {
    currentStatus = "Waiting For Eligibility";
  } else if (lockStatus?.isLocked) {
    currentStatus = "Pick Window Closed";
  } else if (joinedWeek > 1) {
    currentStatus = "Late Join — Active";
  }

  return {
    memberId,
    memberName:
      memberName ||
      memberData?.username ||
      memberData?.email ||
      memberId,
    leagueId: league?.id || null,
    leagueName:
      league?.leagueName || null,
    joinedWeek,
    eligible,
    waiting,
    currentStatus,
    isLateJoin: joinedWeek > 1,
  };
}

function getWeeklyPickLockStatusSafe(options) {
  try {
    const {
      getWeeklyPickLockStatus,
    } = require("./weeklyPickLock.cjs");

    return getWeeklyPickLockStatus(
      options
    );
  } catch {
    return null;
  }
}

function resolveJoinedWeek({
  currentWeek,
  mode = "live",
  firstEligibleWeek = null,
}) {
  if (
    firstEligibleWeek != null &&
    Number.isFinite(Number(firstEligibleWeek))
  ) {
    return Math.max(1, Number(firstEligibleWeek));
  }

  const rawWeek = Number(currentWeek);

  if (!Number.isFinite(rawWeek) || rawWeek <= 0) {
    return 1;
  }

  const week = clampSeasonWeek(
    rawWeek,
    mode
  );

  return week + 1;
}

function resolveJoinedWeekForMidseasonAdd({
  currentWeek,
  mode = "live",
}) {
  const rawWeek = Number(currentWeek);

  if (!Number.isFinite(rawWeek) || rawWeek <= 0) {
    return 1;
  }

  return clampSeasonWeek(rawWeek, mode);
}

function buildMemberJoinFields({
  currentWeek,
  mode = "live",
  firstEligibleWeek = null,
  useMidseasonAddRule = false,
}) {
  const joinedWeek = useMidseasonAddRule
    ? resolveJoinedWeekForMidseasonAdd({
        currentWeek,
        mode,
      })
    : resolveJoinedWeek({
        currentWeek,
        mode,
        firstEligibleWeek,
      });

  return {
    joinedWeek,
  };
}

module.exports = {
  clampSeasonWeek,
  getMemberJoinedWeek,
  isWeeklyPickLeague,
  isWeekEligibleForMember,
  filterEligibleScores,
  sumEligibleScorePoints,
  formatWeekScoreDisplay,
  countScoredEligibleWeeks,
  buildLateJoinMemberStatus,
  resolveJoinedWeek,
  resolveJoinedWeekForMidseasonAdd,
  buildMemberJoinFields,
};
