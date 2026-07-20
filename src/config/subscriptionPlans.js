export const SUBSCRIPTION_TIERS = {
  FREE: "free",
  BASIC: "basic",
  PREMIUM: "premium",
  PRO: "pro",
  ELITE: "elite",
};

export const OWNER_PLAN_IDS = {
  NONE: "None",
  BASIC: "Basic",
  PREMIUM: "Premium",
  PRO: "Pro",
  ELITE: "Elite",
};

export const TIER_TO_OWNER_PLAN = {
  free: OWNER_PLAN_IDS.NONE,
  basic: OWNER_PLAN_IDS.BASIC,
  premium: OWNER_PLAN_IDS.PREMIUM,
  pro: OWNER_PLAN_IDS.PRO,
  elite: OWNER_PLAN_IDS.ELITE,
};

export const OWNER_PLAN_TO_TIER = {
  None: SUBSCRIPTION_TIERS.FREE,
  Basic: SUBSCRIPTION_TIERS.BASIC,
  Premium: SUBSCRIPTION_TIERS.PREMIUM,
  Pro: SUBSCRIPTION_TIERS.PRO,
  Elite: SUBSCRIPTION_TIERS.ELITE,
};

export const SUBSCRIPTION_PLANS = {
  free: {
    id: SUBSCRIPTION_TIERS.FREE,
    name: "Free Fan",
    priceCents: 0,
    priceLabel: "Free",
    billingInterval: "year",
    leagueLimit: 0,
    memberLimit: 0,
    canCreateLeagues: false,
    features: [
      "Join Unlimited Leagues",
      "Make Weekly Picks",
      "View Rankings",
      "Compete Nationally",
    ],
  },
  basic: {
    id: SUBSCRIPTION_TIERS.BASIC,
    name: "Basic Owner",
    ownerPlan: OWNER_PLAN_IDS.BASIC,
    priceCents: 500,
    priceLabel: "$5/year",
    billingInterval: "year",
    leagueLimit: 1,
    memberLimit: 10,
    canCreateLeagues: true,
    features: [
      "1 League",
      "10 Members Per League",
    ],
  },
  premium: {
    id: SUBSCRIPTION_TIERS.PREMIUM,
    name: "Premium Owner",
    ownerPlan: OWNER_PLAN_IDS.PREMIUM,
    priceCents: 1500,
    priceLabel: "$15/year",
    billingInterval: "year",
    leagueLimit: 3,
    memberLimit: 20,
    canCreateLeagues: true,
    canCopyInviteLink: true,
    canNativeShare: true,
    customLeagueLogo: true,
    leagueChat: true,
    features: [
      "3 Leagues",
      "20 Members Per League",
      "Custom League Logo",
      "League Chat",
    ],
  },
  pro: {
    id: SUBSCRIPTION_TIERS.PRO,
    name: "Pro Owner",
    ownerPlan: OWNER_PLAN_IDS.PRO,
    priceCents: 2500,
    priceLabel: "$25/year",
    billingInterval: "year",
    leagueLimit: 5,
    memberLimit: 50,
    canCreateLeagues: true,
    canSendEmailInvites: true,
    canCopyInviteLink: true,
    canNativeShare: true,
    advancedStatistics: true,
    weeklyReports: true,
    features: [
      "5 Leagues",
      "50 Members Per League",
      "Email Invites",
      "Advanced Statistics",
      "Weekly Reports",
    ],
  },
  elite: {
    id: SUBSCRIPTION_TIERS.ELITE,
    name: "Elite Owner",
    ownerPlan: OWNER_PLAN_IDS.ELITE,
    priceCents: 5000,
    priceLabel: "$50/year",
    billingInterval: "year",
    leagueLimit: 10,
    memberLimit: 999999,
    canCreateLeagues: true,
    canSendEmailInvites: true,
    canSendTextInvites: true,
    canCopyInviteLink: true,
    canNativeShare: true,
    canCreatePublicLeague: true,
    featuredChallengeLeague: true,
    prioritySupport: true,
    features: [
      "10 Leagues",
      "Unlimited Members",
      "Public Leagues",
      "Email Invites",
      "SMS Invites",
      "Featured Challenge League",
      "Priority Support",
    ],
  },
};

export const FOUNDING_OWNER_PROMO = {
  id: "founding-owner",
  name: "Founding Owner",
  priceLabel: "$5/year for life",
  description:
    "Available only during the inaugural season.",
  tier: SUBSCRIPTION_TIERS.BASIC,
  priceCents: 500,
  leagueLimit: 1,
  memberLimit: 10,
};

export const OWNER_SUBSCRIPTION_PLANS = [
  SUBSCRIPTION_PLANS.basic,
  SUBSCRIPTION_PLANS.premium,
  SUBSCRIPTION_PLANS.pro,
  SUBSCRIPTION_PLANS.elite,
];

export function getSubscriptionPlan(
  tier
) {
  return (
    SUBSCRIPTION_PLANS[tier] ??
    SUBSCRIPTION_PLANS.free
  );
}

export function getTierFromOwnerPlan(
  ownerPlan
) {
  return (
    OWNER_PLAN_TO_TIER[ownerPlan] ??
    SUBSCRIPTION_TIERS.FREE
  );
}

export function getOwnerPlanFromTier(
  tier
) {
  const plan =
    getSubscriptionPlan(tier);

  return (
    plan.ownerPlan ??
    TIER_TO_OWNER_PLAN[tier] ??
    OWNER_PLAN_IDS.NONE
  );
}

export function getTierLimits(tier) {
  const plan =
    getSubscriptionPlan(tier);

  return {
    maxLeagues: plan.leagueLimit,
    maxMembers: plan.memberLimit,
    canSendEmailInvites:
      plan.canSendEmailInvites ===
      true,
    canSendTextInvites:
      plan.canSendTextInvites ===
      true,
    canCopyInviteLink:
      plan.canCopyInviteLink ===
      true,
    canNativeShare:
      plan.canNativeShare === true,
    canCreatePublicLeague:
      plan.canCreatePublicLeague ===
      true,
    customLeagueLogo:
      plan.customLeagueLogo ===
      true,
    leagueChat:
      plan.leagueChat === true,
    advancedStatistics:
      plan.advancedStatistics ===
      true,
    weeklyReports:
      plan.weeklyReports === true,
    featuredChallengeLeague:
      plan.featuredChallengeLeague ===
      true,
    prioritySupport:
      plan.prioritySupport === true,
  };
}
