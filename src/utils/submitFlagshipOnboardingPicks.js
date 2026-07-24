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
import { logOnboardingFirestoreOperation } from "./onboardingFirestoreLog";

function logFirestoreOperation(
  step,
  details
) {
  logOnboardingFirestoreOperation(
    step,
    details
  );
}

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

  logFirestoreOperation(
    "STEP 1 ensureOfficialLeagueMembership (delegated)",
    {
      operation: "ensureOfficialLeagueMembership",
      collectionPath: "leagues",
      documentPath: `leagues/${leagueId}/members/${uid}`,
      uid,
      payload: { leagueId, email },
    }
  );

  await ensureOfficialLeagueMembership(
    {
      uid,
      email,
    },
    { leagueId }
  );

  const memberRef = doc(
    db,
    "leagues",
    leagueId,
    "members",
    uid
  );

  const memberCollectionPath = `leagues/${leagueId}/members`;
  const memberDocumentPath = `${memberCollectionPath}/${uid}`;

  logFirestoreOperation(
    "STEP 2 getDoc existing member before pick write",
    {
      operation: "getDoc",
      collectionPath: memberCollectionPath,
      documentPath: memberDocumentPath,
      uid,
      payload: null,
    }
  );

  let existingMember;
  let existingData = {};

  try {
    existingMember = await getDoc(memberRef);
    existingData = existingMember.exists()
      ? existingMember.data()
      : {};
  } catch (error) {
    console.error(
      "[ONBOARDING] STEP 2 getDoc existing member failed",
      {
        code: error?.code,
        message: error?.message,
        collectionPath: memberCollectionPath,
        documentPath: memberDocumentPath,
        uid,
      }
    );
    throw new Error(
      error?.message ||
        "Unable to read your league membership."
    );
  }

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

  logFirestoreOperation(
    "STEP 3 setDoc member picks",
    {
      operation: "setDoc",
      collectionPath: memberCollectionPath,
      documentPath: memberDocumentPath,
      uid,
      payload,
    }
  );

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
      "[ONBOARDING] STEP 3 setDoc member picks failed",
      {
        code: error?.code,
        message: error?.message,
        collectionPath: memberCollectionPath,
        documentPath: memberDocumentPath,
        uid,
        payload,
      }
    );
    throw new Error(
      error?.message ||
        "Unable to save your picks."
    );
  }

  logFirestoreOperation(
    "STEP 4 getUsernameForUser (getDoc users/{uid})",
    {
      operation: "getDoc",
      collectionPath: "users",
      documentPath: `users/${uid}`,
      uid,
      payload: null,
    }
  );

  const username =
    await getUsernameForUser(
      uid,
      email
    );

  logFirestoreOperation(
    "STEP 5 addLeagueActivity pick_update (addDoc, non-fatal)",
    {
      operation: "addDoc",
      collectionPath: `leagues/${leagueId}/activity`,
      documentPath: `leagues/${leagueId}/activity/{autoId}`,
      uid,
      payload: {
        type: "pick_update",
        username,
      },
    }
  );

  await addLeagueActivity(
    username,
    isBetaMode(mode)
      ? "Saved full season team selections"
      : "Locked full season team selections"
  );

  if (!armyNavyLocked) {
    logFirestoreOperation(
      "STEP 6 addLeagueActivity army_navy_updated (addDoc, non-fatal)",
      {
        operation: "addDoc",
        collectionPath: `leagues/${leagueId}/activity`,
        documentPath: `leagues/${leagueId}/activity/{autoId}`,
        uid,
        payload: {
          type: "army_navy_updated",
          username,
        },
      }
    );

    await addLeagueActivity(
      leagueId,
      "army_navy_updated",
      username,
      "Updated Army/Navy prediction"
    );
  }

  logFirestoreOperation(
    "STEP 7 confirmOfficialLeaguePicks (delegated)",
    {
      operation: "confirmOfficialLeaguePicks",
      collectionPath: "users",
      documentPath: `users/${uid}`,
      uid,
      payload: { leagueId, mode },
    }
  );

  await confirmOfficialLeaguePicks(
    uid,
    leagueId,
    { mode }
  );

  return true;
}
