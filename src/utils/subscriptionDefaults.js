import { APP_CONFIG } from "../config/appConfig";
import {
  getSubscriptionPlan,
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_TIERS,
} from "../config/subscriptionPlans";
import { isAppBetaMode } from "./subscriptionAccess";

export function buildNewUserSubscriptionFields() {
  if (isAppBetaMode()) {
    return {
      subscriptionTier:
        SUBSCRIPTION_TIERS.FREE,
      subscriptionStatus: "beta",
      leagueLimit: 999,
      memberLimit: 999,
      squareCustomerId: "",
      squareSubscriptionId: "",
      subscriptionStartDate: null,
      subscriptionEndDate: null,
      subscriptionRenewalDate: null,
      foundingOwner: false,
      subscriptionStart: null,
      subscriptionEnd: null,
    };
  }

  const freePlan =
    getSubscriptionPlan(
      SUBSCRIPTION_TIERS.FREE
    );

  return {
    subscriptionTier:
      SUBSCRIPTION_TIERS.FREE,
    subscriptionStatus: "free",
    leagueLimit:
      freePlan.leagueLimit,
    memberLimit:
      freePlan.memberLimit,
    squareCustomerId: "",
    subscriptionStartDate: null,
    subscriptionEndDate: null,
    foundingOwner: false,
    subscriptionStart: null,
    subscriptionEnd: null,
  };
}

export function buildSubscriptionPatchForTier(
  tier,
  {
    squareCustomerId = "",
    squareSubscriptionId = "",
    subscriptionStartDate = null,
    subscriptionEndDate = null,
    subscriptionRenewalDate = null,
    foundingOwner = false,
  } = {}
) {
  const plan =
    getSubscriptionPlan(tier);
  const ownerPlan =
    plan.ownerPlan ?? "None";
  const isOwner =
    plan.canCreateLeagues === true;
  const renewalDate =
    subscriptionRenewalDate ??
    subscriptionEndDate;

  return {
    subscriptionTier: tier,
    subscriptionStatus:
      tier === SUBSCRIPTION_TIERS.FREE
        ? "free"
        : "active",
    leagueLimit: plan.leagueLimit,
    memberLimit: plan.memberLimit,
    squareCustomerId,
    squareSubscriptionId,
    subscriptionStartDate,
    subscriptionEndDate,
    subscriptionRenewalDate:
      renewalDate,
    foundingOwner,
    subscriptionStart:
      subscriptionStartDate,
    subscriptionEnd:
      subscriptionEndDate ??
      renewalDate,
    isLeagueOwner: isOwner,
    ownerStatus: isOwner
      ? "Approved"
      : "None",
    ownerPlan: isOwner
      ? ownerPlan
      : "None",
  };
}
