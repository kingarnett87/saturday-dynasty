import {
  collectionGroup,
  doc,
  getDocs,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";
import { writeAuditLog } from "./auditLog";
import {
  suspendUser,
} from "./userModeration";

export const REPORT_STATUS_OPEN =
  "open";

export const REPORT_STATUS_DISMISSED =
  "dismissed";

export const REPORT_STATUS_WARNED =
  "warned";

export const REPORT_STATUS_ACTIONED =
  "actioned";

export async function loadAllReports() {
  const snapshot =
    await getDocs(
      collectionGroup(
        db,
        "reports"
      )
    );

  return snapshot.docs
    .map((reportDoc) => {
      const leagueRef =
        reportDoc.ref.parent
          .parent;

      return {
        id: reportDoc.id,
        leagueId: leagueRef?.id || null,
        ...reportDoc.data(),
      };
    })
    .sort((a, b) => {
      const aTime =
        a.createdAt?.toDate?.()
          ?.getTime?.() || 0;
      const bTime =
        b.createdAt?.toDate?.()
          ?.getTime?.() || 0;
      return bTime - aTime;
    });
}

export function filterReports(
  reports,
  filterId
) {
  if (
    !filterId ||
    filterId === "all"
  ) {
    return reports;
  }

  return reports.filter(
    (report) =>
      (report.status ||
        REPORT_STATUS_OPEN) ===
      filterId
  );
}

export async function dismissReport({
  leagueId,
  reportId,
  adminEmail,
  adminUsername,
  notes = "",
}) {
  await updateDoc(
    doc(
      db,
      "leagues",
      leagueId,
      "reports",
      reportId
    ),
    {
      status:
        REPORT_STATUS_DISMISSED,
      reviewedBy: adminEmail,
      reviewedAt:
        serverTimestamp(),
      adminNotes: notes,
    }
  );

  await writeAuditLog({
    action: "report_dismissed",
    adminEmail,
    adminUsername,
    targetType: "report",
    targetId: reportId,
    targetLabel: reportId,
    leagueId,
    reason: notes,
  });
}

export async function warnFromReport({
  leagueId,
  reportId,
  targetUserId,
  adminEmail,
  adminUsername,
  notes = "",
}) {
  await updateDoc(
    doc(
      db,
      "leagues",
      leagueId,
      "reports",
      reportId
    ),
    {
      status:
        REPORT_STATUS_WARNED,
      reviewedBy: adminEmail,
      reviewedAt:
        serverTimestamp(),
      adminNotes: notes,
    }
  );

  await writeAuditLog({
    action: "report_warned",
    adminEmail,
    adminUsername,
    targetType: "report",
    targetId: reportId,
    targetLabel: targetUserId,
    leagueId,
    reason: notes,
  });
}

export async function suspendFromReport({
  leagueId,
  reportId,
  targetUserId,
  reason,
  durationId,
  adminEmail,
  adminUsername,
}) {
  await suspendUser({
    userId: targetUserId,
    reason,
    durationId,
    adminEmail,
    adminUsername,
  });

  await updateDoc(
    doc(
      db,
      "leagues",
      leagueId,
      "reports",
      reportId
    ),
    {
      status:
        REPORT_STATUS_ACTIONED,
      reviewedBy: adminEmail,
      reviewedAt:
        serverTimestamp(),
      adminNotes: reason,
    }
  );

  await writeAuditLog({
    action: "report_suspended",
    adminEmail,
    adminUsername,
    targetType: "report",
    targetId: reportId,
    targetLabel: targetUserId,
    leagueId,
    reason,
  });
}
