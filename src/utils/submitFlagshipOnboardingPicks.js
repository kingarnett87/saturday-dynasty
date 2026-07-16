import {
  doc,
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
  confirmOfficialLeaguePicks,
  ensureOfficialLeagueMembership,
} from "./flagshipLeague";
import { isBetaMode } from "./systemMode";

export async function submitFlagshipOnboardingPicks({
  leagueId,
  uid,
  email,
  picks,
  tiebreakerLocked = false,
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

  const payload = {
    email,
    secTeam: picks.secTeam,
    bigTenTeam: picks.bigTenTeam,
    accTeam: picks.accTeam,
    big12Team: picks.big12Team,
    g5Team: picks.g5Team,
    teamsLocked: false,
    canEditTeams: true,
  };

  if (!isBetaMode(mode)) {
    payload.teamsLocked = true;
    payload.canEditTeams = false;
    payload.fullSeasonAcknowledged = true;
  }

  if (!tiebreakerLocked) {
    payload.armyScore = Number(
      picks.armyScore
    );
    payload.navyScore = Number(
      picks.navyScore
    );
    payload.predictionTimestamp =
      serverTimestamp();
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

  if (!tiebreakerLocked) {
    await addLeagueActivity(
      leagueId,
      "army_navy_updated",
      username,
      "Updated Army/Navy prediction"
    );
  }

  await confirmOfficialLeaguePicks(
    uid,
    leagueId
  );

  return true;
}
