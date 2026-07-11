import {
  collection,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import {
  getFunctions,
  httpsCallable,
} from "firebase/functions";

import { auth, db, app } from "../firebase";
import {
  addLeagueActivity,
} from "./leagueActivity";
import { writeSystemSettings } from "./systemSettingsWrite";

export const CURRENT_SEASON = 2025;

async function updateSystemTracking(
  fields,
  context = "SYSTEM TRACKING"
) {
  await writeSystemSettings(
    fields,
    context
  );
}

function getMemberTeamPicks(
  memberData
) {
  return [
    memberData.secTeam,
    memberData.bigTenTeam,
    memberData.accTeam,
    memberData.big12Team,
    memberData.g5Team,
  ].filter(
    (team) =>
      Boolean(
        team &&
          String(team).trim()
      )
  );
}

function buildRankMap(members) {
  const sorted = [...members].sort(
    (a, b) =>
      (b.totalPoints || 0) -
      (a.totalPoints || 0)
  );

  const ranks = new Map();

  sorted.forEach((member, index) => {
    ranks.set(
      member.id,
      index + 1
    );
  });

  return ranks;
}

function formatRankPlace(rank) {
  if (!rank || rank < 1) {
    return `${rank}`;
  }

  const mod100 = rank % 100;
  const mod10 = rank % 10;

  let suffix = "th";

  if (mod100 < 11 || mod100 > 13) {
    if (mod10 === 1) {
      suffix = "st";
    } else if (mod10 === 2) {
      suffix = "nd";
    } else if (mod10 === 3) {
      suffix = "rd";
    }
  }

  return `${rank}${suffix} place`;
}

function buildRankTracking(
  memberData,
  memberId,
  newRanks
) {
  const currentRank =
    newRanks.get(memberId) ?? null;

  const storedPreviousRank =
    memberData.currentRank ??
    null;

  const hadPriorRank =
    storedPreviousRank != null;

  const rankMovement =
    hadPriorRank &&
    currentRank != null
      ? storedPreviousRank -
        currentRank
      : 0;

  return {
    currentRank,
    previousRank:
      hadPriorRank
        ? storedPreviousRank
        : null,
    rankMovement,
  };
}

function selectWeeklyMVP(
  members,
  processedWeek
) {
  if (!processedWeek) {
    return null;
  }

  let mvp = null;

  for (const member of members) {
    const weekPoints =
      member.weekPoints || 0;

    if (!mvp) {
      mvp = {
        ...member,
        weekPoints,
      };
      continue;
    }

    if (
      weekPoints > mvp.weekPoints
    ) {
      mvp = {
        ...member,
        weekPoints,
      };
      continue;
    }

    if (
      weekPoints ===
        mvp.weekPoints &&
      weekPoints > 0
    ) {
      if (
        member.totalPoints >
        mvp.totalPoints
      ) {
        mvp = {
          ...member,
          weekPoints,
        };
      }
    }
  }

  if (!mvp || mvp.weekPoints <= 0) {
    return null;
  }

  return mvp;
}

async function storeWeeklyMVP(
  leagueId,
  processedWeek,
  mvp
) {
  await setDoc(
    doc(
      db,
      "leagues",
      leagueId,
      "weeklyMVPs",
      String(processedWeek)
    ),
    {
      week: Number(processedWeek),
      memberId: mvp.id,
      username: mvp.username,
      points: mvp.weekPoints,
      createdAt:
        serverTimestamp(),
    }
  );

  await addLeagueActivity(
    leagueId,
    "weekly_mvp",
    mvp.username,
    `${mvp.username} was named Week ${processedWeek} MVP with ${mvp.weekPoints} points.`
  );
}

const LEAGUE_RECORDS_DOC_ID =
  "allTime";

async function updateLeagueRecords(
  leagueId,
  processedWeek,
  members
) {
  const recordsRef = doc(
    db,
    "leagues",
    leagueId,
    "records",
    LEAGUE_RECORDS_DOC_ID
  );

  const recordsSnap =
    await getDoc(recordsRef);

  const existing =
    recordsSnap.exists()
      ? recordsSnap.data()
      : {};

  const nextRecords = {};

  const bestWeeklyScorer =
    members.reduce(
      (best, member) => {
        if (
          !best ||
          member.weekPoints >
            best.weekPoints
        ) {
          return member;
        }

        return best;
      },
      null
    );

  if (
    bestWeeklyScorer?.weekPoints >
    0
  ) {
    const current =
      existing.highestWeeklyScore;

    if (
      !current ||
      bestWeeklyScorer.weekPoints >
        current.points
    ) {
      nextRecords.highestWeeklyScore =
        {
          username:
            bestWeeklyScorer.username,
          points:
            bestWeeklyScorer.weekPoints,
          week: Number(
            processedWeek
          ),
        };
    } else {
      nextRecords.highestWeeklyScore =
        current;
    }
  } else {
    nextRecords.highestWeeklyScore =
      existing.highestWeeklyScore ??
      null;
  }

  const topTotalScorer =
    members.reduce(
      (best, member) => {
        if (
          !best ||
          member.totalPoints >
            best.totalPoints
        ) {
          return member;
        }

        return best;
      },
      null
    );

  if (topTotalScorer) {
    const current =
      existing.mostTotalPoints;

    if (
      !current ||
      topTotalScorer.totalPoints >
        current.points
    ) {
      nextRecords.mostTotalPoints =
        {
          username:
            topTotalScorer.username,
          points:
            topTotalScorer.totalPoints,
        };
    } else {
      nextRecords.mostTotalPoints =
        current;
    }
  } else {
    nextRecords.mostTotalPoints =
      existing.mostTotalPoints ??
      null;
  }

  const topWeeksInFirst =
    members.reduce(
      (best, member) => {
        const weeks =
          member.weeksInFirst ||
          0;

        if (
          !best ||
          weeks > best.weeks
        ) {
          return {
            username:
              member.username,
            weeks,
          };
        }

        return best;
      },
      null
    );

  if (topWeeksInFirst?.weeks > 0) {
    const current =
      existing.mostWeeksInFirst;

    if (
      !current ||
      topWeeksInFirst.weeks >
        current.weeks
    ) {
      nextRecords.mostWeeksInFirst =
        topWeeksInFirst;
    } else {
      nextRecords.mostWeeksInFirst =
        current;
    }
  } else {
    nextRecords.mostWeeksInFirst =
      existing.mostWeeksInFirst ??
      null;
  }

  let largestJump =
    existing.largestRankJump ??
    null;

  for (const member of members) {
    const jump =
      member.rankMovement || 0;

    if (
      jump > 0 &&
      (!largestJump ||
        jump >
          largestJump.positions)
    ) {
      largestJump = {
        username:
          member.username,
        positions: jump,
        week: Number(processedWeek),
      };
    }
  }

  nextRecords.largestRankJump =
    largestJump;

  const topMvpHolder =
    members.reduce(
      (best, member) => {
        const count =
          member.weeklyMvpCount ||
          0;

        if (
          !best ||
          count > best.count
        ) {
          return {
            username:
              member.username,
            count,
          };
        }

        return best;
      },
      null
    );

  if (topMvpHolder?.count > 0) {
    const current =
      existing.mostWeeklyMVPs;

    if (
      !current ||
      topMvpHolder.count >
        current.count
    ) {
      nextRecords.mostWeeklyMVPs =
        topMvpHolder;
    } else {
      nextRecords.mostWeeklyMVPs =
        current;
    }
  } else {
    nextRecords.mostWeeklyMVPs =
      existing.mostWeeklyMVPs ??
      null;
  }

  await setDoc(
    recordsRef,
    nextRecords,
    { merge: true }
  );
}

export function buildTeamScorePayload(
  result
) {
  return {
    team: result.team,
    week: result.week,
    points: result.points,
    breakdown:
      result.breakdown ?? null,
    opponent:
      result.opponent ?? null,
    teamScore:
      result.teamScore ?? null,
    opponentScore:
      result.opponentScore ??
      null,
  };
}

export async function importWeekResultsForWeek(
  weekNumber
) {
  if (!auth.currentUser) {
    throw new Error(
      "Not logged in."
    );
  }

  await auth.currentUser.getIdToken(
    true
  );

  const functions = getFunctions(
    app,
    "us-central1"
  );

  const importWeek = httpsCallable(
    functions,
    "importWeekResults"
  );

  const response = await importWeek({
    year: CURRENT_SEASON,
    week: weekNumber,
  });

  const { data } = response;

  const weekScoresSnapshot =
    await getDocs(
      query(
        collection(
          db,
          "teamScores"
        ),
        where(
          "week",
          "==",
          weekNumber
        )
      )
    );

  const existingByTeam =
    new Map();

  for (const scoreDoc of weekScoresSnapshot.docs) {
    existingByTeam.set(
      scoreDoc.data().team,
      scoreDoc.ref
    );
  }

  let imported = 0;

  for (const result of data.results ?? []) {
    const existingRef =
      existingByTeam.get(
        result.team
      );

    if (existingRef) {
      await setDoc(
        existingRef,
        buildTeamScorePayload(
          result
        ),
        { merge: true }
      );
    } else {
      await addDoc(
        collection(
          db,
          "teamScores"
        ),
        buildTeamScorePayload(
          result
        )
      );
    }

    imported += 1;
  }

  if (
    imported === 0 &&
    (data.results ?? []).length ===
      0
  ) {
    throw new Error(
      `No scores imported for Week ${weekNumber}.`
    );
  }

  console.log(
    "[importWeekResultsForWeek] import complete",
    {
      weekNumber,
      imported,
      skipped:
        data.skipped?.length ?? 0,
      sampleTeams: (
        data.results ?? []
      )
        .slice(0, 8)
        .map((result) => ({
          team: result.team,
          week: result.week,
          points: result.points,
        })),
    }
  );

  await updateSystemTracking(
    {
      lastImportWeek: weekNumber,
    },
    "IMPORT WEEK"
  );

  return {
    imported,
    skipped:
      data.skipped?.length ?? 0,
  };
}

export async function processLeagueScores({
  processedWeek,
  activityMessage,
}) {
  if (!auth.currentUser) {
    throw new Error(
      "Not logged in."
    );
  }

  await auth.currentUser.getIdToken(
    true
  );

  console.log(
    "[processLeagueScores] starting",
    {
      processedWeek,
      adminEmail:
        auth.currentUser.email,
      uid: auth.currentUser.uid,
    }
  );

  const leaguesSnapshot =
    await getDocs(
      collection(db, "leagues")
    );

  const scoreSnapshot =
    await getDocs(
      collection(db, "teamScores")
    );

  const scores =
    scoreSnapshot.docs.map(
      (scoreDoc) =>
        scoreDoc.data()
    );

  const processedWeekScores =
    scores.filter(
      (score) =>
        Number(score.week) ===
        Number(processedWeek)
    );

  console.log(
    "[processLeagueScores] loaded teamScores",
    {
      totalScoreCount:
        scores.length,
      processedWeek,
      processedWeekScoreCount:
        processedWeekScores.length,
      processedWeekTeams:
        processedWeekScores.map(
          (score) => ({
            team: score.team,
            points: score.points,
          })
        ),
    }
  );

  const weeklyScoresSnapshot =
    await getDocs(
      collection(
        db,
        "weeklyScores"
      )
    );

  console.log(
    "[processLeagueScores] clearing weeklyScores",
    {
      existingCount:
        weeklyScoresSnapshot.size,
    }
  );

  for (const weeklyScoreDoc of weeklyScoresSnapshot.docs) {
    await deleteDoc(
      weeklyScoreDoc.ref
    );
  }

  let processedMembers = 0;
  let weeklyScoresCreated = 0;
  let membersWithMatches = 0;
  let membersWithoutPicks = 0;

  const weekMessage =
    activityMessage ||
    `Week ${processedWeek} scores processed`;

  for (const league of leaguesSnapshot.docs) {
    const leagueId = league.id;
    const leagueName =
      league.data().leagueName ||
      "Unknown League";

    console.log(
      "[processLeagueScores] processing league",
      {
        leagueId,
        leagueName,
      }
    );

    const membersSnapshot =
      await getDocs(
        collection(
          db,
          "leagues",
          leagueId,
          "members"
        )
      );

    console.log(
      "[processLeagueScores] league members loaded",
      {
        leagueId,
        memberCount:
          membersSnapshot.size,
      }
    );

    const oldRanks = buildRankMap(
      membersSnapshot.docs.map(
        (memberDoc) => ({
          id: memberDoc.id,
          totalPoints:
            memberDoc.data()
              .totalPoints || 0,
        })
      )
    );

    const updatedMembers = [];

    for (const member of membersSnapshot.docs) {
      const memberData =
        member.data();

      let totalPoints = 0;
      let weekPoints = 0;

      const memberTeams =
        getMemberTeamPicks(
          memberData
        );

      const username =
        memberData.username ||
        memberData.email ||
        member.id;

      if (
        memberTeams.length === 0
      ) {
        membersWithoutPicks += 1;
        console.warn(
          "[processLeagueScores] member has no picks",
          {
            leagueId,
            leagueName,
            memberId: member.id,
            username,
          }
        );
      }

      const matchDetails = [];

      for (const score of scores) {
        if (
          memberTeams.includes(
            score.team
          )
        ) {
          const points =
            Number(
              score.points
            ) || 0;

          const countsForWeek =
            Number(
              score.week
            ) ===
            Number(
              processedWeek
            );

          matchDetails.push({
            team: score.team,
            week: score.week,
            points,
            countsForWeek,
          });

          totalPoints += points;

          if (countsForWeek) {
            weekPoints += points;
          }

          try {
            await addDoc(
              collection(
                db,
                "weeklyScores"
              ),
              {
                userId: member.id,
                leagueId,
                leagueName,
                week: score.week,
                team: score.team,
                points: score.points,
                opponent:
                  score.opponent ??
                  null,
                teamScore:
                  score.teamScore ??
                  null,
                opponentScore:
                  score.opponentScore ??
                  null,
                breakdown:
                  score.breakdown ??
                  null,
              }
            );

            weeklyScoresCreated += 1;
          } catch (weeklyScoreError) {
            console.error(
              "[processLeagueScores] weeklyScore create failed",
              {
                code: weeklyScoreError?.code,
                message:
                  weeklyScoreError?.message,
                leagueId,
                memberId:
                  member.id,
                team: score.team,
                week: score.week,
              }
            );
            throw weeklyScoreError;
          }
        }
      }

      if (
        matchDetails.length > 0
      ) {
        membersWithMatches += 1;
      }

      console.log(
        "[processLeagueScores] member scoring",
        {
          leagueId,
          leagueName,
          memberId: member.id,
          username,
          picks: memberTeams,
          matchesFound:
            matchDetails.length,
          matchDetails,
          weekPoints,
          totalPoints,
        }
      );

      updatedMembers.push({
        id: member.id,
        totalPoints,
        weekPoints,
        memberData,
        username,
      });

      processedMembers += 1;
    }

    const newRanks = buildRankMap(
      updatedMembers
    );

    for (const member of updatedMembers) {
      const rankTracking =
        buildRankTracking(
          member.memberData,
          member.id,
          newRanks
        );

      const weeksInFirst =
        (member.memberData
          .weeksInFirst || 0) +
        (rankTracking.currentRank ===
        1
          ? 1
          : 0);

      try {
        await updateDoc(
          doc(
            db,
            "leagues",
            leagueId,
            "members",
            member.id
          ),
          {
            totalPoints:
              member.totalPoints,
            currentRank:
              rankTracking.currentRank,
            previousRank:
              rankTracking.previousRank,
            rankMovement:
              rankTracking.rankMovement,
            weeksInFirst,
          }
        );

        console.log(
          "[processLeagueScores] member updated",
          {
            leagueId,
            memberId: member.id,
            username:
              member.username,
            totalPoints:
              member.totalPoints,
            weekPoints:
              member.weekPoints,
            currentRank:
              rankTracking.currentRank,
          }
        );
      } catch (memberUpdateError) {
        console.error(
          "[processLeagueScores] member update failed",
          {
            code: memberUpdateError?.code,
            message:
              memberUpdateError?.message,
            leagueId,
            memberId: member.id,
            username:
              member.username,
            totalPoints:
              member.totalPoints,
          }
        );
        throw memberUpdateError;
      }

      member.rankMovement =
        rankTracking.rankMovement;
      member.weeksInFirst =
        weeksInFirst;
      member.weeklyMvpCount =
        member.memberData
          .weeklyMvpCount || 0;

      const oldRank =
        oldRanks.get(
          member.id
        );
      const newRank =
        newRanks.get(
          member.id
        );

      if (
        oldRank &&
        newRank &&
        oldRank !== newRank
      ) {
        await addLeagueActivity(
          leagueId,
          "rank_change",
          member.username,
          `Moved to ${formatRankPlace(
            newRank
          )}`
        );
      }
    }

    const weeklyMVP =
      selectWeeklyMVP(
        updatedMembers,
        processedWeek
      );

    if (weeklyMVP) {
      await storeWeeklyMVP(
        leagueId,
        processedWeek,
        weeklyMVP
      );

      const mvpMember =
        updatedMembers.find(
          (member) =>
            member.id ===
            weeklyMVP.id
        );

      const nextMvpCount =
        (mvpMember?.weeklyMvpCount ||
          0) + 1;

      await updateDoc(
        doc(
          db,
          "leagues",
          leagueId,
          "members",
          weeklyMVP.id
        ),
        {
          weeklyMvpCount:
            nextMvpCount,
        }
      );

      if (mvpMember) {
        mvpMember.weeklyMvpCount =
          nextMvpCount;
      }
    }

    await updateLeagueRecords(
      leagueId,
      processedWeek,
      updatedMembers
    );

    await addLeagueActivity(
      leagueId,
      "week_processed",
      "",
      weekMessage
    );
  }

  await updateSystemTracking(
    {
      lastProcessedWeek:
        processedWeek,
    },
    "PROCESS SCORES"
  );

  const summary = {
    processedWeek,
    processedMembers,
    membersWithMatches,
    membersWithoutPicks,
    weeklyScoresCreated,
    leaguesProcessed:
      leaguesSnapshot.size,
  };

  console.log(
    "[processLeagueScores] complete",
    summary
  );

  return summary;
}
