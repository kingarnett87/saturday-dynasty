import {
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";
import { hasCompleteTeamPicks } from "./leagueTypes";
import { isBetaMode } from "./systemMode";
import {
  isArmyNavyLockedByKickoff,
  shouldApplyPerUserPickLocks,
} from "./rosterWindows";

export const CONFERENCE_PICK_FIELDS = [
  "secTeam",
  "bigTenTeam",
  "accTeam",
  "big12Team",
  "g5Team",
];

export const ARMY_NAVY_PICK_FIELDS = [
  "armyScore",
  "navyScore",
];

export const ARMY_NAVY_DEADLINE_LABEL =
  "August 29 at 12:00 PM ET";

export function buildConferenceLockFields() {
  return {
    picksLocked: true,
    picksLockedAt: serverTimestamp(),
    teamsLocked: true,
    canEditTeams: false,
    fullSeasonAcknowledged: true,
  };
}

export function buildArmyNavyLockFields() {
  return {
    armyNavyLocked: true,
    armyNavyLockedAt: serverTimestamp(),
  };
}

export function isConferencePicksLocked(
  memberData = {},
  {
    mode = "live",
    rosterPickOverride = "auto",
    now = new Date(),
    currentWeek = null,
    isFlagship = false,
    isAdmin = false,
  } = {}
) {
  if (
    !isFlagship ||
    isAdmin ||
    isBetaMode(mode)
  ) {
    return false;
  }

  if (memberData?.picksLocked === true) {
    return true;
  }

  if (memberData?.teamsLocked === true) {
    return true;
  }

  if (memberData?.canEditTeams === false) {
    return true;
  }

  if (rosterPickOverride === "locked") {
    return true;
  }

  if (
    shouldApplyPerUserPickLocks(
      mode,
      rosterPickOverride,
      now,
      currentWeek
    ) &&
    hasCompleteTeamPicks(memberData)
  ) {
    return true;
  }

  return false;
}

export function isArmyNavyPicksLocked(
  memberData = {},
  {
    mode = "live",
    now = new Date(),
    systemArmyNavyLocked = false,
  } = {}
) {
  if (isBetaMode(mode)) {
    return false;
  }

  if (memberData?.armyNavyLocked === true) {
    return true;
  }

  if (systemArmyNavyLocked === true) {
    return true;
  }

  return isArmyNavyLockedByKickoff(
    now,
    mode
  );
}

export function shouldStampConferenceLock(
  memberData = {},
  options = {}
) {
  return (
    isConferencePicksLocked(
      memberData,
      options
    ) &&
    memberData?.picksLocked !== true
  );
}

export function shouldStampArmyNavyLock(
  memberData = {},
  options = {}
) {
  return (
    isArmyNavyPicksLocked(
      memberData,
      options
    ) &&
    memberData?.armyNavyLocked !== true
  );
}

export function getConferencePicksLockMessage(
  memberData = {},
  options = {}
) {
  if (
    !isConferencePicksLocked(
      memberData,
      options
    )
  ) {
    return null;
  }

  return "🔒 Full Season conference selections are locked for the season.";
}

export function getArmyNavyEditableMessage(
  memberData = {},
  options = {}
) {
  if (
    isArmyNavyPicksLocked(
      memberData,
      options
    )
  ) {
    return null;
  }

  if (
    !isConferencePicksLocked(
      memberData,
      options
    )
  ) {
    return null;
  }

  return `You may update your Army–Navy tiebreaker prediction until ${ARMY_NAVY_DEADLINE_LABEL}.`;
}

export function getAllSelectionsFinalMessage(
  memberData = {},
  options = {}
) {
  if (
    isConferencePicksLocked(
      memberData,
      options
    ) &&
    isArmyNavyPicksLocked(
      memberData,
      options
    )
  ) {
    return "🔒 All Full Season selections are final.";
  }

  return null;
}

export async function ensurePickLocksOnMember({
  leagueId,
  uid,
  memberData = {},
  mode = "live",
  rosterPickOverride = "auto",
  currentWeek = null,
  systemArmyNavyLocked = false,
  now = new Date(),
  isFlagship = true,
}) {
  if (!leagueId || !uid) {
    return memberData;
  }

  const lockOptions = {
    mode,
    rosterPickOverride,
    now,
    currentWeek,
    isFlagship,
    systemArmyNavyLocked,
  };

  const patch = {};

  if (
    shouldStampConferenceLock(
      memberData,
      lockOptions
    )
  ) {
    Object.assign(
      patch,
      buildConferenceLockFields()
    );
  }

  if (
    shouldStampArmyNavyLock(
      memberData,
      lockOptions
    )
  ) {
    Object.assign(
      patch,
      buildArmyNavyLockFields()
    );
  }

  if (
    Object.keys(patch).length === 0
  ) {
    return memberData;
  }

  await setDoc(
    doc(
      db,
      "leagues",
      leagueId,
      "members",
      uid
    ),
    patch,
    { merge: true }
  );

  return {
    ...memberData,
    ...patch,
    picksLockedAt:
      patch.picksLockedAt ??
      memberData.picksLockedAt,
    armyNavyLockedAt:
      patch.armyNavyLockedAt ??
      memberData.armyNavyLockedAt,
  };
}

export async function lockMemberConferencePicks({
  leagueId,
  uid,
}) {
  if (!leagueId || !uid) {
    return false;
  }

  await setDoc(
    doc(
      db,
      "leagues",
      leagueId,
      "members",
      uid
    ),
    buildConferenceLockFields(),
    { merge: true }
  );

  return true;
}
