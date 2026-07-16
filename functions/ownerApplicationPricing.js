const OWNER_PLAN_PRICES_CENTS = {
  None: 0,
  Free: 0,
  Basic: 500,
  Premium: 1500,
  Pro: 2500,
  Elite: 5000,
};

const OWNER_PLAN_TO_TIER = {
  None: "free",
  Free: "free",
  Basic: "basic",
  Premium: "premium",
  Pro: "pro",
  Elite: "elite",
};

function resolveOwnerPlan(value) {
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

function getAmountDueCents(
  currentPlan,
  requestedPlan
) {
  const current =
    resolveOwnerPlan(currentPlan);
  const requested =
    resolveOwnerPlan(requestedPlan);

  const due =
    (OWNER_PLAN_PRICES_CENTS[
      requested
    ] || 0) -
    (OWNER_PLAN_PRICES_CENTS[
      current
    ] || 0);

  return Math.max(0, due);
}

function getRequestedTier(requestedPlan) {
  return (
    OWNER_PLAN_TO_TIER[
      resolveOwnerPlan(
        requestedPlan
      )
    ] || "free"
  );
}

async function isSystemBetaMode(
  firestore
) {
  const systemSnap =
    await firestore
      .doc("settings/system")
      .get();
  const mode =
    systemSnap.data()?.mode ||
    "beta";

  return mode === "beta";
}

module.exports = {
  OWNER_PLAN_PRICES_CENTS,
  resolveOwnerPlan,
  getAmountDueCents,
  getRequestedTier,
  isSystemBetaMode,
};
