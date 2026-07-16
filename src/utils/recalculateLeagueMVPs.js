import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  setDoc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  selectWeeklyMVPs,
  normalizeWeeklyMvpRecord,
  isUserWeeklyMvpWinner,
} from "./weeklyMvp";
import {
  isLeagueActive,
} from "./leagueNameUniqueness";
import {
  resolveUsername,
} from "./usernameResolver";

function buildMvpPayload(
  mvpResult
) {
  const payload = {
    week: mvpResult.week,
    winners: mvpResult.winners.map(
      (winner) => ({
        uid: winner.memberId,
        memberId:
          winner.memberId,
        username:
          winner.username,
        points:
          winner.points,
      })
    ),
    points: mvpResult.points,
    createdAt:
      serverTimestamp(),
  };

  if (
    mvpResult.winners.length === 1
  ) {
    payload.memberId =
      mvpResult.winners[0].memberId;
    payload.uid =
      mvpResult.winners[0].memberId;
    payload.username =
      mvpResult.winners[0].username;
  }

  return payload;
}

async function loadMemberProfiles(
  leagueId
) {
  const membersPath = `leagues/${leagueId}/members`;

  const membersSnapshot =
    await getDocs(
      collection(
        db,
        "leagues",
        leagueId,
        "members"
      )
    );

  const profiles = new Map();

  for (const memberDoc of membersSnapshot.docs) {
    const data =
      memberDoc.data();

    profiles.set(
      memberDoc.id,
      {
        id: memberDoc.id,
        username:
          await resolveUsername(
            memberDoc.id,
            data.username
          ),
      }
    );
  }

  console.log(
    "[MVP RECALC] loaded members",
    {
      leagueId,
      path: membersPath,
      count: profiles.size,
    }
  );

  return profiles;
}

function groupWeeklyScoresByWeek(
  weeklyScoreDocs
) {
  const weekGroups = new Map();

  for (const scoreDoc of weeklyScoreDocs) {
    const data =
      scoreDoc.data();
    const week = Number(
      data.week
    );

    if (!week) {
      continue;
    }

    const userId =
      data.userId;

    if (!userId) {
      continue;
    }

    if (!weekGroups.has(week)) {
      weekGroups.set(week, new Map());
    }

    const memberTotals =
      weekGroups.get(week);

    memberTotals.set(
      userId,
      (memberTotals.get(
        userId
      ) || 0) +
        (Number(
          data.points
        ) || 0)
    );
  }

  return weekGroups;
}

async function countMemberMvpWinsFromDocs(
  leagueId,
  memberId
) {
  const mvpSnapshot =
    await getDocs(
      collection(
        db,
        "leagues",
        leagueId,
        "weeklyMVPs"
      )
    );

  let count = 0;

  for (const mvpDoc of mvpSnapshot.docs) {
    const record =
      normalizeWeeklyMvpRecord(
        mvpDoc.data()
      );

    if (
      isUserWeeklyMvpWinner(
        record,
        memberId
      )
    ) {
      count += 1;
    }
  }

  return count;
}

async function runRecalcWrite(
  path,
  operation
) {
  try {
    return await operation();
  } catch (error) {
    console.error(
      "[MVP RECALC ERROR]",
      {
        code: error?.code ?? null,
        message:
          error?.message ??
          String(error),
        path,
      }
    );
    throw error;
  }
}

export async function recalculateLeagueMVPs(
  targetLeagueId = null
) {
  console.log(
    "[MVP RECALC] starting"
  );

  let leagueIds = [];

  if (targetLeagueId) {
    leagueIds = [targetLeagueId];
  } else {
    const leaguesPath = "leagues";

    const leaguesSnapshot =
      await getDocs(
        collection(db, "leagues")
      );

    leagueIds =
      leaguesSnapshot.docs
        .filter((leagueDoc) =>
          isLeagueActive(
            leagueDoc.data()
          )
        )
        .map(
          (leagueDoc) =>
            leagueDoc.id
        );

    console.log(
      "[MVP RECALC] active leagues found",
      {
        path: leaguesPath,
        count: leagueIds.length,
      }
    );
  }

  const summary = {
    leaguesProcessed: 0,
    weeksRebuilt: 0,
    mvpDocumentsWritten: 0,
    membersUpdated: 0,
  };

  for (const currentLeagueId of leagueIds) {
    console.log(
      "[MVP RECALC] league",
      currentLeagueId
    );

    const weeklyScoresPath =
      "weeklyScores";

    const weeklyScoresQuery =
      targetLeagueId
        ? query(
            collection(
              db,
              "weeklyScores"
            ),
            where(
              "leagueId",
              "==",
              currentLeagueId
            )
          )
        : collection(
            db,
            "weeklyScores"
          );

    const weeklyScoresSnapshot =
      await getDocs(
        weeklyScoresQuery
      );

    const leagueWeeklyScores =
      weeklyScoresSnapshot.docs.filter(
        (scoreDoc) =>
          scoreDoc.data()
            .leagueId ===
          currentLeagueId
      );

    console.log(
      "[MVP RECALC] weeklyScores read",
      {
        path: weeklyScoresPath,
        leagueId: currentLeagueId,
        count:
          leagueWeeklyScores.length,
      }
    );

    const weekGroups =
      groupWeeklyScoresByWeek(
        leagueWeeklyScores
      );

    const memberProfiles =
      await loadMemberProfiles(
        currentLeagueId
      );

    for (const [
      week,
      memberTotals,
    ] of weekGroups.entries()) {
      console.log(
        "[MVP RECALC] week",
        week
      );

      const members =
        Array.from(
          memberTotals.entries()
        ).map(
          ([
            memberId,
            weekPoints,
          ]) => {
            const profile =
              memberProfiles.get(
                memberId
              );

            return {
              id: memberId,
              weekPoints,
              username:
                profile?.username ||
                memberId,
            };
          }
        );

      const mvpResult =
        selectWeeklyMVPs(
          members,
          week
        );

      if (!mvpResult) {
        console.log(
          "[MVP RECALC] no winner for week",
          week
        );
        continue;
      }

      for (const winner of mvpResult.winners) {
        console.log(
          "[MVP RECALC] winner",
          winner
        );
      }

      const mvpPayload =
        buildMvpPayload(
          mvpResult
        );

      const mvpDocPath = `leagues/${currentLeagueId}/weeklyMVPs/${week}`;

      await runRecalcWrite(
        mvpDocPath,
        () =>
          setDoc(
            doc(
              db,
              "leagues",
              currentLeagueId,
              "weeklyMVPs",
              String(week)
            ),
            mvpPayload
          )
      );

      summary.weeksRebuilt += 1;
      summary.mvpDocumentsWritten += 1;
    }

    for (const [
      memberId,
    ] of memberProfiles.entries()) {
      const memberDocPath = `leagues/${currentLeagueId}/members/${memberId}`;
      const nextCount =
        await countMemberMvpWinsFromDocs(
          currentLeagueId,
          memberId
        );

      await runRecalcWrite(
        memberDocPath,
        () =>
          updateDoc(
            doc(
              db,
              "leagues",
              currentLeagueId,
              "members",
              memberId
            ),
            {
              weeklyMvpCount:
                nextCount,
            }
          )
      );

      summary.membersUpdated += 1;

      console.log(
        "[MVP RECALC] member count synced",
        {
          path: memberDocPath,
          weeklyMvpCount:
            nextCount,
        }
      );
    }

    summary.leaguesProcessed += 1;
  }

  console.log(
    "[MVP RECALC] complete",
    summary
  );

  return summary;
}
