import {
  collection,
  doc,
  getDocs,
  writeBatch,
} from "firebase/firestore";

import { db } from "../firebase";
import { ADMIN_EMAIL } from "./admin";
import { isPlatformAdmin } from "./officialLeagueGatekeeper";

const USER_PICK_CLEAR = {
  hasCompletedOfficialPicks: false,
  officialLeagueCompleted: false,
  officialLeaguePicksConfirmed: false,
  officialLeagueJoined: false,
  officialLeaguePickDate: null,
  officialLeagueCompletedAt: null,
  officialPicksCompletedAt: null,
  officialLeagueId: null,
};

export const CLEAR_ALL_PICKS_WARNING_MESSAGE =
  "WARNING\n\nThis will:\n\n• Remove every non-admin user from all leagues\n• Delete their league member records\n• Clear all league activity feeds\n• Reset official pick completion flags\n\nAdmin accounts are excluded and will remain in leagues.\n\nUsers will need to re-join leagues and complete picks again when live onboarding is enabled.\n\nType CLEAR PICKS to continue.";

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function isSkippedAdmin({
  email,
  userData,
}) {
  return isPlatformAdmin(
    { email },
    userData
  );
}

function isSkippedAdminEmail(
  email,
  usersByEmail
) {
  const normalized =
    normalizeEmail(email);

  if (
    normalized ===
    ADMIN_EMAIL.toLowerCase()
  ) {
    return true;
  }

  const userData =
    usersByEmail.get(
      normalized
    ) || null;

  return isSkippedAdmin({
    email: normalized,
    userData,
  });
}

async function commitBatchIfNeeded(
  batch,
  operationCount
) {
  if (operationCount === 0) {
    return {
      batch,
      operationCount: 0,
    };
  }

  await batch.commit();

  return {
    batch: writeBatch(db),
    operationCount: 0,
  };
}

export async function clearAllUserPicks() {
  const usersSnapshot =
    await getDocs(
      collection(db, "users")
    );

  const usersById = new Map();
  const usersByEmail = new Map();

  for (const userDoc of usersSnapshot.docs) {
    const userData =
      userDoc.data();

    usersById.set(
      userDoc.id,
      userData
    );

    const email =
      normalizeEmail(
        userData.email
      );

    if (email) {
      usersByEmail.set(
        email,
        userData
      );
    }
  }

  let leaguesProcessed = 0;
  let membersRemoved = 0;
  let membersSkipped = 0;
  let leagueMembershipsRemoved = 0;
  let activityItemsDeleted = 0;
  let usersCleared = 0;
  let usersSkipped = 0;

  const leaguesSnapshot =
    await getDocs(
      collection(db, "leagues")
    );

  for (const leagueDoc of leaguesSnapshot.docs) {
    leaguesProcessed += 1;

    const leagueData =
      leagueDoc.data();
    const currentMembers = Array.isArray(
      leagueData.members
    )
      ? leagueData.members
      : [];

    const keptMembers = [];
    let removedFromLeague = 0;

    for (const memberEmail of currentMembers) {
      if (
        isSkippedAdminEmail(
          memberEmail,
          usersByEmail
        )
      ) {
        keptMembers.push(
          memberEmail
        );
      } else {
        removedFromLeague += 1;
      }
    }

    const membersSnapshot =
      await getDocs(
        collection(
          db,
          "leagues",
          leagueDoc.id,
          "members"
        )
      );

    const activitySnapshot =
      await getDocs(
        collection(
          db,
          "leagues",
          leagueDoc.id,
          "activity"
        )
      );

    let batch = writeBatch(db);
    let batchCount = 0;

    if (
      removedFromLeague > 0 &&
      keptMembers.length !==
        currentMembers.length
    ) {
      batch.update(
        leagueDoc.ref,
        {
          members: keptMembers,
        }
      );
      batchCount += 1;
      leagueMembershipsRemoved +=
        removedFromLeague;
    }

    for (const memberDoc of membersSnapshot.docs) {
      const memberData =
        memberDoc.data();
      const userData =
        usersById.get(
          memberDoc.id
        ) || null;
      const email =
        memberData.email ||
        userData?.email ||
        null;

      if (
        isSkippedAdmin({
          email,
          userData,
        })
      ) {
        membersSkipped += 1;
        continue;
      }

      batch.delete(
        memberDoc.ref
      );
      batchCount += 1;
      membersRemoved += 1;

      if (batchCount >= 450) {
        ({
          batch,
          operationCount: batchCount,
        } = await commitBatchIfNeeded(
          batch,
          batchCount
        ));
      }
    }

    for (const activityDoc of activitySnapshot.docs) {
      batch.delete(
        activityDoc.ref
      );
      batchCount += 1;
      activityItemsDeleted += 1;

      if (batchCount >= 450) {
        ({
          batch,
          operationCount: batchCount,
        } = await commitBatchIfNeeded(
          batch,
          batchCount
        ));
      }
    }

    ({
      batch,
      operationCount: batchCount,
    } = await commitBatchIfNeeded(
      batch,
      batchCount
    ));
  }

  let userBatch = writeBatch(db);
  let userBatchCount = 0;

  for (const [
    uid,
    userData,
  ] of usersById.entries()) {
    if (
      isSkippedAdmin({
        email: userData.email,
        userData,
      })
    ) {
      usersSkipped += 1;
      continue;
    }

    userBatch.update(
      doc(db, "users", uid),
      USER_PICK_CLEAR
    );
    userBatchCount += 1;
    usersCleared += 1;

    if (userBatchCount >= 450) {
      ({
        batch: userBatch,
        operationCount: userBatchCount,
      } = await commitBatchIfNeeded(
        userBatch,
        userBatchCount
      ));
    }
  }

  ({
    batch: userBatch,
    operationCount: userBatchCount,
  } = await commitBatchIfNeeded(
    userBatch,
    userBatchCount
  ));

  console.log(
    "[CLEAR PICKS] complete",
    {
      leaguesProcessed,
      membersRemoved,
      membersSkipped,
      leagueMembershipsRemoved,
      activityItemsDeleted,
      usersCleared,
      usersSkipped,
    }
  );

  return {
    leaguesProcessed,
    membersRemoved,
    membersSkipped,
    leagueMembershipsRemoved,
    activityItemsDeleted,
    usersCleared,
    usersSkipped,
  };
}
