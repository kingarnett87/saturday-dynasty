import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "../firebase";

export function sumWeeklyScorePoints(
  scoreDocs
) {
  return scoreDocs.reduce(
    (sum, score) =>
      sum +
      Number(score.points || 0),
    0
  );
}

export async function fetchWeeklyScoresForLeague(
  leagueId
) {
  const snapshot = await getDocs(
    query(
      collection(
        db,
        "weeklyScores"
      ),
      where(
        "leagueId",
        "==",
        leagueId
      )
    )
  );

  return snapshot.docs.map(
    (scoreDoc) => ({
      id: scoreDoc.id,
      ...scoreDoc.data(),
    })
  );
}

export async function fetchWeeklyScoresForUser(
  userId,
  leagueId = null
) {
  const snapshot = await getDocs(
    query(
      collection(
        db,
        "weeklyScores"
      ),
      where("userId", "==", userId)
    )
  );

  let scores = snapshot.docs.map(
    (scoreDoc) => ({
      id: scoreDoc.id,
      ...scoreDoc.data(),
    })
  );

  if (leagueId) {
    scores = scores.filter(
      (score) =>
        score.leagueId === leagueId
    );
  }

  return scores;
}

import {
  getMemberJoinedWeek,
  isWeekEligibleForMember,
} from "./memberJoinScoring";

export function buildWeeklyScoreTotalsMap(
  scoreDocs,
  membersById = null
) {
  const totals = new Map();

  for (const score of scoreDocs) {
    const userId = score.userId;

    if (!userId) {
      continue;
    }

    if (membersById) {
      const memberData =
        membersById.get(userId);

      if (
        memberData &&
        !isWeekEligibleForMember(
          score.week,
          memberData
        )
      ) {
        continue;
      }
    }

    totals.set(
      userId,
      (totals.get(userId) || 0) +
        Number(score.points || 0)
    );
  }

  return totals;
}

export async function getWeeklyScoreTotalsForLeague(
  leagueId,
  membersById = null
) {
  try {
    const scores =
      await fetchWeeklyScoresForLeague(
        leagueId
      );

    return buildWeeklyScoreTotalsMap(
      scores,
      membersById
    );
  } catch (error) {
    console.warn(
      "[weeklyScoreTotals] league query failed",
      {
        leagueId,
        code: error?.code,
        message: error?.message,
      }
    );

    return new Map();
  }
}

export async function getWeeklyScoreTotalForUser(
  userId,
  leagueId = null
) {
  const scores =
    await fetchWeeklyScoresForUser(
      userId,
      leagueId
    );

  return sumWeeklyScorePoints(
    scores
  );
}

export function resolveMemberTotalPoints(
  memberData,
  weeklyScoreTotal
) {
  const storedTotal = Number(
    memberData?.totalPoints || 0
  );
  const summedTotal = Number(
    weeklyScoreTotal || 0
  );

  if (summedTotal > 0) {
    return summedTotal;
  }

  return storedTotal;
}
