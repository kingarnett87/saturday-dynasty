import { APP_CONFIG } from "../config/appConfig";
import {
  getSubscriptionPlan,
  getTierFromOwnerPlan,
  getTierLimits,
  SUBSCRIPTION_TIERS,
} from "../config/subscriptionPlans";
import { isAdminUser } from "./admin";
import {
  getCachedSystemMode,
  isBetaMode,
} from "./systemMode";

const BETA_LEAGUE_LIMIT = 999;
const BETA_MEMBER_LIMIT = 999;

export function isAppBetaMode() {
  if (APP_CONFIG.BETA_MODE === false) {
    return false;
  }

  return isBetaMode(
    getCachedSystemMode()
  );
}

export function shouldEnforceSubscriptions() {
  return !isAppBetaMode();
}

export function shouldShowPaywalls() {
  return shouldEnforceSubscriptions();
}

export function isSquareCheckoutEnabled() {
  return (
    shouldEnforceSubscriptions() &&
    APP_CONFIG.SQUARE_ENABLED === true
  );
}

export function isBetaTester(user) {
  return (
    isAppBetaMode() ||
    user?.subscriptionStatus ===
      "beta"
  );
}

export function resolveSubscriptionTier(
  user
) {
  if (user?.subscriptionTier) {
    return user.subscriptionTier;
  }

  return getTierFromOwnerPlan(
    user?.ownerPlan
  );
}

export function getEffectiveLeagueLimit(
  user
) {
  if (isAdminUser(user)) {
    return 999999;
  }

  if (isAppBetaMode()) {
    return BETA_LEAGUE_LIMIT;
  }

  if (
    user?.leagueLimit != null &&
    Number.isFinite(
      Number(user.leagueLimit)
    )
  ) {
    return Number(
      user.leagueLimit
    );
  }

  const tier =
    resolveSubscriptionTier(user);

  return getSubscriptionPlan(tier)
    .leagueLimit;
}

export function getEffectiveMemberLimit(
  user
) {
  if (isAdminUser(user)) {
    return 999999;
  }

  if (isAppBetaMode()) {
    return BETA_MEMBER_LIMIT;
  }

  if (
    user?.memberLimit != null &&
    Number.isFinite(
      Number(user.memberLimit)
    )
  ) {
    return Number(
      user.memberLimit
    );
  }

  const tier =
    resolveSubscriptionTier(user);

  return getSubscriptionPlan(tier)
    .memberLimit;
}

export function parseSubscriptionEndDate(
  user
) {
  const endDate =
    user?.subscriptionRenewalDate ??
    user?.subscriptionEndDate ??
    user?.subscriptionEnd;

  if (!endDate) {
    return null;
  }

  if (
    typeof endDate.toDate ===
    "function"
  ) {
    return endDate.toDate();
  }

  if (endDate instanceof Date) {
    return endDate;
  }

  const parsed = new Date(endDate);

  return Number.isNaN(
    parsed.getTime()
  )
    ? null
    : parsed;
}

function hasPaidOwnerTier(user) {
  const tier =
    resolveSubscriptionTier(user);

  return (
    tier !== SUBSCRIPTION_TIERS.FREE
  );
}

export function hasActiveOwnerSubscription(
  user
) {
  if (isAdminUser(user)) {
    return true;
  }

  if (isAppBetaMode()) {
    return true;
  }

  const status =
    user?.subscriptionStatus;

  if (
    status === "active" ||
    status === "beta" ||
    status === "past_due"
  ) {
    return hasPaidOwnerTier(user);
  }

  if (status === "cancelled") {
    const endDate =
      parseSubscriptionEndDate(
        user
      );

    if (
      endDate &&
      endDate > new Date()
    ) {
      return hasPaidOwnerTier(user);
    }

    return false;
  }

  return (
    user?.ownerStatus ===
      "Approved" &&
    user?.isLeagueOwner === true &&
    user?.ownerPlan !== "None"
  );
}

export function getSubscriptionManagementState(
  user
) {
  if (!user) {
    return "free";
  }

  const tier =
    resolveSubscriptionTier(user);

  if (
    tier === SUBSCRIPTION_TIERS.FREE
  ) {
    return "free";
  }

  const status =
    user?.subscriptionStatus;

  if (status === "cancelled") {
    return "cancelled";
  }

  if (status === "past_due") {
    return "past_due";
  }

  if (status === "active") {
    return "active";
  }

  return "free";
}

export function canCreateLeague(
  user,
  leaguesCreated = 0
) {
  if (isAdminUser(user)) {
    return true;
  }

  if (isAppBetaMode()) {
    return true;
  }

  if (
    !hasActiveOwnerSubscription(
      user
    )
  ) {
    return false;
  }

  const leagueLimit =
    getEffectiveLeagueLimit(user);

  return (
    leaguesCreated < leagueLimit
  );
}

export function canJoinLeague() {
  return true;
}

export function getEffectivePlanLimits(
  user
) {
  if (
    isAdminUser(user) ||
    isAppBetaMode()
  ) {
    return {
      maxLeagues:
        getEffectiveLeagueLimit(
          user
        ),
      maxMembers:
        getEffectiveMemberLimit(
          user
        ),
      canSendEmailInvites: true,
      canSendTextInvites: true,
      canCopyInviteLink: true,
      canNativeShare: true,
      canCreatePublicLeague: true,
      customLeagueLogo: true,
      leagueChat: true,
      advancedStatistics: true,
      weeklyReports: true,
      featuredChallengeLeague: true,
      prioritySupport: true,
    };
  }

  const tier =
    resolveSubscriptionTier(user);

  return getTierLimits(tier);
}

export function canCreatePublicLeague(
  user
) {
  if (
    isAdminUser(user) ||
    isAppBetaMode()
  ) {
    return true;
  }

  return getEffectivePlanLimits(
    user
  ).canCreatePublicLeague;
}

export function canSendEmailInvite(
  user
) {
  if (
    isAdminUser(user) ||
    isAppBetaMode()
  ) {
    return true;
  }

  return getEffectivePlanLimits(
    user
  ).canSendEmailInvites;
}

export function canSendTextInvite(
  user
) {
  if (
    isAdminUser(user) ||
    isAppBetaMode()
  ) {
    return true;
  }

  return getEffectivePlanLimits(
    user
  ).canSendTextInvites;
}

export function canCopyInviteLink(
  user
) {
  if (
    isAdminUser(user) ||
    isAppBetaMode()
  ) {
    return true;
  }

  return getEffectivePlanLimits(
    user
  ).canCopyInviteLink;
}

export function canNativeShareInvite(
  user
) {
  if (
    isAdminUser(user) ||
    isAppBetaMode()
  ) {
    return true;
  }

  return getEffectivePlanLimits(
    user
  ).canNativeShare;
}

export function getInviteFeatureAccess(
  user
) {
  const limits =
    getEffectivePlanLimits(user);

  return {
    canCopyCode: hasActiveOwnerSubscription(
      user
    ) ||
      isAdminUser(user) ||
      isAppBetaMode(),
    canCopyMessage: hasActiveOwnerSubscription(
      user
    ) ||
      isAdminUser(user) ||
      isAppBetaMode(),
    canCopyInviteLink:
      limits.canCopyInviteLink,
    canNativeShare:
      limits.canNativeShare,
    canSendEmailInvites:
      limits.canSendEmailInvites,
    canSendTextInvites:
      limits.canSendTextInvites,
  };
}

export function canRequestUsernameChange(
  user
) {
  if (!user) {
    return false;
  }

  if (
    isAdminUser(user) ||
    isAppBetaMode()
  ) {
    return true;
  }

  return hasActiveOwnerSubscription(
    user
  );
}

export function getFoundingOwnerPriceLabel(
  user
) {
  if (user?.foundingOwner) {
    return "$5/year for life";
  }

  return null;
}
