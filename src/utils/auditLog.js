import {
  addDoc,
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";

export async function writeAuditLog({
  action,
  adminEmail,
  adminUsername = null,
  targetType = null,
  targetId = null,
  targetLabel = null,
  reason = null,
  details = null,
  leagueId = null,
}) {
  try {
    await addDoc(
      collection(
        db,
        "moderationLogs"
      ),
      {
        action,
        admin: adminEmail,
        adminUsername,
        targetType,
        targetId,
        targetLabel,
        reason,
        details,
        leagueId,
        createdAt:
          serverTimestamp(),
      }
    );
  } catch (error) {
    console.error(
      "[AUDIT LOG] write failed",
      {
        code: error?.code,
        message: error?.message,
        action,
        targetType,
        targetId,
      }
    );
    throw error;
  }
}

export async function fetchAuditLogs(
  maxEntries = 200
) {
  const snapshot =
    await getDocs(
      query(
        collection(
          db,
          "moderationLogs"
        ),
        orderBy(
          "createdAt",
          "desc"
        ),
        limit(maxEntries)
      )
    );

  return snapshot.docs.map(
    (logDoc) => ({
      id: logDoc.id,
      ...logDoc.data(),
    })
  );
}

export function formatAuditLogEntry(
  entry
) {
  const date =
    entry.createdAt?.toDate?.() ||
    null;

  const dateLabel = date
    ? date.toLocaleString(
        "en-US",
        {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }
      )
    : "Unknown date";

  const adminLabel =
    entry.adminUsername ||
    entry.admin ||
    "Unknown Admin";

  const targetLabel =
    entry.targetLabel ||
    entry.targetId ||
    entry.leagueId ||
    "—";

  const actionLabel =
    formatActionLabel(
      entry.action
    );

  return {
    dateLabel,
    adminLabel,
    targetLabel,
    actionLabel,
    reason:
      entry.reason || null,
    details:
      entry.details || null,
    raw: entry,
  };
}

function formatActionLabel(
  action
) {
  const labels = {
    user_suspended:
      "Suspended User",
    user_restored:
      "Restored User",
    user_deleted:
      "Deleted User",
    user_promoted_owner:
      "Promoted to Owner",
    user_demoted_owner:
      "Removed Owner Status",
    username_change_required:
      "Required Username Change",
    league_suspended:
      "Suspended League",
    league_restored:
      "Restored League",
    league_deleted:
      "Deleted League",
    report_dismissed:
      "Dismissed Report",
    report_warned:
      "Warned User",
    report_suspended:
      "Suspended from Report",
  };

  return (
    labels[action] ||
    action ||
    "Unknown Action"
  );
}
