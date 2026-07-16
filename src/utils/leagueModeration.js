import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  isSeasonLongLeague,
} from "./leagueTypes";

export const LEAGUE_STATUS_ACTIVE =
  "active";

export const LEAGUE_STATUS_SUSPENDED =
  "suspended";

export const LEAGUE_STATUS_DELETED =
  "deleted";

export function getLeagueModerationStatus(
  league
) {
  const status =
    league?.status;

  if (status === LEAGUE_STATUS_DELETED) {
    return LEAGUE_STATUS_DELETED;
  }

  if (
    status === LEAGUE_STATUS_SUSPENDED
  ) {
    return LEAGUE_STATUS_SUSPENDED;
  }

  return LEAGUE_STATUS_ACTIVE;
}

export function isLeagueSuspended(
  league
) {
  return (
    getLeagueModerationStatus(
      league
    ) === LEAGUE_STATUS_SUSPENDED
  );
}

export function formatLeagueTypeLabel(
  league
) {
  if (isSeasonLongLeague(league)) {
    return "Big Challenge";
  }

  return "Standard";
}

export function formatLeagueCreatedDate(
  createdAt
) {
  if (!createdAt) {
    return "—";
  }

  const date =
    createdAt?.toDate?.() ||
    new Date(createdAt);

  if (
    Number.isNaN(date.getTime())
  ) {
    return "—";
  }

  return date.toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "short",
      day: "numeric",
    }
  );
}

export async function fetchOwnerUsername(
  league
) {
  if (league?.ownerId) {
    try {
      const userDoc = await getDoc(
        doc(
          db,
          "users",
          league.ownerId
        )
      );

      if (userDoc.exists()) {
        const username =
          userDoc.data().username;

        if (username) {
          return username;
        }
      }
    } catch (error) {
      console.error(error);
    }
  }

  if (league?.owner) {
    try {
      const usersSnapshot =
        await getDocs(
          query(
            collection(
              db,
              "users"
            ),
            where(
              "email",
              "==",
              league.owner
            )
          )
        );

      if (!usersSnapshot.empty) {
        const username =
          usersSnapshot.docs[0].data()
            .username;

        if (username) {
          return username;
        }
      }
    } catch (error) {
      console.error(error);
    }
  }

  return (
    league?.owner?.split("@")[0] ||
    "Unknown"
  );
}

export async function logModerationAction(
  payload
) {
  try {
    await addDoc(
      collection(
        db,
        "moderationLogs"
      ),
      {
        ...payload,
        createdAt:
          serverTimestamp(),
      }
    );
  } catch (error) {
    console.error(
      "[Moderation] Failed to write moderationLogs:",
      {
        code: error?.code,
        message: error?.message,
        payload,
      }
    );
  }
}

function formatModerationError(
  step,
  error
) {
  const code =
    error?.code || "unknown";
  const message =
    error?.message ||
    "Unknown error";

  return `${step} failed (${code}): ${message}`;
}

export async function suspendLeague(
  leagueId,
  adminEmail
) {
  try {
    await updateDoc(
      doc(db, "leagues", leagueId),
      {
        status:
          LEAGUE_STATUS_SUSPENDED,
        suspendedAt:
          serverTimestamp(),
        suspendedBy: adminEmail,
      }
    );
  } catch (error) {
    throw new Error(
      formatModerationError(
        "Suspend league",
        error
      )
    );
  }

  await logModerationAction({
    action: "league_suspended",
    leagueId,
    admin: adminEmail,
    targetType: "league",
    targetId: leagueId,
    targetLabel: leagueId,
  });
}

export async function restoreLeague(
  leagueId,
  adminEmail
) {
  try {
    await updateDoc(
      doc(db, "leagues", leagueId),
      {
        status:
          LEAGUE_STATUS_ACTIVE,
        suspendedAt: null,
        suspendedBy: null,
      }
    );
  } catch (error) {
    throw new Error(
      formatModerationError(
        "Restore league",
        error
      )
    );
  }

  await logModerationAction({
    action: "league_restored",
    leagueId,
    admin: adminEmail,
  });
}

async function deleteLeagueSubcollection(
  leagueId,
  subcollectionName
) {
  const result = {
    deleted: 0,
    failed: 0,
    error: null,
  };

  try {
    const snapshot =
      await getDocs(
        collection(
          db,
          "leagues",
          leagueId,
          subcollectionName
        )
      );

    for (const itemDoc of snapshot.docs) {
      try {
        await deleteDoc(itemDoc.ref);
        result.deleted += 1;
      } catch (error) {
        result.failed += 1;

        if (!result.error) {
          result.error = error;
        }

        console.error(
          `[DELETE LEAGUE] Failed to delete ${subcollectionName}/${itemDoc.id}:`,
          error
        );
      }
    }
  } catch (error) {
    result.error = error;

    console.error(
      `[DELETE LEAGUE] Failed to read ${subcollectionName}:`,
      error
    );
  }

  return result;
}

async function deleteLeagueWeeklyScores(
  leagueId
) {
  const result = {
    deleted: 0,
    failed: 0,
    error: null,
  };

  try {
    const weeklyScoresSnapshot =
      await getDocs(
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

    for (const scoreDoc of weeklyScoresSnapshot.docs) {
      try {
        await deleteDoc(scoreDoc.ref);
        result.deleted += 1;
      } catch (error) {
        result.failed += 1;

        if (!result.error) {
          result.error = error;
        }

        console.error(
          `[DELETE LEAGUE] Failed to delete weeklyScores/${scoreDoc.id}:`,
          error
        );
      }
    }
  } catch (error) {
    result.error = error;

    console.error(
      "[DELETE LEAGUE] Failed to read weeklyScores:",
      error
    );
  }

  return result;
}

export async function permanentlyDeleteLeague(
  league,
  adminEmail
) {
  const leagueId = league.id;
  const leagueName =
    league.leagueName ||
    league.name ||
    "Unknown League";

  const counts = {
    membersDeleted: 0,
    activityDeleted: 0,
    announcementsDeleted: 0,
    weeklyMVPsDeleted: 0,
    recordsDeleted: 0,
    reportsDeleted: 0,
    weeklyScoresDeleted: 0,
  };

  const failedCollections = [];

  const subcollections = [
    {
      key: "membersDeleted",
      name: "members",
    },
    {
      key: "activityDeleted",
      name: "activity",
    },
    {
      key: "announcementsDeleted",
      name: "announcements",
    },
    {
      key: "weeklyMVPsDeleted",
      name: "weeklyMVPs",
    },
    {
      key: "recordsDeleted",
      name: "records",
    },
    {
      key: "reportsDeleted",
      name: "reports",
    },
  ];

  for (const {
    key,
    name,
  } of subcollections) {
    const result =
      await deleteLeagueSubcollection(
        leagueId,
        name
      );

    counts[key] = result.deleted;

    if (
      result.error ||
      result.failed > 0
    ) {
      failedCollections.push(name);
    }
  }

  const weeklyScoresResult =
    await deleteLeagueWeeklyScores(
      leagueId
    );

  counts.weeklyScoresDeleted =
    weeklyScoresResult.deleted;

  if (
    weeklyScoresResult.error ||
    weeklyScoresResult.failed > 0
  ) {
    failedCollections.push(
      "weeklyScores"
    );
  }

  console.log("[DELETE LEAGUE]", {
    leagueId,
    leagueName,
    ...counts,
    failedCollections,
  });

  let leagueDeleted = false;
  let leagueDeleteError = null;

  try {
    await deleteDoc(
      doc(db, "leagues", leagueId)
    );
    leagueDeleted = true;
  } catch (error) {
    leagueDeleteError = error;

    console.error(
      "[DELETE LEAGUE] Failed to delete league document:",
      error
    );
  }

  if (leagueDeleted) {
    await logModerationAction({
      action: "league_deleted",
      leagueId,
      leagueName,
      admin: adminEmail,
      deletedAt:
        serverTimestamp(),
      counts,
      failedCollections,
    });
  }

  if (!leagueDeleted) {
    throw new Error(
      formatModerationError(
        "Delete league document",
        leagueDeleteError
      )
    );
  }

  if (failedCollections.length > 0) {
    return {
      success: true,
      partial: true,
      counts,
      failedCollections,
      message:
        `League deletion completed with warnings. Failed collections: ${failedCollections.join(", ")}`,
    };
  }

  return {
    success: true,
    partial: false,
    counts,
    failedCollections: [],
    message:
      "League and all related data permanently deleted.",
  };
}

export async function saveAdminNotes(
  leagueId,
  adminNotes
) {
  try {
    await updateDoc(
      doc(db, "leagues", leagueId),
      {
        adminNotes,
      }
    );
  } catch (error) {
    throw new Error(
      formatModerationError(
        "Save admin notes",
        error
      )
    );
  }
}

export function leagueMatchesSearch(
  league,
  ownerUsername,
  searchTerm
) {
  const term = searchTerm
    .trim()
    .toLowerCase();

  if (!term) {
    return true;
  }

  const fields = [
    league.leagueName,
    league.name,
    league.owner,
    ownerUsername,
    league.leagueCode,
  ]
    .filter(Boolean)
    .map((value) =>
      String(value).toLowerCase()
    );

  return fields.some((value) =>
    value.includes(term)
  );
}
