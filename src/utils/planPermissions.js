export const OWNER_PLANS = {
  NONE: "None",
  BASIC: "Basic",
  PREMIUM: "Premium",
  PRO: "Pro",
  ELITE: "Elite",
};

const ADMIN_EMAIL = "kingarnett87@gmail.com";

const PLAN_RANK = {
  None: 0,
  Basic: 1,
  Premium: 2,
  Pro: 3,
  Elite: 4,
};

const PLAN_CONFIG = {
  Basic: {
    maxLeagues: 1,
    maxMembers: 10,
    canSendEmailInvites: false,
    canSendTextInvites: false,
    canCreatePublicLeague: false,
  },
  Premium: {
    maxLeagues: 5,
    maxMembers: 20,
    canSendEmailInvites: false,
    canSendTextInvites: false,
    canCreatePublicLeague: false,
  },
  Pro: {
    maxLeagues: 15,
    maxMembers: 50,
    canSendEmailInvites: false,
    canSendTextInvites: false,
    canCreatePublicLeague: false,
  },
  Elite: {
    maxLeagues: 999999,
    maxMembers: 999999,
    canSendEmailInvites: true,
    canSendTextInvites: true,
    canCreatePublicLeague: true,
  },
};

const DEFAULT_LIMITS = {
  maxLeagues: 0,
  maxMembers: 0,
  canSendEmailInvites: false,
  canSendTextInvites: false,
  canCreatePublicLeague: false,
};

export function isAdminUser(user) {
  return user?.email === ADMIN_EMAIL;
}

export function getPlanLimits(plan) {
  return PLAN_CONFIG[plan] ?? DEFAULT_LIMITS;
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
    PLAN_RANK[currentPlan] ?? 0;
  const requestedRank =
    PLAN_RANK[requestedPlan] ?? 0;

  return (
    requestedRank > currentRank
  );
}

export function getUpgradeablePlans(
  currentPlan
) {
  const currentRank =
    PLAN_RANK[currentPlan] ?? 0;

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
  if (isAdminUser(user)) {
    return true;
  }

  if (user?.ownerPlan !== "Elite") {
    return true;
  }

  return (
    existingBigChallengeCount < 1
  );
}

export function canCreateLeague(user) {
  if (isAdminUser(user)) {
    return true;
  }

  const limits = getPlanLimits(user?.ownerPlan);

  return (
    user?.ownerStatus === "Approved" &&
    user?.isLeagueOwner === true &&
    limits.maxLeagues > 0
  );
}

export function canCreatePublicLeague(user) {
  if (isAdminUser(user)) {
    return true;
  }

  return getPlanLimits(user?.ownerPlan).canCreatePublicLeague;
}

export function canSendEmailInvite(user) {
  if (isAdminUser(user)) {
    return true;
  }

  return getPlanLimits(user?.ownerPlan).canSendEmailInvites;
}

export function canSendTextInvite(user) {
  if (isAdminUser(user)) {
    return true;
  }

  return getPlanLimits(user?.ownerPlan).canSendTextInvites;
}
