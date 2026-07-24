const {
  getMemberJoinedWeek,
  isWeeklyPickLeague,
} = require("./memberJoinScoring.cjs");

const {
  getWeeklyPickLockStatus,
  getWeeklyPickLockMessage,
} = require("./weeklyPickLock.cjs");

function isMemberWaitingForEligibility({
  memberData,
  currentWeek,
  league,
}) {
  if (!isWeeklyPickLeague(league)) {
    return false;
  }

  const week = Number(currentWeek);
  const joinedWeek =
    getMemberJoinedWeek(memberData);

  return (
    Number.isFinite(week) &&
    week < joinedWeek
  );
}

function isMemberEligibleForPickEdits({
  memberData,
  currentWeek,
  league,
}) {
  if (!isWeeklyPickLeague(league)) {
    return true;
  }

  return !isMemberWaitingForEligibility({
    memberData,
    currentWeek,
    league,
  });
}

function getWaitingForEligibilityMessage({
  memberData,
  currentWeek,
  league,
}) {
  if (
    !isMemberWaitingForEligibility({
      memberData,
      currentWeek,
      league,
    })
  ) {
    return null;
  }

  const joinedWeek =
    getMemberJoinedWeek(memberData);

  return `You joined this league after picks closed for this week. Your first eligible week is Week ${joinedWeek}. Good luck!`;
}

function getJoinedAfterWeekMessage({
  memberData,
  currentWeek,
  league,
}) {
  if (!isWeeklyPickLeague(league)) {
    return null;
  }

  const joinedWeek =
    getMemberJoinedWeek(memberData);
  const week = Number(currentWeek);

  if (
    !Number.isFinite(week) ||
    week >= joinedWeek
  ) {
    return null;
  }

  return `You joined after picks closed for Week ${week}. Your first eligible week is Week ${joinedWeek}.`;
}

function validatePickSubmission({
  league = null,
  memberData = null,
  currentWeek = 1,
  mode = "live",
  rosterPickOverride = "auto",
  now = new Date(),
  isAdmin = false,
  conferenceLocked = false,
  armyNavyLocked = false,
  changingConferencePicks = true,
  changingArmyNavy = false,
}) {
  if (isAdmin) {
    return { allowed: true };
  }

  if (!league?.id) {
    return {
      allowed: false,
      errorCode: "league_not_found",
      message: "League not found.",
    };
  }

  if (!memberData) {
    return {
      allowed: false,
      errorCode: "member_not_found",
      message: "Member profile not found.",
    };
  }

  if (
    !isMemberEligibleForPickEdits({
      memberData,
      currentWeek,
      league,
    })
  ) {
    return {
      allowed: false,
      errorCode: "not_eligible_yet",
      message:
        getJoinedAfterWeekMessage({
          memberData,
          currentWeek,
          league,
        }) ||
        "You are not eligible to submit picks for this week yet.",
    };
  }

  if (
    isWeeklyPickLeague(league) &&
    (changingConferencePicks ||
      changingArmyNavy)
  ) {
    if (rosterPickOverride === "locked") {
      return {
        allowed: false,
        errorCode: "admin_locked",
        message:
          "Picks are locked by administrator.",
      };
    }

    const lockStatus =
      getWeeklyPickLockStatus({
        mode,
        currentWeek,
        now,
        rosterPickOverride,
      });

    if (lockStatus.isLocked) {
      return {
        allowed: false,
        errorCode: "pick_window_closed",
        message: getWeeklyPickLockMessage({
          mode,
          currentWeek,
          rosterPickOverride,
          now,
          isLocked: true,
        }),
      };
    }
  }

  if (
    conferenceLocked &&
    changingConferencePicks
  ) {
    return {
      allowed: false,
      errorCode: "conference_locked",
      message:
        "Conference picks are locked.",
    };
  }

  if (
    armyNavyLocked &&
    changingArmyNavy
  ) {
    return {
      allowed: false,
      errorCode: "army_navy_locked",
      message:
        "Army–Navy tiebreaker picks are locked.",
    };
  }

  return { allowed: true };
}

module.exports = {
  isMemberWaitingForEligibility,
  isMemberEligibleForPickEdits,
  getWaitingForEligibilityMessage,
  getJoinedAfterWeekMessage,
  validatePickSubmission,
};
