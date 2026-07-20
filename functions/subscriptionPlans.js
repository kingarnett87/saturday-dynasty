const {
  FieldValue,
} = require("firebase-admin/firestore");

const SUBSCRIPTION_TIERS = {
  FREE: "free",
  BASIC: "basic",
  PREMIUM: "premium",
  PRO: "pro",
  ELITE: "elite",
};

const SUBSCRIPTION_PLANS = {
  free: {
    id: "free",
    name: "Free Fan",
    priceCents: 0,
    leagueLimit: 0,
    memberLimit: 0,
    ownerPlan: "None",
  },
  basic: {
    id: "basic",
    name: "Basic Owner",
    priceCents: 500,
    leagueLimit: 1,
    memberLimit: 10,
    ownerPlan: "Basic",
  },
  premium: {
    id: "premium",
    name: "Premium Owner",
    priceCents: 1500,
    leagueLimit: 3,
    memberLimit: 20,
    ownerPlan: "Premium",
  },
  pro: {
    id: "pro",
    name: "Pro Owner",
    priceCents: 2500,
    leagueLimit: 5,
    memberLimit: 50,
    ownerPlan: "Pro",
  },
  elite: {
    id: "elite",
    name: "Elite Owner",
    priceCents: 5000,
    leagueLimit: 10,
    memberLimit: 999999,
    ownerPlan: "Elite",
  },
};

function getSubscriptionPlan(tier) {
  return (
    SUBSCRIPTION_PLANS[tier] ||
    SUBSCRIPTION_PLANS.free
  );
}

function getPlanVariationId(tier) {
  const envMap = {
    basic: "SQUARE_PLAN_BASIC",
    premium: "SQUARE_PLAN_PREMIUM",
    pro: "SQUARE_PLAN_PRO",
    elite: "SQUARE_PLAN_ELITE",
  };
  const envKey = envMap[tier];

  if (!envKey) {
    return "";
  }

  return process.env[envKey] || "";
}

function addOneYear(
  fromDate = new Date()
) {
  const renewalDate = new Date(
    fromDate
  );
  renewalDate.setFullYear(
    renewalDate.getFullYear() + 1
  );

  return renewalDate;
}

function buildSubscriptionUserPatch(
  tier,
  {
    squareCustomerId = "",
    squareSubscriptionId = "",
    subscriptionStartDate = null,
    subscriptionEndDate = null,
    subscriptionRenewalDate = null,
    subscriptionStatus = "active",
    foundingOwner = false,
  } = {}
) {
  const plan = getSubscriptionPlan(tier);
  const isOwner = tier !== SUBSCRIPTION_TIERS.FREE;
  const renewalDate =
    subscriptionRenewalDate ??
    subscriptionEndDate;

  return {
    subscriptionTier: tier,
    subscriptionStatus,
    leagueLimit: plan.leagueLimit,
    memberLimit: plan.memberLimit,
    squareCustomerId,
    squareSubscriptionId,
    subscriptionStartDate,
    subscriptionEndDate,
    subscriptionRenewalDate:
      renewalDate,
    subscriptionStart: subscriptionStartDate,
    subscriptionEnd:
      subscriptionEndDate ??
      renewalDate,
    foundingOwner,
    isLeagueOwner: isOwner,
    ownerStatus: isOwner ? "Approved" : "None",
    ownerPlan: isOwner ? plan.ownerPlan : "None",
  };
}

function buildImmediateSubscriptionActivationPatch(
  tier,
  {
    squareCustomerId = "",
    squareSubscriptionId = "",
    foundingOwner = false,
  } = {}
) {
  const renewalDate = addOneYear();

  return buildSubscriptionUserPatch(
    tier,
    {
      squareCustomerId,
      squareSubscriptionId,
      subscriptionStartDate:
        FieldValue.serverTimestamp(),
      subscriptionEndDate:
        renewalDate,
      subscriptionRenewalDate:
        renewalDate,
      subscriptionStatus: "active",
      foundingOwner,
    }
  );
}

module.exports = {
  SUBSCRIPTION_TIERS,
  SUBSCRIPTION_PLANS,
  getSubscriptionPlan,
  getPlanVariationId,
  addOneYear,
  buildSubscriptionUserPatch,
  buildImmediateSubscriptionActivationPatch,
};
