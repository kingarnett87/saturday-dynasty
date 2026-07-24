import { clampSeasonWeek } from "./seasonConfig";
import { getWeeklyPickLockStatus } from "./weeklyPickLock";

export function getMemberJoinedWeek(
  memberData
) {
  const stored = Number(
    memberData?.joinedWeek
  );

  if (
    Number.isFinite(stored) &&
    stored >= 1
  ) {
    return stored;
  }

  return 1;
}

export function isWeeklyPickLeague(
  league
) {
  return (
    league?.leagueType !==
    "season-long"
  );
}

export function isWeekEligibleForMember(
  scoreWeek,
  memberData
) {
  const week = Number(scoreWeek);

  if (!Number.isFinite(week)) {
    return false;
  }

  return (
    week >=
    getMemberJoinedWeek(memberData)
  );
}

export function filterEligibleScores(
  scores,
  memberData
) {
  const joinedWeek =
    getMemberJoinedWeek(memberData);

  return (scores || []).filter(
    (score) =>
      Number(score.week) >= joinedWeek
  );
}

export function sumEligibleScorePoints(
  scores,
  memberData
) {
  return filterEligibleScores(
    scores,
    memberData
  ).reduce(
    (sum, score) =>
      sum +
      Number(score.points || 0),
    0
  );
}

export function formatWeekScoreDisplay(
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

  if (
    !isWeekEligibleForMember(
      week,
      memberData
    )
  ) {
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

export function countScoredEligibleWeeks(
  scores,
  memberData,
  league = null
) {
  const eligibleScores =
    league && !isWeeklyPickLeague(league)
      ? scores || []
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

export function buildLateJoinMemberStatus({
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
  const lockStatus =
    getWeeklyPickLockStatus({
      mode,
      currentWeek,
      rosterPickOverride,
      now,
    });

  let currentStatus = "Active";

  if (waiting) {
    currentStatus =
      "Waiting For Eligibility";
  } else if (lockStatus.isLocked) {
    currentStatus =
      "Pick Window Closed";
  } else if (joinedWeek > 1) {
    currentStatus =
      "Late Join — Active";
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

export function resolveJoinedWeek({
  currentWeek,
  mode = "live",
  firstEligibleWeek = null,
}) {
  if (
    firstEligibleWeek != null &&
    Number.isFinite(
      Number(firstEligibleWeek)
    )
  ) {
    return Math.max(
      1,
      Number(firstEligibleWeek)
    );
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

export function resolveJoinedWeekForMidseasonAdd({
  currentWeek,
  mode = "live",
}) {
  const rawWeek = Number(currentWeek);

  if (!Number.isFinite(rawWeek) || rawWeek <= 0) {
    return 1;
  }

  return clampSeasonWeek(
    rawWeek,
    mode
  );
}

export function buildMemberJoinFields({
  currentWeek,
  mode = "live",
  firstEligibleWeek = null,
  useMidseasonAddRule = false,
}) {
  const joinedWeek = useMidseasonAddRule
    ? resolveJoinedWeekForMidseasonAdd(
        {
          currentWeek,
          mode,
        }
      )
    : resolveJoinedWeek({
        currentWeek,
        mode,
        firstEligibleWeek,
      });

  return {
    joinedWeek,
  };
}
