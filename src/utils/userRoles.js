import { isAdminUser } from "./admin";

export const ACCOUNT_STATUS_ACTIVE =
  "Active";

export const ACCOUNT_STATUS_SUSPENDED =
  "Suspended";

export const ACCOUNT_STATUS_BANNED =
  "Banned";

export const ACCOUNT_TYPE_SUPER_ADMIN =
  "super_admin";

export const ACCOUNT_TYPE_OWNER =
  "owner";

export const ACCOUNT_TYPE_PLAYER =
  "player";

export const SUSPENSION_DURATIONS = [
  {
    id: "24h",
    label: "24 Hours",
    hours: 24,
  },
  {
    id: "7d",
    label: "7 Days",
    hours: 168,
  },
  {
    id: "30d",
    label: "30 Days",
    hours: 720,
  },
  {
    id: "permanent",
    label: "Permanent",
    hours: null,
  },
];

export const SUSPENSION_REASONS = [
  "Offensive Username",
  "Cheating",
  "Duplicate Accounts",
  "Harassment",
  "Other",
];

export function getAccountType(
  user,
  authUser = null
) {
  if (
    isAdminUser(
      authUser || user
    )
  ) {
    return ACCOUNT_TYPE_SUPER_ADMIN;
  }

  if (
    user?.isLeagueOwner &&
    user?.ownerStatus ===
      "Approved"
  ) {
    return ACCOUNT_TYPE_OWNER;
  }

  return ACCOUNT_TYPE_PLAYER;
}

export function getAccountTypeLabel(
  accountType
) {
  if (
    accountType ===
    ACCOUNT_TYPE_SUPER_ADMIN
  ) {
    return "🛡 Super Admin";
  }

  if (
    accountType ===
    ACCOUNT_TYPE_OWNER
  ) {
    return "👑 League Owner";
  }

  return "🎮 Player";
}

export function isUserSuspended(
  user
) {
  if (!user) {
    return false;
  }

  const status =
    user.accountStatus ||
    ACCOUNT_STATUS_ACTIVE;

  if (
    status !==
      ACCOUNT_STATUS_SUSPENDED &&
    status !== ACCOUNT_STATUS_BANNED
  ) {
    return false;
  }

  if (user.suspensionExpiresAt) {
    const expiresAt =
      user.suspensionExpiresAt
        ?.toDate?.() ||
      new Date(
        user.suspensionExpiresAt
      );

    if (
      !Number.isNaN(
        expiresAt.getTime()
      ) &&
      expiresAt < new Date()
    ) {
      return false;
    }
  }

  return true;
}

export function getAccountStatusLabel(
  user
) {
  if (isUserSuspended(user)) {
    if (
      user.accountStatus ===
      ACCOUNT_STATUS_BANNED
    ) {
      return "🚫 Banned";
    }

    return "🚫 Suspended";
  }

  return "✅ Active";
}
