import {
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_TIERS,
} from "../config/subscriptionPlans";

function parseDate(value) {
  if (!value) {
    return null;
  }

  if (
    typeof value.toDate ===
    "function"
  ) {
    return value.toDate();
  }

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime())
    ? null
    : parsed;
}

function isCurrentMonth(date) {
  if (!date) {
    return false;
  }

  const now = new Date();

  return (
    date.getFullYear() ===
      now.getFullYear() &&
    date.getMonth() ===
      now.getMonth()
  );
}

function resolveTier(user) {
  if (user.subscriptionTier) {
    return user.subscriptionTier;
  }

  const ownerPlan =
    user.ownerPlan || "None";

  const map = {
    None: SUBSCRIPTION_TIERS.FREE,
    Basic: SUBSCRIPTION_TIERS.BASIC,
    Premium:
      SUBSCRIPTION_TIERS.PREMIUM,
    Pro: SUBSCRIPTION_TIERS.PRO,
    Elite: SUBSCRIPTION_TIERS.ELITE,
  };

  return (
    map[ownerPlan] ||
    SUBSCRIPTION_TIERS.FREE
  );
}

export function loadSubscriptionStats(
  users
) {
  const counts = {
    free: 0,
    basic: 0,
    premium: 0,
    pro: 0,
    elite: 0,
  };

  let monthlySignups = 0;
  let pendingCancellations = 0;
  let annualRevenueCents = 0;

  users.forEach((user) => {
    const tier = resolveTier(user);
    const status =
      user.subscriptionStatus ||
      "free";
    const isPaidOwner =
      tier !== SUBSCRIPTION_TIERS.FREE &&
      [
        "active",
        "cancelled",
        "past_due",
      ].includes(status);

    if (
      tier === SUBSCRIPTION_TIERS.FREE ||
      !isPaidOwner
    ) {
      counts.free += 1;
    } else {
      counts[tier] += 1;

      const plan =
        SUBSCRIPTION_PLANS[tier];
      if (
        status === "active" ||
        status === "past_due"
      ) {
        annualRevenueCents +=
          plan.priceCents || 0;
      }
    }

    if (status === "cancelled") {
      pendingCancellations += 1;
    }

    const startDate = parseDate(
      user.subscriptionStartDate ||
        user.subscriptionStart ||
        user.createdAt
    );

    if (
      isPaidOwner &&
      isCurrentMonth(startDate)
    ) {
      monthlySignups += 1;
    }
  });

  return {
    totalUsers: users.length,
    freeUsers: counts.free,
    basicOwners: counts.basic,
    premiumOwners: counts.premium,
    proOwners: counts.pro,
    eliteOwners: counts.elite,
    monthlySignups,
    annualRevenue: (
      annualRevenueCents / 100
    ).toFixed(2),
    pendingCancellations,
  };
}
