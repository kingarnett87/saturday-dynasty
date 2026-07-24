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
import {
  canonicalTeamName,
  teamNamesMatch,
} from "./teamNameMatching";
import {
  isSeasonLongLeague,
} from "./leagueTypes";
import {
  filterEligibleScores,
  isWeekEligibleForMember,
  isWeeklyPickLeague,
} from "./memberJoinScoring";
import {
  selectWeeklyMVPs,
  formatWeeklyMvpActivityMessage,
  normalizeWeeklyMvpRecord,
  isUserWeeklyMvpWinner,
} from "./weeklyMvp";
import {
  resolveUsername,
} from "./usernameResolver";
import {
  getCurrentSeason,
} from "./season";
import {
  getArmyNavyWeek,
  isArmyNavyWeek,
} from "./seasonConfig";
import {
  fetchAllCollectionDocsFromServer,
  fetchWeekTeamScoresFromServer,
  fetchWeeklyScoresForWeekFromServer,
  deleteDocRefsInBatches,
} from "./firestoreServer";
import {
  sortMembersWithArmyNavyTiebreaker,
} from "./armyNavyTiebreaker";

export { CURRENT_SEASON } from "./season";

function logFirestoreWrite(
  collectionName,
  documentPath,
  data
) {
  console.log(
    "Writing to collection:",
    collectionName
  );
  console.log(
    "Document path:",
    documentPath
  );
  console.log("Data:", data);
}

function recordOptionalWriteFailure(
  warnings,
  description,
  collectionName,
  documentPath,
  error
) {
  const warning = {
    description,
    collection: collectionName,
    documentPath,
    code: error?.code ?? null,
    message:
      error?.message ?? String(error),
  };

  console.warn(
    `${description} failed (non-critical):`,
    warning,
    error
  );

  warnings.push(warning);
}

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
  ]
    .map((team) =>
      team
        ? String(team).trim()
        : ""
    )
    .filter(Boolean);
}

function dedupeScoresByTeamWeek(
  scores
) {
  const deduped = new Map();

  for (const score of scores) {
    const teamKey =
      canonicalTeamName(
        score.team
      );

    if (!teamKey) {
      continue;
    }

    const key = `${teamKey}|${Number(
      score.week
    )}`;
    const existing =
      deduped.get(key);

    if (
      !existing ||
      (Number(score.points) || 0) >
        (Number(existing.points) || 0)
    ) {
      deduped.set(key, score);
    }
  }

  return Array.from(
    deduped.values()
  );
}

function filterScoresThroughWeek(
  scores,
  processedWeek
) {
  return scores.filter(
    (score) =>
      Number(score.week) <=
      Number(processedWeek)
  );
}

function findMatchingScores(
  memberTeams,
  scores
) {
  return dedupeScoresByTeamWeek(
    scores.filter((score) =>
      memberTeams.some((pick) =>
        teamNamesMatch(
          pick,
          score.team
        )
      )
    )
  );
}

function buildWeeklyScoreDocumentId({
  leagueId,
  userId,
  week,
  team,
}) {
  const teamKey =
    canonicalTeamName(team)
      .replace(
        /[^a-zA-Z0-9]+/g,
        "_"
      )
      .replace(
        /^_+|_+$/g,
        ""
      )
      .slice(0, 80) ||
    "unknown";

  return `${leagueId}__${userId}__w${Number(
    week
  )}__${teamKey}`;
}

function buildRankMap(
  members,
  armyNavyResult = null
) {
  const sorted =
    sortMembersWithArmyNavyTiebreaker(
      members.map((member) => ({
        ...member,
        weeklyMvpCount:
          member.weeklyMvpCount ??
          member.memberData
            ?.weeklyMvpCount ??
          0,
      })),
      armyNavyResult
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

async function syncMemberWeeklyMvpCount(
  leagueId,
  memberId
) {
  const count =
    await countMemberMvpWinsFromDocs(
      leagueId,
      memberId
    );

  const memberRef = doc(
    db,
    "leagues",
    leagueId,
    "members",
    memberId
  );

  const memberSnap =
    await getDoc(memberRef);

  if (!memberSnap.exists()) {
    console.warn(
      "[MEMBER MVP COUNT] member doc missing",
      {
        leagueId,
        memberId,
      }
    );
    return 0;
  }

  await updateDoc(
    memberRef,
    {
      weeklyMvpCount: count,
    }
  );

  const verifiedSnap =
    await getDoc(memberRef);
  const verifiedCount =
    verifiedSnap.data()
      ?.weeklyMvpCount ?? 0;

  console.log(
    "[MEMBER MVP COUNT]",
    verifiedCount
  );

  return verifiedCount;
}

async function storeWeeklyMVP(
  leagueId,
  processedWeek,
  mvpResult
) {
  const mvpDocumentPath = `leagues/${leagueId}/weeklyMVPs/${processedWeek}`;
  const mvpPayload = {
    week: Number(processedWeek),
    winners: mvpResult.winners,
    points: mvpResult.points,
    createdAt:
      serverTimestamp(),
  };

  const resolvedWinners =
    await Promise.all(
      mvpResult.winners.map(
        async (winner) => ({
          ...winner,
          username:
            await resolveUsername(
              winner.memberId,
              winner.username
            ),
        })
      )
    );

  mvpPayload.winners =
    resolvedWinners.map(
      (winner) => ({
        uid: winner.memberId,
        memberId:
          winner.memberId,
        username:
          winner.username,
        points:
          winner.points,
      })
    );

  if (
    resolvedWinners.length === 1
  ) {
    mvpPayload.memberId =
      resolvedWinners[0].memberId;
    mvpPayload.uid =
      resolvedWinners[0].memberId;
    mvpPayload.username =
      resolvedWinners[0].username;
  }

  console.log(
    "[Writing MVP]",
    mvpPayload
  );

  logFirestoreWrite(
    "leagues/weeklyMVPs",
    mvpDocumentPath,
    mvpPayload
  );

  await setDoc(
    doc(
      db,
      "leagues",
      leagueId,
      "weeklyMVPs",
      String(processedWeek)
    ),
    mvpPayload
  );

  console.log(
    "[MVP] Write Success"
  );

  const winnerNames = resolvedWinners
    .map((winner) => winner.username)
    .filter(Boolean)
    .join(", ");

  await addLeagueActivity(
    leagueId,
    "weekly_mvp",
    winnerNames,
    formatWeeklyMvpActivityMessage(
      processedWeek,
      resolvedWinners,
      mvpResult.points
    ),
    resolvedWinners.length === 1
      ? resolvedWinners[0].memberId
      : null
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
          uid: bestWeeklyScorer.id,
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
          uid: topTotalScorer.id,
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
            uid: member.id,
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
        uid: member.id,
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
            uid: member.id,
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

  logFirestoreWrite(
    "leagues/records",
    `leagues/${leagueId}/records/${LEAGUE_RECORDS_DOC_ID}`,
    nextRecords
  );

  await setDoc(
    recordsRef,
    nextRecords,
    { merge: true }
  );
}

export function buildTeamScorePayload(
  result,
  weekNumber = null
) {
  return {
    team: result.team,
    week:
      weekNumber != null
        ? Number(weekNumber)
        : Number(result.week),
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
  weekNumber,
  mode = "beta"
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

  const season =
    getCurrentSeason(mode);

  console.log(
    "[IMPORT WEEK]",
    {
      season,
      week: weekNumber,
      mode,
      armyNavyWeek:
        getArmyNavyWeek(mode),
    }
  );

  const response = await importWeek({
    year: season,
    week: weekNumber,
  });

  const { data } = response;

  const existingWeekDocs =
    await fetchWeekTeamScoresFromServer(
      weekNumber
    );

  await deleteDocRefsInBatches(
    existingWeekDocs.map(
      (scoreDoc) => scoreDoc.ref
    )
  );

  let imported = 0;

  for (const result of data.results ?? []) {
    const teamScorePayload =
      buildTeamScorePayload(
        result,
        weekNumber
      );

    logFirestoreWrite(
      "teamScores",
      "teamScores/{autoId}",
      teamScorePayload
    );

    await addDoc(
      collection(
        db,
        "teamScores"
      ),
      teamScorePayload
    );

    imported += 1;
  }

  if (
    imported === 0 &&
    (data.results ?? []).length ===
      0 &&
    !data.armyNavyResult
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

  try {
    const trackingPatch = {
      lastImportWeek: weekNumber,
    };

    if (data.armyNavyResult) {
      trackingPatch.armyNavyResult = {
        ...data.armyNavyResult,
        year: season,
        week: weekNumber,
        importedAt:
          new Date().toISOString(),
      };
    }

    await updateSystemTracking(
      trackingPatch,
      "IMPORT WEEK"
    );
  } catch (trackingError) {
    console.warn(
      "[importWeekResultsForWeek] lastImportWeek tracking failed (non-critical)",
      {
        code: trackingError?.code,
        message:
          trackingError?.message,
        weekNumber,
      }
    );
  }

  return {
    imported,
    skipped:
      data.skipped?.length ?? 0,
    armyNavyResult:
      data.armyNavyResult ?? null,
    isArmyNavyWeek:
      isArmyNavyWeek(
        weekNumber,
        mode
      ),
  };
}

export async function processLeagueScores({
  processedWeek,
  activityMessage,
  mode = "beta",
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
      mode,
      armyNavyWeek:
        getArmyNavyWeek(mode),
      adminEmail:
        auth.currentUser.email,
      uid: auth.currentUser.uid,
    }
  );

  let armyNavyResult = null;

  try {
    const systemSnapshot =
      await getDoc(
        doc(
          db,
          "settings",
          "system"
        )
      );

    armyNavyResult =
      systemSnapshot.exists()
        ? systemSnapshot.data()
            ?.armyNavyResult ??
          null
        : null;
  } catch (error) {
    console.warn(
      "[processLeagueScores] armyNavyResult lookup failed",
      error
    );
  }

  const leaguesSnapshot =
    await getDocs(
      collection(db, "leagues")
    );

  const scoreDocs =
    await fetchAllCollectionDocsFromServer(
      "teamScores"
    );

  const scores = dedupeScoresByTeamWeek(
    scoreDocs.map(
      (scoreDoc) => scoreDoc.data()
    )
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

  for (
    let weekToClear = 0;
    weekToClear <=
      Number(processedWeek);
    weekToClear += 1
  ) {
    const weeklyScoreDocs =
      await fetchWeeklyScoresForWeekFromServer(
        weekToClear
      );

    console.log(
      "[processLeagueScores] clearing weeklyScores through processed week",
      {
        processedWeek,
        weekToClear,
        existingCount:
          weeklyScoreDocs.length,
      }
    );

    await deleteDocRefsInBatches(
      weeklyScoreDocs.map(
        (weeklyScoreDoc) =>
          weeklyScoreDoc.ref
      )
    );
  }

  let processedMembers = 0;
  let weeklyScoresCreated = 0;
  let membersUpdated = 0;
  let membersWithMatches = 0;
  let membersWithoutPicks = 0;
  const warnings = [];

  const weekMessage =
    activityMessage ||
    `Week ${processedWeek} scores processed`;

  for (const league of leaguesSnapshot.docs) {
    if (
      !isLeagueActive(
        league.data()
      )
    ) {
      continue;
    }

    const leagueId = league.id;
    const leagueData = league.data();
    const leagueName =
      leagueData.leagueName ||
      "Unknown League";
    const applyJoinEligibility =
      isWeeklyPickLeague(leagueData);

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
          weeklyMvpCount:
            memberDoc.data()
              .weeklyMvpCount || 0,
          memberData:
            memberDoc.data(),
        })
      ),
      armyNavyResult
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

      const memberUid =
        member.id;

      const username =
        await resolveUsername(
          memberUid,
          memberData.username
        );

      if (
        memberTeams.length === 0
      ) {
        membersWithoutPicks += 1;
        console.warn(
          "[processLeagueScores] pipeline stopped — no member picks",
          {
            leagueId,
            memberUid,
            memberPicks: memberTeams,
            rawPickFields: {
              secTeam:
                memberData.secTeam ??
                null,
              bigTenTeam:
                memberData.bigTenTeam ??
                null,
              accTeam:
                memberData.accTeam ??
                null,
              big12Team:
                memberData.big12Team ??
                null,
              g5Team:
                memberData.g5Team ??
                null,
            },
          }
        );
      }

      const matchingScoresRaw =
        findMatchingScores(
          memberTeams,
          filterScoresThroughWeek(
            scores,
            processedWeek
          )
        );

      const matchingScores =
        applyJoinEligibility
          ? filterEligibleScores(
              matchingScoresRaw,
              memberData
            )
          : matchingScoresRaw;

      const matchingWeekScoresRaw =
        findMatchingScores(
          memberTeams,
          processedWeekScores
        );

      const matchingWeekScores =
        applyJoinEligibility &&
        !isWeekEligibleForMember(
          processedWeek,
          memberData
        )
          ? []
          : matchingWeekScoresRaw;

      weekPoints =
        matchingWeekScores.reduce(
          (sum, score) =>
            sum +
            (Number(
              score.points
            ) || 0),
          0
        );

      const matchDetails = [];
      const weeklyScoresWriteResults =
        [];

      for (const score of matchingScores) {
        const points =
          Number(
            score.points
          ) || 0;

        totalPoints += points;

        matchDetails.push({
          team: score.team,
          canonicalTeam:
            canonicalTeamName(
              score.team
            ),
          week: score.week,
          points,
        });
      }

      for (const score of matchingScores) {
        const weeklyScorePayload = {
          userId: memberUid,
          leagueId,
          leagueName,
          week: Number(score.week),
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
        };

        try {
          const weeklyScoreDocumentId =
            buildWeeklyScoreDocumentId(
              {
                leagueId,
                userId:
                  memberUid,
                week: Number(
                  score.week
                ),
                team: score.team,
              }
            );
          const weeklyScoreDocumentPath = `weeklyScores/${weeklyScoreDocumentId}`;

          logFirestoreWrite(
            "weeklyScores",
            weeklyScoreDocumentPath,
            weeklyScorePayload
          );

          await setDoc(
            doc(
              db,
              "weeklyScores",
              weeklyScoreDocumentId
            ),
            weeklyScorePayload,
            { merge: false }
          );

          weeklyScoresCreated += 1;

          weeklyScoresWriteResults.push({
            status: "success",
            documentId:
              weeklyScoreDocumentId,
            team: score.team,
            week: Number(score.week),
            points: score.points,
          });
        } catch (weeklyScoreError) {
          const failure = {
            status: "failed",
            code: weeklyScoreError?.code,
            message:
              weeklyScoreError?.message,
            team: score.team,
            week: Number(score.week),
          };

          weeklyScoresWriteResults.push(
            failure
          );

          console.error(
            "[processLeagueScores] pipeline stopped — weeklyScores write failed",
            {
              leagueId,
              memberUid,
              weeklyScoresWriteResult:
                failure,
            }
          );
          throw weeklyScoreError;
        }
      }

      if (
        matchDetails.length > 0
      ) {
        membersWithMatches += 1;
      } else if (
        memberTeams.length > 0
      ) {
        console.warn(
          "[processLeagueScores] pipeline stopped — no matching teamScores for picks",
          {
            leagueId,
            memberUid,
            memberPicks: memberTeams,
            canonicalPicks:
              memberTeams.map(
                canonicalTeamName
              ),
            processedWeekTeams:
              processedWeekScores.map(
                (score) => ({
                  team: score.team,
                  canonicalTeam:
                    canonicalTeamName(
                      score.team
                    ),
                  points:
                    score.points,
                })
              ),
          }
        );
      }

      console.log(
        "[processLeagueScores] member pipeline",
        {
          leagueId,
          memberUid,
          memberPicks: memberTeams,
          matchingTeamScoresFound:
            matchDetails,
          weekPointsCalculated:
            weekPoints,
          weeklyScoresWriteResults,
          totalPointsCalculated:
            totalPoints,
        }
      );

      updatedMembers.push({
        id: memberUid,
        totalPoints,
        weekPoints,
        weeklyMvpCount:
          memberData.weeklyMvpCount ||
          0,
        memberData,
        username,
      });

      processedMembers += 1;
    }

    const newRanks = buildRankMap(
      updatedMembers,
      armyNavyResult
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

      const memberUpdatePayload = {
        totalPoints:
          member.totalPoints,
        weekPoints:
          member.weekPoints,
        currentRank:
          rankTracking.currentRank,
        previousRank:
          rankTracking.previousRank,
        rankMovement:
          rankTracking.rankMovement,
        weeksInFirst,
      };
      const memberDocumentPath = `leagues/${leagueId}/members/${member.id}`;

      try {
        logFirestoreWrite(
          "leagues/members",
          memberDocumentPath,
          memberUpdatePayload
        );

        await updateDoc(
          doc(
            db,
            "leagues",
            leagueId,
            "members",
            member.id
          ),
          memberUpdatePayload
        );

        console.log(
          "[processLeagueScores] member totalPoints update result",
          {
            leagueId,
            memberUid: member.id,
            status: "success",
            totalPointsUpdateResult: {
              totalPoints:
                member.totalPoints,
              weekPoints:
                member.weekPoints,
              currentRank:
                rankTracking.currentRank,
              previousRank:
                rankTracking.previousRank,
              rankMovement:
                rankTracking.rankMovement,
            },
          }
        );

        membersUpdated += 1;
      } catch (memberUpdateError) {
        console.error(
          "[processLeagueScores] pipeline stopped — member totalPoints update failed",
          {
            leagueId,
            memberUid: member.id,
            status: "failed",
            totalPointsUpdateResult: {
              code: memberUpdateError?.code,
              message:
                memberUpdateError?.message,
              attemptedTotalPoints:
                member.totalPoints,
              weekPoints:
                member.weekPoints,
            },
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
          )}`,
          member.id
        );
      }
    }

    const memberWeekTotals =
      Object.fromEntries(
        updatedMembers.map(
          (member) => [
            member.id,
            member.weekPoints || 0,
          ]
        )
      );

    console.log(
      "[MVP] League",
      leagueId
    );
    console.log(
      "[MVP] Week",
      processedWeek
    );
    console.log(
      "[MVP] Member Weekly Totals",
      memberWeekTotals
    );

    const weeklyMVPResult =
      selectWeeklyMVPs(
        updatedMembers,
        processedWeek
      );

    if (!weeklyMVPResult) {
      console.log(
        "[MVP] No winner selected",
        {
          leagueId,
          processedWeek,
          memberWeekTotals,
        }
      );
    }

    if (weeklyMVPResult) {
      for (const winner of weeklyMVPResult.winners) {
        console.log(
          "[MVP Winner]",
          winner
        );
      }

      try {
        await storeWeeklyMVP(
          leagueId,
          processedWeek,
          weeklyMVPResult
        );

        const weeklyMVPDocs =
          (
            await getDocs(
              collection(
                db,
                "leagues",
                leagueId,
                "weeklyMVPs"
              )
            )
          ).docs.map(
            (mvpDoc) => ({
              id: mvpDoc.id,
              ...mvpDoc.data(),
            })
          );

        console.log(
          "[MVP DOCS]",
          weeklyMVPDocs
        );

        for (const winner of weeklyMVPResult.winners) {
          const syncedCount =
            await syncMemberWeeklyMvpCount(
              leagueId,
              winner.memberId
            );

          const mvpMember =
            updatedMembers.find(
              (member) =>
                member.id ===
                winner.memberId
            );

          if (mvpMember) {
            mvpMember.weeklyMvpCount =
              syncedCount;
          }
        }
      } catch (mvpError) {
        console.error(
          "[MVP] Write or sync failed",
          {
            leagueId,
            processedWeek,
            code: mvpError?.code,
            message:
              mvpError?.message,
          },
          mvpError
        );

        recordOptionalWriteFailure(
          warnings,
          "Weekly MVP tracking",
          "leagues/weeklyMVPs",
          `leagues/${leagueId}/weeklyMVPs/${processedWeek}`,
          mvpError
        );
      }
    }

    try {
      await updateLeagueRecords(
        leagueId,
        processedWeek,
        updatedMembers
      );
    } catch (recordsError) {
      recordOptionalWriteFailure(
        warnings,
        "League records update",
        "leagues/records",
        `leagues/${leagueId}/records/${LEAGUE_RECORDS_DOC_ID}`,
        recordsError
      );
    }

    await addLeagueActivity(
      leagueId,
      "week_processed",
      "",
      weekMessage
    );
  }

  try {
    await updateSystemTracking(
      {
        lastProcessedWeek:
          processedWeek,
      },
      "PROCESS SCORES"
    );
  } catch (trackingError) {
    recordOptionalWriteFailure(
      warnings,
      "System tracking update",
      "settings",
      "settings/system",
      trackingError
    );
  }

  const summary = {
    processedWeek,
    processedMembers,
    membersWithMatches,
    membersWithoutPicks,
    weeklyScoresCreated,
    membersUpdated,
    standingsUpdated:
      membersUpdated,
    leaguesProcessed:
      leaguesSnapshot.size,
    warnings,
  };

  console.log(
    "[processLeagueScores] complete",
    {
      weeklyScoresCreated,
      membersUpdated,
      standingsUpdated:
        membersUpdated,
    }
  );

  return summary;
}
