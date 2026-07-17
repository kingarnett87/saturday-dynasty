import {
  collection,
  doc,
  getDocs,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  deleteAllCollectionDocsFromServer,
  deleteDocRefsInBatches,
} from "./firestoreServer";
import { notifyScoreDataInvalidated } from "./scoreCache";
import { writeSystemSettings } from "./systemSettingsWrite";

const LEAGUE_RECORDS_DOC_ID =
  "allTime";

const MVP_RECORD_FIELDS = [
  "mostWeeklyMVPs",
  "currentMvpLeader",
  "weeklyMvpHistory",
];

const ALL_RECORD_FIELDS = [
  "highestWeeklyScore",
  "mostTotalPoints",
  "mostWeeksInFirst",
  "largestRankJump",
  ...MVP_RECORD_FIELDS,
];

const MEMBER_RESET_FIELDS = {
  totalPoints: 0,
  weekPoints: 0,
  weeklyMvpCount: 0,
  mvpCount: 0,
  weeklyMvpAwards: 0,
  mvpWeeks: [],
  currentRank: null,
  previousRank: null,
  rankMovement: 0,
  weeksInFirst: 0,
};

const USER_MVP_RESET_FIELDS = {
  mvpCount: 0,
  weeklyMvpAwards: 0,
  mvpWeeks: [],
};

const LEAGUE_MVP_RESET_FIELDS = {
  mvpHistory: [],
  weeklyMvp: null,
  currentMvp: null,
  currentMvpLeader: null,
  weeklyMvpHistory: [],
};

function isScoreRelatedActivity(
  activity
) {
  if (
    activity.type ===
      "weekly_mvp" ||
    activity.type ===
      "rank_change" ||
    activity.type ===
      "week_processed"
  ) {
    return true;
  }

  const message = String(
    activity.message || ""
  );

  return (
    /was named Week \d+ MVP/i.test(
      message
    ) ||
    /MVP award/i.test(message) ||
    /processed successfully/i.test(
      message
    ) ||
    /Beta simulation:/i.test(
      message
    )
  );
}

async function deleteCollectionDocs(
  docSnapshots
) {
  return deleteDocRefsInBatches(
    docSnapshots.map(
      (docSnap) => docSnap.ref
    )
  );
}

export async function resetBetaScoresData() {
  const teamScoresDeleted =
    await deleteAllCollectionDocsFromServer(
      "teamScores"
    );

  const weeklyScoresDeleted =
    await deleteAllCollectionDocsFromServer(
      "weeklyScores"
    );

  const usersSnapshot =
    await getDocs(
      collection(db, "users")
    );

  let usersReset = 0;

  for (const userDoc of usersSnapshot.docs) {
    await updateDoc(
      userDoc.ref,
      USER_MVP_RESET_FIELDS
    );
    usersReset += 1;
  }

  const leaguesSnapshot =
    await getDocs(
      collection(db, "leagues")
    );

  let leaguesReset = 0;
  let membersReset = 0;
  let mvpDocsDeleted = 0;
  let activityItemsDeleted = 0;
  let recordsReset = 0;

  for (const leagueDoc of leaguesSnapshot.docs) {
    const leagueId = leagueDoc.id;

    const mvpSnapshot =
      await getDocs(
        collection(
          db,
          "leagues",
          leagueId,
          "weeklyMVPs"
        )
      );

    mvpDocsDeleted +=
      await deleteCollectionDocs(
        mvpSnapshot.docs
      );

    const activitySnapshot =
      await getDocs(
        collection(
          db,
          "leagues",
          leagueId,
          "activity"
        )
      );

    const scoreActivityDocs =
      activitySnapshot.docs.filter(
        (activityDoc) =>
          isScoreRelatedActivity(
            activityDoc.data()
          )
      );

    await deleteCollectionDocs(
      scoreActivityDocs
    );

    activityItemsDeleted +=
      scoreActivityDocs.length;

    const membersSnapshot =
      await getDocs(
        collection(
          db,
          "leagues",
          leagueId,
          "members"
        )
      );

    for (const memberDoc of membersSnapshot.docs) {
      await updateDoc(
        memberDoc.ref,
        MEMBER_RESET_FIELDS
      );
      membersReset += 1;
    }

    const recordsRef = doc(
      db,
      "leagues",
      leagueId,
      "records",
      LEAGUE_RECORDS_DOC_ID
    );

    const recordsSnapshot =
      await getDocs(
        collection(
          db,
          "leagues",
          leagueId,
          "records"
        )
      );

    if (
      recordsSnapshot.docs.some(
        (recordDoc) =>
          recordDoc.id ===
          LEAGUE_RECORDS_DOC_ID
      )
    ) {
      const recordUpdates = {};

      for (const field of ALL_RECORD_FIELDS) {
        recordUpdates[field] = null;
      }

      await updateDoc(
        recordsRef,
        recordUpdates
      );
      recordsReset += 1;
    }

    await updateDoc(
      leagueDoc.ref,
      LEAGUE_MVP_RESET_FIELDS
    );

    leaguesReset += 1;
  }

  console.log(
    "[RESET BETA] MVP data reset complete",
    {
      usersReset,
      leaguesReset,
      activityItemsDeleted,
      membersReset,
      mvpDocsDeleted,
      recordsReset,
      teamScoresDeleted,
      weeklyScoresDeleted,
    }
  );

  await writeSystemSettings(
    {
      lastImportWeek: null,
      lastProcessedWeek: null,
      armyNavyResult: null,
    },
    "RESET BETA SCORES"
  );

  notifyScoreDataInvalidated(
    "beta-scores-reset"
  );

  return {
    teamScoresDeleted,
    weeklyScoresDeleted,
    membersReset,
    usersReset,
    leaguesReset,
    mvpDocsDeleted,
    activityItemsDeleted,
    recordsReset,
    lastImportWeek: null,
    lastProcessedWeek: null,
  };
}

export const RESET_BETA_WARNING_MESSAGE =
  "⚠ WARNING\n\nThis will permanently delete:\n\n• Team Scores\n• Weekly Scores\n• Standings\n• MVP Awards\n• MVP History\n• Score-related Activity\n• League Records\n\nIt will also restart Last Import Week and Last Processed Week tracking.\n\nType RESET to continue.";
