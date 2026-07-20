import {
  doc,
  getDoc,
} from "firebase/firestore";

import { db } from "../firebase";
import { hasCompleteTeamPicks } from "./leagueTypes";
import {
  getFlagshipOnboardingStatus,
} from "./flagshipLeague";
import {
  isArmyNavyPicksLocked,
} from "./pickLocks";
import {
  loadPendingChampionshipSubmission,
} from "./championshipPrizesPending";

export async function resolvePendingChampionshipSubmission(
  user,
  mode = "live"
) {
  const cached =
    loadPendingChampionshipSubmission();

  if (cached?.leagueId) {
    return cached;
  }

  if (!user?.uid) {
    return null;
  }

  const status =
    await getFlagshipOnboardingStatus(
      user
    );

  if (
    !status.leagueId ||
    status.picksConfirmed
  ) {
    return null;
  }

  const memberDoc =
    await getDoc(
      doc(
        db,
        "leagues",
        status.leagueId,
        "members",
        user.uid
      )
    );

  if (!memberDoc.exists()) {
    return null;
  }

  const memberData =
    memberDoc.data();

  if (
    !hasCompleteTeamPicks(
      memberData
    )
  ) {
    return null;
  }

  const tiebreakerLocked =
    isArmyNavyPicksLocked(
      memberData,
      {
        mode,
        isFlagship: true,
      }
    );

  return {
    leagueId: status.leagueId,
    picks: {
      secTeam:
        memberData.secTeam || "",
      bigTenTeam:
        memberData.bigTenTeam ||
        "",
      accTeam:
        memberData.accTeam || "",
      big12Team:
        memberData.big12Team ||
        "",
      g5Team:
        memberData.g5Team || "",
      armyScore:
        memberData.armyScore != null
          ? String(
              memberData.armyScore
            )
          : "",
      navyScore:
        memberData.navyScore != null
          ? String(
              memberData.navyScore
            )
          : "",
    },
    tiebreakerLocked,
  };
}
