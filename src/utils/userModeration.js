import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
  serverTimestamp,
  arrayRemove,
} from "firebase/firestore";

import { db } from "../firebase";
import { isAdminUser } from "./admin";
import { writeAuditLog } from "./auditLog";
import {
  buildSubscriptionPatchForTier,
} from "./subscriptionDefaults";
import {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
} from "./subscriptionAnalytics";
import {
  getTierFromOwnerPlan,
} from "../config/subscriptionPlans";
import {
  isLeagueActive,
} from "./leagueNameUniqueness";
import {
  ACCOUNT_STATUS_ACTIVE,
  ACCOUNT_STATUS_BANNED,
  ACCOUNT_STATUS_SUSPENDED,
  getAccountType,
  isUserSuspended,
  SUSPENSION_DURATIONS,
} from "./userRoles";

export async function loadAllUsers() {
  const snapshot =
    await getDocs(
      collection(db, "users")
    );

  return snapshot.docs.map(
    (userDoc) => ({
      id: userDoc.id,
      ...userDoc.data(),
    })
  );
}

export async function loadAllLeagues() {
  const snapshot =
    await getDocs(
      collection(db, "leagues")
    );

  return snapshot.docs.map(
    (leagueDoc) => ({
      id: leagueDoc.id,
      ...leagueDoc.data(),
    })
  );
}

export function userMatchesSearch(
  user,
  term,
  leagues = []
) {
  const normalized =
    (term || "")
      .trim()
      .toLowerCase();

  if (!normalized) {
    return true;
  }

  const username = (
    user.username || ""
  ).toLowerCase();
  const email = (
    user.email || ""
  ).toLowerCase();
  const uid = (
    user.id || ""
  ).toLowerCase();

  if (
    username.includes(
      normalized
    ) ||
    email.includes(
      normalized
    ) ||
    uid.includes(normalized)
  ) {
    return true;
  }

  const ownedLeagues =
    leagues.filter(
      (league) =>
        league.ownerId ===
          user.id ||
        league.owner ===
          user.email
    );

  for (const league of ownedLeagues) {
    const leagueName = (
      league.leagueName || ""
    ).toLowerCase();

    if (
      leagueName.includes(
        normalized
      )
    ) {
      return true;
    }
  }

  const joinedLeagues =
    leagues.filter((league) =>
      league.members?.includes(
        user.email
      )
    );

  for (const league of joinedLeagues) {
    const leagueName = (
      league.leagueName || ""
    ).toLowerCase();

    if (
      leagueName.includes(
        normalized
      )
    ) {
      return true;
    }
  }

  return false;
}

export function filterUsers(
  users,
  filterId
) {
  if (
    !filterId ||
    filterId === "all"
  ) {
    return users;
  }

  if (filterId === "active") {
    return users.filter(
      (user) =>
        !isUserSuspended(user)
    );
  }

  if (filterId === "suspended") {
    return users.filter(
      (user) =>
        isUserSuspended(user)
    );
  }

  if (filterId === "owners") {
    return users.filter(
      (user) =>
        user.isLeagueOwner &&
        user.ownerStatus ===
          "Approved"
    );
  }

  if (filterId === "players") {
    return users.filter(
      (user) =>
        !user.isLeagueOwner ||
        user.ownerStatus !==
          "Approved"
    );
  }

  if (filterId === "recent") {
    return [...users].sort(
      (a, b) => {
        const aDate =
          a.createdAt?.toDate?.()
            ?.getTime?.() || 0;
        const bDate =
          b.createdAt?.toDate?.()
            ?.getTime?.() || 0;
        return bDate - aDate;
      }
    );
  }

  return users;
}

export async function loadUserProfile(
  userId,
  leagues = null
) {
  const userDoc =
    await getDoc(
      doc(db, "users", userId)
    );

  if (!userDoc.exists()) {
    throw new Error(
      "User not found."
    );
  }

  const user = {
    id: userDoc.id,
    ...userDoc.data(),
  };

  const allLeagues =
    leagues ||
    (await loadAllLeagues());

  const leaguesJoined =
    allLeagues.filter(
      (league) =>
        isLeagueActive(league) &&
        league.members?.includes(
          user.email
        )
    );

  const leaguesOwned =
    allLeagues.filter(
      (league) =>
        isLeagueActive(league) &&
        (league.ownerId ===
          user.id ||
          league.owner ===
            user.email)
    );

  const memberProfiles =
    await Promise.all(
      leaguesJoined.map(
        async (league) => {
          try {
            const memberDoc =
              await getDoc(
                doc(
                  db,
                  "leagues",
                  league.id,
                  "members",
                  user.id
                )
              );

            return {
              leagueId: league.id,
              leagueName:
                league.leagueName,
              member: memberDoc.exists()
                ? memberDoc.data()
                : null,
            };
          } catch {
            return {
              leagueId: league.id,
              leagueName:
                league.leagueName,
              member: null,
            };
          }
        }
      )
    );

  const totalPoints =
    memberProfiles.reduce(
      (sum, entry) =>
        sum +
        (entry.member
          ?.totalPoints || 0),
      0
    );

  const mvpAwards =
    memberProfiles.reduce(
      (sum, entry) =>
        sum +
        (entry.member
          ?.weeklyMvpCount || 0),
      0
    );

  let weeklyScores = [];

  try {
    const scoresSnapshot =
      await getDocs(
        query(
          collection(
            db,
            "weeklyScores"
          ),
          where(
            "userId",
            "==",
            user.id
          )
        )
      );

    weeklyScores =
      scoresSnapshot.docs.map(
        (scoreDoc) => ({
          id: scoreDoc.id,
          ...scoreDoc.data(),
        })
      );
  } catch (error) {
    console.error(error);
  }

  return {
    user,
    accountType: getAccountType(
      user
    ),
    leaguesJoined,
    leaguesOwned,
    memberProfiles,
    totalPoints,
    mvpAwards,
    weeklyScores,
  };
}

function getSuspensionExpiry(
  durationId
) {
  const duration =
    SUSPENSION_DURATIONS.find(
      (item) =>
        item.id === durationId
    );

  if (
    !duration ||
    duration.hours == null
  ) {
    return null;
  }

  const expiresAt = new Date();
  expiresAt.setHours(
    expiresAt.getHours() +
      duration.hours
  );
  return expiresAt;
}

export async function suspendUser({
  userId,
  reason,
  durationId,
  adminEmail,
  adminUsername,
  ban = false,
}) {
  const profile =
    await loadUserProfile(
      userId
    );
  const { user } = profile;

  if (isAdminUser(user)) {
    throw new Error(
      "Cannot suspend a super admin account."
    );
  }

  const expiresAt =
    getSuspensionExpiry(
      durationId
    );

  await updateDoc(
    doc(db, "users", userId),
    {
      accountStatus: ban
        ? ACCOUNT_STATUS_BANNED
        : ACCOUNT_STATUS_SUSPENDED,
      suspendedAt:
        serverTimestamp(),
      suspendedBy: adminEmail,
      suspensionReason: reason,
      suspensionDuration:
        durationId,
      suspensionExpiresAt:
        expiresAt,
    }
  );

  await writeAuditLog({
    action: "user_suspended",
    adminEmail,
    adminUsername,
    targetType: "user",
    targetId: userId,
    targetLabel:
      user.username ||
      user.email,
    reason,
    details: {
      durationId,
      ban,
    },
  });
}

export async function restoreUser({
  userId,
  adminEmail,
  adminUsername,
}) {
  const profile =
    await loadUserProfile(
      userId
    );

  await updateDoc(
    doc(db, "users", userId),
    {
      accountStatus:
        ACCOUNT_STATUS_ACTIVE,
      suspendedAt: null,
      suspendedBy: null,
      suspensionReason: null,
      suspensionDuration: null,
      suspensionExpiresAt: null,
    }
  );

  await writeAuditLog({
    action: "user_restored",
    adminEmail,
    adminUsername,
    targetType: "user",
    targetId: userId,
    targetLabel:
      profile.user.username ||
      profile.user.email,
  });
}

export async function promoteToOwner({
  userId,
  ownerPlan = "Basic",
  adminEmail,
  adminUsername,
}) {
  const profile =
    await loadUserProfile(
      userId
    );

  await updateDoc(
    doc(db, "users", userId),
    buildSubscriptionPatchForTier(
      getTierFromOwnerPlan(ownerPlan)
    )
  );

  await trackSubscriptionEvent(
    SUBSCRIPTION_ANALYTICS_EVENTS.SUBSCRIPTION_STARTED,
    {
      uid: userId,
      subscriptionTier:
        getTierFromOwnerPlan(
          ownerPlan
        ),
    }
  );

  await writeAuditLog({
    action: "user_promoted_owner",
    adminEmail,
    adminUsername,
    targetType: "user",
    targetId: userId,
    targetLabel:
      profile.user.username ||
      profile.user.email,
    details: { ownerPlan },
  });
}

export async function demoteFromOwner({
  userId,
  adminEmail,
  adminUsername,
}) {
  const profile =
    await loadUserProfile(
      userId
    );

  await updateDoc(
    doc(db, "users", userId),
    buildSubscriptionPatchForTier("free")
  );

  await writeAuditLog({
    action: "user_demoted_owner",
    adminEmail,
    adminUsername,
    targetType: "user",
    targetId: userId,
    targetLabel:
      profile.user.username ||
      profile.user.email,
  });
}

export async function requireUsernameChange({
  userId,
  adminEmail,
  adminUsername,
  reason,
}) {
  const profile =
    await loadUserProfile(
      userId
    );

  await updateDoc(
    doc(db, "users", userId),
    {
      requiresUsernameChange: true,
      usernameChangeReason:
        reason ||
        "Admin requested username change.",
    }
  );

  await writeAuditLog({
    action:
      "username_change_required",
    adminEmail,
    adminUsername,
    targetType: "user",
    targetId: userId,
    targetLabel:
      profile.user.username ||
      profile.user.email,
    reason,
  });
}

export async function deleteUserAccount({
  userId,
  adminEmail,
  adminUsername,
}) {
  const profile =
    await loadUserProfile(
      userId
    );
  const { user } = profile;

  if (isAdminUser(user)) {
    throw new Error(
      "Cannot delete a super admin account."
    );
  }

  const leagues =
    await loadAllLeagues();

  for (const league of leagues) {
    const isMember =
      league.members?.includes(
        user.email
      );
    const isOwner =
      league.ownerId ===
        user.id ||
      league.owner ===
        user.email;

    if (!isMember && !isOwner) {
      continue;
    }

    if (isMember) {
      try {
        await updateDoc(
          doc(
            db,
            "leagues",
            league.id
          ),
          {
            members:
              arrayRemove(
                user.email
              ),
          }
        );
      } catch (error) {
        console.error(error);
      }
    }

    try {
      await deleteDoc(
        doc(
          db,
          "leagues",
          league.id,
          "members",
          userId
        )
      );
    } catch (error) {
      console.error(error);
    }
  }

  try {
    const scoresSnapshot =
      await getDocs(
        query(
          collection(
            db,
            "weeklyScores"
          ),
          where(
            "userId",
            "==",
            userId
          )
        )
      );

    await Promise.all(
      scoresSnapshot.docs.map(
        (scoreDoc) =>
          deleteDoc(scoreDoc.ref)
      )
    );
  } catch (error) {
    console.error(error);
  }

  await deleteDoc(
    doc(db, "users", userId)
  );

  await writeAuditLog({
    action: "user_deleted",
    adminEmail,
    adminUsername,
    targetType: "user",
    targetId: userId,
    targetLabel:
      user.username ||
      user.email,
  });
}

export async function loadPlatformStats() {
  const [
    users,
    leagues,
    applicationsSnapshot,
    reportsSnapshot,
  ] =
    await Promise.all([
      loadAllUsers(),
      loadAllLeagues(),
      getDocs(
        query(
          collection(
            db,
            "ownerApplications"
          ),
          where(
            "status",
            "==",
            "Pending"
          )
        )
      ),
      getDocs(
        collectionGroup(
          db,
          "reports"
        )
      ),
    ]);

  const activeLeagues =
    leagues.filter(
      isLeagueActive
    );
  const publicLeagues =
    activeLeagues.filter(
      (league) =>
        league.isPublic === true
    );
  const owners = users.filter(
    (user) =>
      user.isLeagueOwner &&
      user.ownerStatus ===
        "Approved"
  );
  const suspendedUsers =
    users.filter(isUserSuspended);
  const pendingReports =
    reportsSnapshot.docs.filter(
      (reportDoc) => {
        const status =
          reportDoc.data().status ||
          "open";
        return status === "open";
      }
    );

  return {
    totalUsers: users.length,
    totalOwners: owners.length,
    totalLeagues: leagues.length,
    activeLeagues:
      activeLeagues.length,
    publicLeagues:
      publicLeagues.length,
    pendingOwnerApplications:
      applicationsSnapshot.size,
    suspendedUsers:
      suspendedUsers.length,
    reportedUsers:
      pendingReports.length,
    totalRevenue: 0,
  };
}
