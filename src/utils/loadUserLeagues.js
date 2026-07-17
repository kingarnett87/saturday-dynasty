import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "../firebase";
import { isAdminUser } from "./admin";
import {
  ensureOfficialLeagueMembership,
} from "./flagshipLeague";
import {
  isLeagueActive,
} from "./leagueNameUniqueness";
import {
  isUserLeagueMember,
} from "./leagueMembership";
import {
  getWeeklyScoreTotalsForLeague,
  resolveMemberTotalPoints,
} from "./weeklyScoreTotals";

export async function buildLeagueSummary(
  league,
  currentUser
) {
  let membersSnapshot = {
    docs: [],
  };
  let memberData = {};

  try {
    membersSnapshot =
      await getDocs(
        collection(
          db,
          "leagues",
          league.id,
          "members"
        )
      );
  } catch (error) {
    console.warn(
      "[Leagues] members collection read failed",
      {
        leagueId: league.id,
        code: error?.code,
        message: error?.message,
      }
    );
  }

  try {
    const memberDoc =
      await getDoc(
        doc(
          db,
          "leagues",
          league.id,
          "members",
          currentUser.uid
        )
      );

    memberData = memberDoc.exists()
      ? memberDoc.data()
      : {};
  } catch (error) {
    console.warn(
      "[Leagues] member doc read failed",
      {
        leagueId: league.id,
        code: error?.code,
        message: error?.message,
      }
    );
  }

  let weeklyScoreTotals =
    new Map();

  try {
    weeklyScoreTotals =
      await getWeeklyScoreTotalsForLeague(
        league.id
      );
  } catch (error) {
    console.warn(
      "[Leagues] weeklyScores read failed",
      {
        leagueId: league.id,
        code: error?.code,
        message: error?.message,
      }
    );
  }

  const members =
    membersSnapshot.docs.map(
      (memberDoc) => ({
        id: memberDoc.id,
        totalPoints:
          resolveMemberTotalPoints(
            memberDoc.data(),
            weeklyScoreTotals.get(
              memberDoc.id
            ) || 0
          ),
      })
    );

  members.sort(
    (a, b) =>
      b.totalPoints -
      a.totalPoints
  );

  const rankIndex =
    members.findIndex(
      (member) =>
        member.id ===
        currentUser.uid
    );

  const placement =
    rankIndex >= 0
      ? rankIndex + 1
      : 999;

  return {
    id: league.id,
    leagueName:
      league.leagueName,
    leagueType:
      league.leagueType ||
      "standard",
    officialLeague:
      league.officialLeague ===
      true,
    placement,
    memberCount:
      membersSnapshot.docs.length,
    totalPoints:
      resolveMemberTotalPoints(
        memberData,
        weeklyScoreTotals.get(
          currentUser.uid
        ) || 0
      ),
    weeklyMvpCount:
      memberData.weeklyMvpCount || 0,
    secTeam:
      memberData.secTeam || null,
    bigTenTeam:
      memberData.bigTenTeam ||
      null,
    accTeam:
      memberData.accTeam || null,
    big12Team:
      memberData.big12Team ||
      null,
    g5Team:
      memberData.g5Team || null,
    armyScore:
      memberData.armyScore ?? null,
    navyScore:
      memberData.navyScore ?? null,
  };
}

export async function loadUserLeagueSummaries(
  currentUser
) {
  if (!currentUser) {
    return [];
  }

  if (!isAdminUser(currentUser)) {
    await ensureOfficialLeagueMembership(
      {
        uid: currentUser.uid,
        email: currentUser.email,
      }
    );
  }

  const [
    allLeaguesSnapshot,
    ownedLeaguesSnapshot,
  ] = await Promise.all([
    getDocs(
      collection(db, "leagues")
    ),
    getDocs(
      query(
        collection(
          db,
          "leagues"
        ),
        where(
          "ownerId",
          "==",
          currentUser.uid
        )
      )
    ),
  ]);

  const leagueMap = new Map();

  for (const leagueDoc of allLeaguesSnapshot.docs) {
    leagueMap.set(
      leagueDoc.id,
      {
        id: leagueDoc.id,
        ...leagueDoc.data(),
      }
    );
  }

  for (const leagueDoc of ownedLeaguesSnapshot.docs) {
    leagueMap.set(
      leagueDoc.id,
      {
        id: leagueDoc.id,
        ...leagueDoc.data(),
      }
    );
  }

  const userLeagues = Array.from(
    leagueMap.values()
  ).filter(
    (league) =>
      isLeagueActive(league) &&
      isUserLeagueMember(league, {
        email: currentUser.email,
        uid: currentUser.uid,
      })
  );

  const summaries = [];

  for (const league of userLeagues) {
    try {
      summaries.push(
        await buildLeagueSummary(
          league,
          currentUser
        )
      );
    } catch (error) {
      console.error(
        "[Leagues] failed to load league summary",
        {
          leagueId: league.id,
          message: error?.message,
        }
      );

      summaries.push({
        id: league.id,
        leagueName:
          league.leagueName ||
          "Unknown League",
        leagueType:
          league.leagueType ||
          "standard",
        officialLeague:
          league.officialLeague ===
          true,
        placement: 999,
        memberCount:
          league.members?.length ||
          0,
        totalPoints: 0,
        weeklyMvpCount: 0,
        secTeam: null,
        bigTenTeam: null,
        accTeam: null,
        big12Team: null,
        g5Team: null,
        armyScore: null,
        navyScore: null,
      });
    }
  }

  summaries.sort((a, b) => {
    if (a.officialLeague && !b.officialLeague) {
      return -1;
    }

    if (!a.officialLeague && b.officialLeague) {
      return 1;
    }

    return a.placement - b.placement;
  });

  return summaries;
}
