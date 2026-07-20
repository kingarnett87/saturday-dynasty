import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  addLeagueActivity,
  getUsernameForUser,
} from "./leagueActivity";
import { hasCompleteTeamPicks } from "./leagueTypes";
import {
  buildConferenceLockFields,
  isArmyNavyPicksLocked,
  isConferencePicksLocked,
} from "./pickLocks";
import {
  confirmOfficialLeaguePicks,
  ensureOfficialLeagueMembership,
} from "./flagshipLeague";
import { isBetaMode } from "./systemMode";

export async function submitFlagshipOnboardingPicks({
  leagueId,
  uid,
  email,
  picks,
  tiebreakerLocked: tiebreakerLockedInput = false,
  mode = "beta",
}) {
  if (
    !leagueId ||
    !uid ||
    !email ||
    !picks
  ) {
    throw new Error(
      "Missing required pick submission data."
    );
  }

  const picksComplete =
    hasCompleteTeamPicks(picks);

  if (!picksComplete) {
    throw new Error(
      "Please select all 5 teams before continuing."
    );
  }

  await ensureOfficialLeagueMembership({
    uid,
    email,
  });

  const memberRef = doc(
    db,
    "leagues",
    leagueId,
    "members",
    uid
  );

  const existingMember =
    await getDoc(memberRef);
  const existingData =
    existingMember.exists()
      ? existingMember.data()
      : {};

  const pickLockOptions = {
    mode,
    isFlagship: true,
  };

  if (
    isConferencePicksLocked(
      existingData,
      pickLockOptions
    )
  ) {
    throw new Error(
      "Full Season conference selections are locked and cannot be changed."
    );
  }

  const armyNavyLocked =
    tiebreakerLockedInput === true ||
    isArmyNavyPicksLocked(
      existingData,
      pickLockOptions
    );

  const payload = {
    email,
    secTeam: picks.secTeam,
    bigTenTeam: picks.bigTenTeam,
    accTeam: picks.accTeam,
    big12Team: picks.big12Team,
    g5Team: picks.g5Team,
  };

  if (!isBetaMode(mode)) {
    Object.assign(
      payload,
      buildConferenceLockFields()
    );
  } else {
    payload.teamsLocked = false;
    payload.canEditTeams = true;
  }

  if (!armyNavyLocked) {
    payload.armyScore = Number(
      picks.armyScore
    );
    payload.navyScore = Number(
      picks.navyScore
    );
    payload.predictionTimestamp =
      serverTimestamp();
  } else if (
    tiebreakerLockedInput !== true &&
    isArmyNavyPicksLocked(
      existingData,
      pickLockOptions
    ) &&
    (
      Number(picks.armyScore) !==
        existingData.armyScore ||
      Number(picks.navyScore) !==
        existingData.navyScore
    )
  ) {
    throw new Error(
      "Army–Navy tiebreaker predictions are locked and cannot be changed."
    );
  }

  try {
    await setDoc(
      doc(
        db,
        "leagues",
        leagueId,
        "members",
        uid
      ),
      payload,
      { merge: true }
    );
  } catch (error) {
    console.error(
      "[ONBOARDING] member pick write failed",
      error
    );
    throw new Error(
      error?.message ||
        "Unable to save your picks."
    );
  }

  const username =
    await getUsernameForUser(
      uid,
      email
    );

  await addLeagueActivity(
    leagueId,
    "pick_update",
    username,
    isBetaMode(mode)
      ? "Saved full season team selections"
      : "Locked full season team selections"
  );

  if (!armyNavyLocked) {
    await addLeagueActivity(
      leagueId,
      "army_navy_updated",
      username,
      "Updated Army/Navy prediction"
    );
  }

  await confirmOfficialLeaguePicks(
    uid,
    leagueId,
    { mode }
  );

  return true;
}
