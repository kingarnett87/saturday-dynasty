import {
  getFunctions,
  httpsCallable,
} from "firebase/functions";

import { app } from "../firebase";
import { APP_CONFIG } from "../config/appConfig";
import { SQUARE_CONFIG } from "../config/squareConfig";
import { SQUARE_PRODUCTS } from "../config/squareProducts";
import {
  OWNER_SUBSCRIPTION_PLANS,
  SUBSCRIPTION_PLANS,
  FOUNDING_OWNER_PROMO,
} from "../config/subscriptionPlans";
import {
  isSquareCheckoutEnabled,
  isAppBetaMode,
} from "./subscriptionAccess";
import {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
} from "./subscriptionAnalytics";

const REGION = "us-central1";

const SQUARE_CATALOG = {
  basic: {
    productId:
      SQUARE_PRODUCTS.BASIC
        .subscriptionPlanVariationId,
    name: "Basic Owner",
    priceLabel: "$5/year",
    amountCents: 500,
    interval: "year",
  },
  premium: {
    productId:
      SQUARE_PRODUCTS.PREMIUM
        .subscriptionPlanVariationId,
    name: "Premium Owner",
    priceLabel: "$15/year",
    amountCents: 1500,
    interval: "year",
  },
  pro: {
    productId:
      SQUARE_PRODUCTS.PRO
        .subscriptionPlanVariationId,
    name: "Pro Owner",
    priceLabel: "$25/year",
    amountCents: 2500,
    interval: "year",
  },
  elite: {
    productId:
      SQUARE_PRODUCTS.ELITE
        .subscriptionPlanVariationId,
    name: "Elite Owner",
    priceLabel: "$50/year",
    amountCents: 5000,
    interval: "year",
  },
};

function getSubscriptionFunctions() {
  return getFunctions(
    app,
    REGION
  );
}

export function isSquarePaymentFormConfigured() {
  return Boolean(
    SQUARE_CONFIG.APPLICATION_ID &&
      SQUARE_CONFIG.LOCATION_ID
  );
}

export function getSquareCatalog() {
  return SQUARE_CATALOG;
}

export function getSquarePlanForTier(
  tier
) {
  return SQUARE_CATALOG[tier] ?? null;
}

export function getCheckoutBlockedReason() {
  if (isAppBetaMode()) {
    return "Checkout is disabled during beta testing. All features are unlocked.";
  }

  if (!APP_CONFIG.SQUARE_ENABLED) {
    return "Square checkout is not enabled yet.";
  }

  if (
    !isSquarePaymentFormConfigured()
  ) {
    return "Square payment form is not configured.";
  }

  return null;
}

export async function startSquareSubscriptionCheckout({
  tier,
  user,
  sourceId,
  foundingOwner = false,
}) {
  const blockedReason =
    getCheckoutBlockedReason();

  if (blockedReason) {
    throw new Error(blockedReason);
  }

  const plan =
    SUBSCRIPTION_PLANS[tier];
  const catalogEntry =
    SQUARE_CATALOG[tier];

  if (
    !plan ||
    !plan.canCreateLeagues ||
    !catalogEntry
  ) {
    throw new Error(
      "Invalid owner subscription tier."
    );
  }

  if (!catalogEntry.productId) {
    throw new Error(
      "Square product ID is not configured for this plan."
    );
  }

  if (!sourceId) {
    throw new Error(
      "Payment method is required."
    );
  }

  const functions =
    getSubscriptionFunctions();
  const createSubscription =
    httpsCallable(
      functions,
      "createSubscription"
    );

  const result =
    await createSubscription({
      tier,
      sourceId,
      foundingOwner,
    });

  await trackSubscriptionEvent(
    SUBSCRIPTION_ANALYTICS_EVENTS.SUBSCRIPTION_STARTED,
    {
      ...user,
      uid: user?.uid,
      subscriptionTier: tier,
    }
  );

  return result.data;
}

export async function updateSquarePaymentMethod(
  sourceId,
  user
) {
  const blockedReason =
    getCheckoutBlockedReason();

  if (blockedReason) {
    throw new Error(blockedReason);
  }

  if (!sourceId) {
    throw new Error(
      "Payment method is required."
    );
  }

  const functions =
    getSubscriptionFunctions();
  const updatePaymentMethod =
    httpsCallable(
      functions,
      "updatePaymentMethod"
    );

  const result =
    await updatePaymentMethod({
      sourceId,
    });

  return result.data;
}

export function getOwnerPlansForCheckout() {
  return OWNER_SUBSCRIPTION_PLANS;
}

export function getFoundingOwnerPromo() {
  if (
    !APP_CONFIG.FOUNDING_OWNER_PROMO_ENABLED
  ) {
    return null;
  }

  return FOUNDING_OWNER_PROMO;
}
