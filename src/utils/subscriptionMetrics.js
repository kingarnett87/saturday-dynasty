import {
  getSubscriptionPlan,
  SUBSCRIPTION_TIERS,
} from "../config/subscriptionPlans";
import {
  getEffectiveLeagueLimit,
  getEffectiveMemberLimit,
  resolveSubscriptionTier,
} from "./subscriptionAccess";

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

export function formatRenewalDate(
  user
) {
  const endDate =
    parseSubscriptionEndDate(user);

  if (!endDate) {
    return "Not available";
  }

  return endDate.toLocaleDateString(
    "en-US",
    {
      month: "long",
      day: "numeric",
      year: "numeric",
    }
  );
}

export function formatLimitValue(
  value
) {
  if (
    value == null ||
    value === 999999
  ) {
    return "Unlimited";
  }

  return String(value);
}

export function getSubscriptionPlanLabel(
  user
) {
  const tier =
    resolveSubscriptionTier(user);
  const plan =
    getSubscriptionPlan(tier);

  if (
    tier ===
    SUBSCRIPTION_TIERS.FREE
  ) {
    return "Free Fan";
  }

  return plan.name;
}

export function formatSubscriptionStatusLabel(
  status
) {
  if (!status) {
    return "Free";
  }

  if (status === "past_due") {
    return "Past Due";
  }

  return (
    status.charAt(0).toUpperCase() +
    status.slice(1)
  );
}

export function getOwnerDashboardMetrics(
  user,
  {
    leaguesUsed = 0,
    peakMembersUsed = 0,
  } = {}
) {
  const leagueLimit =
    getEffectiveLeagueLimit(user);
  const memberLimit =
    getEffectiveMemberLimit(user);

  return {
    currentPlan:
      getSubscriptionPlanLabel(
        user
      ),
    subscriptionStatus:
      formatSubscriptionStatusLabel(
        user?.subscriptionStatus
      ),
    leaguesUsed,
    leagueLimit,
    leaguesDisplay: `${leaguesUsed} / ${formatLimitValue(
      leagueLimit
    )}`,
    membersUsed: peakMembersUsed,
    memberLimit,
    membersDisplay: `${peakMembersUsed} / ${formatLimitValue(
      memberLimit
    )}`,
    renewalDate: formatRenewalDate(
      user
    ),
  };
}

export function getPeakMemberCountFromLeagues(
  leagueDocs
) {
  let peak = 0;

  leagueDocs.forEach((leagueDoc) => {
    const members =
      leagueDoc.data()?.members ||
      [];

    peak = Math.max(
      peak,
      members.length
    );
  });

  return peak;
}
