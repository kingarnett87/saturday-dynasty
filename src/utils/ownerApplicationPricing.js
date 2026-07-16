import {
  OWNER_PLAN_TO_TIER,
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_TIERS,
} from "../config/subscriptionPlans";

const OWNER_PLAN_PRICES_CENTS = {
  None: 0,
  Free: 0,
  Basic: 500,
  Premium: 1500,
  Pro: 2500,
  Elite: 5000,
};

export function resolveOwnerPlanFromInput(
  value
) {
  if (!value) {
    return "None";
  }

  const normalized = String(value);

  const tierMap = {
    free: "None",
    basic: "Basic",
    premium: "Premium",
    pro: "Pro",
    elite: "Elite",
  };

  if (tierMap[normalized.toLowerCase()]) {
    return tierMap[normalized.toLowerCase()];
  }

  if (
    OWNER_PLAN_PRICES_CENTS[
      normalized
    ] != null
  ) {
    return normalized;
  }

  return "None";
}

export function getCurrentOwnerPlan(user) {
  if (user?.ownerPlan) {
    return resolveOwnerPlanFromInput(
      user.ownerPlan
    );
  }

  const tier =
    user?.subscriptionTier ||
    SUBSCRIPTION_TIERS.FREE;

  const plan =
    SUBSCRIPTION_PLANS[tier];

  return (
    plan?.ownerPlan || "None"
  );
}

export function getOwnerPlanPriceCents(
  ownerPlan
) {
  const resolved =
    resolveOwnerPlanFromInput(
      ownerPlan
    );

  return (
    OWNER_PLAN_PRICES_CENTS[
      resolved
    ] ?? 0
  );
}

export function getAmountDueCents({
  currentPlan = "None",
  requestedPlan,
}) {
  const current =
    resolveOwnerPlanFromInput(
      currentPlan
    );
  const requested =
    resolveOwnerPlanFromInput(
      requestedPlan
    );

  const due =
    getOwnerPlanPriceCents(
      requested
    ) -
    getOwnerPlanPriceCents(current);

  return Math.max(0, due);
}

export function formatAmountDue(
  amountCents
) {
  return `$${(
    amountCents / 100
  ).toFixed(
    Number.isInteger(
      amountCents / 100
    )
      ? 0
      : 2
  )}`;
}

export function getRequestedTier(
  requestedPlan
) {
  const ownerPlan =
    resolveOwnerPlanFromInput(
      requestedPlan
    );

  return (
    OWNER_PLAN_TO_TIER[ownerPlan] ||
    SUBSCRIPTION_TIERS.FREE
  );
}
