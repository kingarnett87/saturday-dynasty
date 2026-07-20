export const OWNER_PLANS = {
  NONE: "None",
  BASIC: "Basic",
  PREMIUM: "Premium",
  PRO: "Pro",
  ELITE: "Elite",
};

export {
  ADMIN_EMAIL,
  isAdminUser,
} from "./admin";

import { isAdminUser } from "./admin";
import {
  getTierLimits,
  SUBSCRIPTION_PLANS,
} from "../config/subscriptionPlans";
import {
  canCreateLeague as canCreateLeagueBySubscription,
  canCreatePublicLeague as canCreatePublicLeagueBySubscription,
  canSendEmailInvite as canSendEmailInviteBySubscription,
  canSendTextInvite as canSendTextInviteBySubscription,
  canCopyInviteLink as canCopyInviteLinkBySubscription,
  canNativeShareInvite as canNativeShareInviteBySubscription,
  getEffectivePlanLimits,
  getInviteFeatureAccess,
  hasActiveOwnerSubscription,
  isAppBetaMode,
} from "./subscriptionAccess";
import {
  resolveOwnerPlanFromInput,
} from "./ownerApplicationPricing";

const PLAN_RANK = {
  None: 0,
  Basic: 1,
  Premium: 2,
  Pro: 3,
  Elite: 4,
};

const PLAN_CONFIG = {
  Basic: getTierLimits("basic"),
  Premium: getTierLimits("premium"),
  Pro: getTierLimits("pro"),
  Elite: getTierLimits("elite"),
};

const DEFAULT_LIMITS = {
  maxLeagues: 0,
  maxMembers: 0,
  canSendEmailInvites: false,
  canSendTextInvites: false,
  canCreatePublicLeague: false,
  customLeagueLogo: false,
  leagueChat: false,
  advancedStatistics: false,
  weeklyReports: false,
  featuredChallengeLeague: false,
  prioritySupport: false,
};

export function getPlanLimits(plan) {
  if (plan === "None") {
    return {
      ...DEFAULT_LIMITS,
      maxLeagues:
        SUBSCRIPTION_PLANS.free
          .leagueLimit,
      maxMembers:
        SUBSCRIPTION_PLANS.free
          .memberLimit,
    };
  }

  return (
    PLAN_CONFIG[plan] ?? DEFAULT_LIMITS
  );
}

export function getOwnerPlanFromApplication(applicationType) {
  if (PLAN_CONFIG[applicationType]) {
    return applicationType;
  }

  if (applicationType === "Paid") {
    return OWNER_PLANS.PREMIUM;
  }

  if (applicationType === "Free") {
    return OWNER_PLANS.BASIC;
  }

  return OWNER_PLANS.NONE;
}

export function canUpgradeToPlan(
  currentPlan,
  requestedPlan
) {
  const currentRank =
    PLAN_RANK[
      resolveOwnerPlanFromInput(
        currentPlan
      )
    ] ?? 0;
  const requestedRank =
    PLAN_RANK[
      resolveOwnerPlanFromInput(
        requestedPlan
      )
    ] ?? 0;

  return (
    requestedRank > currentRank
  );
}

export function getUpgradeablePlans(
  currentPlan
) {
  const currentRank =
    PLAN_RANK[
      resolveOwnerPlanFromInput(
        currentPlan
      )
    ] ?? 0;

  return Object.entries(
    PLAN_RANK
  )
    .filter(
      ([plan, rank]) =>
        rank > currentRank &&
        plan !== "None"
    )
    .map(([plan]) => plan);
}

export function canCreateBigChallengeLeague(
  user,
  existingBigChallengeCount
) {
  if (
    isAdminUser(user) ||
    isAppBetaMode()
  ) {
    return true;
  }

  if (user?.ownerPlan !== "Elite") {
    return true;
  }

  return (
    existingBigChallengeCount < 1
  );
}

export function canCreateLeague(
  user,
  leaguesCreated = 0
) {
  return canCreateLeagueBySubscription(
    user,
    leaguesCreated
  );
}

export function canCreatePublicLeague(user) {
  return canCreatePublicLeagueBySubscription(
    user
  );
}

export function canSendEmailInvite(user) {
  return canSendEmailInviteBySubscription(
    user
  );
}

export function canSendTextInvite(user) {
  return canSendTextInviteBySubscription(
    user
  );
}

export function canCopyInviteLink(user) {
  return canCopyInviteLinkBySubscription(
    user
  );
}

export function canNativeShareInvite(user) {
  return canNativeShareInviteBySubscription(
    user
  );
}

export {
  getInviteFeatureAccess,
  getEffectivePlanLimits,
  hasActiveOwnerSubscription,
  isAppBetaMode,
  shouldShowPaywalls,
} from "./subscriptionAccess";

export function isApprovedOwner(user) {
  if (isAdminUser(user)) {
    return true;
  }

  if (isAppBetaMode()) {
    return true;
  }

  return hasActiveOwnerSubscription(
    user
  );
}
