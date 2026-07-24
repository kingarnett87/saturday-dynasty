const { randomUUID } = require("crypto");
const {
  Client,
  Environment,
} = require("square/legacy");
const { HttpsError } = require("firebase-functions/v2/https");

const {
  SUBSCRIPTION_TIERS,
  getSubscriptionPlan,
  getPlanVariationId,
  buildImmediateSubscriptionActivationPatch,
} = require("./subscriptionPlans");
const {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
} = require("./subscriptionAnalytics");
const {
  sendSubscriptionStartedEmail,
  sendSubscriptionCancelledEmail,
  sendSubscriptionReactivatedEmail,
  sendSubscriptionRenewedEmail,
  sendPaymentFailedEmail,
} = require("./subscriptionEmails");

function getSquareEnvironment() {
  const env =
    process.env.SQUARE_ENVIRONMENT ||
    "production";

  return env === "production"
    ? Environment.Production
    : Environment.Sandbox;
}

function getSquareClient() {
  const accessToken =
    process.env.SQUARE_ACCESS_TOKEN;

  if (!accessToken) {
    throw new HttpsError(
      "failed-precondition",
      "Square access token is not configured."
    );
  }

  return new Client({
    bearerAuthCredentials: {
      accessToken,
    },
    environment:
      getSquareEnvironment(),
  });
}

function getSquareLocationId() {
  const locationId =
    process.env.SQUARE_LOCATION_ID;

  if (!locationId) {
    throw new HttpsError(
      "failed-precondition",
      "Square location ID is not configured."
    );
  }

  return locationId;
}

function parseSquareDate(value) {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime())
    ? null
    : parsed;
}

function addOneYear(date) {
  const next = new Date(date);
  next.setFullYear(
    next.getFullYear() + 1
  );
  return next;
}

async function getOrCreateSquareCustomer({
  client,
  userId,
  email,
  displayName,
  existingCustomerId,
}) {
  if (existingCustomerId) {
    try {
      const response =
        await client.customersApi.retrieveCustomer(
          existingCustomerId
        );

      if (response.result?.customer) {
        return response.result.customer;
      }
    } catch (error) {
      console.warn(
        "retrieveCustomer failed, creating new customer",
        error
      );
    }
  }

  const response =
    await client.customersApi.createCustomer(
      {
        idempotencyKey: randomUUID(),
        emailAddress: email,
        givenName:
          displayName || "Owner",
        referenceId: userId,
      }
    );

  return response.result.customer;
}

async function createCardOnFile({
  client,
  customerId,
  sourceId,
}) {
  const response =
    await client.cardsApi.createCard({
      idempotencyKey: randomUUID(),
      sourceId,
      card: {
        customerId,
      },
    });

  return response.result.card;
}

async function createSubscriptionCore(
  firestore,
  userId,
  { tier, sourceId }
) {
  if (
    !tier ||
    tier === SUBSCRIPTION_TIERS.FREE
  ) {
    throw new HttpsError(
      "invalid-argument",
      "A paid owner tier is required."
    );
  }

  if (!sourceId) {
    throw new HttpsError(
      "invalid-argument",
      "Payment method is required."
    );
  }

  const planVariationId =
    getPlanVariationId(tier);

  if (!planVariationId) {
    throw new HttpsError(
      "failed-precondition",
      "Square plan variation ID is not configured for this tier."
    );
  }

  const userRef = firestore
    .collection("users")
    .doc(userId);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    throw new HttpsError(
      "not-found",
      "User profile not found."
    );
  }

  const userData = userSnap.data() || {};
  const email = userData.email;

  if (!email) {
    throw new HttpsError(
      "failed-precondition",
      "User email is required for billing."
    );
  }

  const client = getSquareClient();
  const locationId =
    getSquareLocationId();
  const customer =
    await getOrCreateSquareCustomer({
      client,
      userId,
      email,
      displayName:
        userData.username || email,
      existingCustomerId:
        userData.squareCustomerId,
    });

  const card = await createCardOnFile({
    client,
    customerId: customer.id,
    sourceId,
  });

  const subscriptionResponse =
    await client.subscriptionsApi.createSubscription(
      {
        idempotencyKey: randomUUID(),
        locationId,
        planVariationId,
        customerId: customer.id,
        cardId: card.id,
      }
    );

  const subscription =
    subscriptionResponse.result
      .subscription;

  const chargedThroughDate =
    parseSquareDate(
      subscription.chargedThroughDate
    );
  const startDate =
    parseSquareDate(
      subscription.startDate
    ) || new Date();
  const renewalDate =
    chargedThroughDate ||
    addOneYear(startDate);

  const patch =
    buildImmediateSubscriptionActivationPatch(
      tier,
      {
        squareCustomerId:
          customer.id,
        squareSubscriptionId:
          subscription.id,
        foundingOwner,
      }
    );

  patch.subscriptionEndDate =
    renewalDate;
  patch.subscriptionRenewalDate =
    renewalDate;
  patch.subscriptionEnd =
    renewalDate;

  await userRef.update(patch);

  const plan =
    getSubscriptionPlan(tier);

  await trackSubscriptionEvent(
    firestore,
    SUBSCRIPTION_ANALYTICS_EVENTS.SUBSCRIPTION_STARTED,
    {
      userId,
      subscriptionTier: tier,
    }
  );

  try {
    await sendSubscriptionStartedEmail(
      {
        email,
        planName: plan.name,
        renewalDate: renewalDate,
      }
    );
  } catch (emailError) {
    console.error(
      "subscription started email failed",
      emailError
    );
  }

  return {
    subscriptionId: subscription.id,
    customerId: customer.id,
    subscriptionEndDate:
      renewalDate.toISOString(),
    tier,
  };
}

async function cancelSubscriptionCore(
  firestore,
  userId
) {
  const userRef = firestore
    .collection("users")
    .doc(userId);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    throw new HttpsError(
      "not-found",
      "User profile not found."
    );
  }

  const userData = userSnap.data() || {};
  const status =
    userData.subscriptionStatus;
  const tier =
    userData.subscriptionTier ||
    SUBSCRIPTION_TIERS.FREE;

  if (tier === SUBSCRIPTION_TIERS.FREE) {
    throw new HttpsError(
      "failed-precondition",
      "No active owner subscription to cancel."
    );
  }

  if (status !== "active") {
    throw new HttpsError(
      "failed-precondition",
      "Only active subscriptions can be cancelled."
    );
  }

  const subscriptionId =
    userData.squareSubscriptionId;

  if (subscriptionId) {
    const client =
      getSquareClient();

    await client.subscriptionsApi.cancelSubscription(
      subscriptionId,
      {}
    );
  }

  await userRef.update({
    subscriptionStatus: "cancelled",
  });

  const plan =
    getSubscriptionPlan(tier);
  const renewalDate =
    parseSquareDate(
      userData.subscriptionEndDate
    );

  await trackSubscriptionEvent(
    firestore,
    SUBSCRIPTION_ANALYTICS_EVENTS.SUBSCRIPTION_CANCELLED,
    {
      userId,
      subscriptionTier: tier,
    }
  );

  try {
    await sendSubscriptionCancelledEmail(
      {
        email: userData.email,
        planName: plan.name,
        renewalDate,
      }
    );
  } catch (emailError) {
    console.error(
      "subscription cancelled email failed",
      emailError
    );
  }

  return {
    subscriptionStatus: "cancelled",
  };
}

async function reactivateSubscriptionCore(
  firestore,
  userId
) {
  const userRef = firestore
    .collection("users")
    .doc(userId);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    throw new HttpsError(
      "not-found",
      "User profile not found."
    );
  }

  const userData = userSnap.data() || {};
  const status =
    userData.subscriptionStatus;
  const tier =
    userData.subscriptionTier ||
    SUBSCRIPTION_TIERS.FREE;

  if (tier === SUBSCRIPTION_TIERS.FREE) {
    throw new HttpsError(
      "failed-precondition",
      "No owner subscription to reactivate."
    );
  }

  if (status !== "cancelled") {
    throw new HttpsError(
      "failed-precondition",
      "Only cancelled subscriptions can be reactivated."
    );
  }

  const subscriptionId =
    userData.squareSubscriptionId;

  if (subscriptionId) {
    const client =
      getSquareClient();

    await client.subscriptionsApi.resumeSubscription(
      subscriptionId,
      {
        resumeEffectiveDate:
          new Date()
            .toISOString()
            .slice(0, 10),
      }
    );
  }

  await userRef.update({
    subscriptionStatus: "active",
  });

  const plan =
    getSubscriptionPlan(tier);
  const renewalDate =
    parseSquareDate(
      userData.subscriptionEndDate
    );

  await trackSubscriptionEvent(
    firestore,
    SUBSCRIPTION_ANALYTICS_EVENTS.SUBSCRIPTION_RENEWED,
    {
      userId,
      subscriptionTier: tier,
    }
  );

  try {
    await sendSubscriptionReactivatedEmail(
      {
        email: userData.email,
        planName: plan.name,
        renewalDate,
      }
    );
  } catch (emailError) {
    console.error(
      "subscription reactivated email failed",
      emailError
    );
  }

  return {
    subscriptionStatus: "active",
  };
}

async function updatePaymentMethodCore(
  firestore,
  userId,
  { sourceId }
) {
  if (!sourceId) {
    throw new HttpsError(
      "invalid-argument",
      "Payment method is required."
    );
  }

  const userRef = firestore
    .collection("users")
    .doc(userId);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    throw new HttpsError(
      "not-found",
      "User profile not found."
    );
  }

  const userData = userSnap.data() || {};
  const customerId =
    userData.squareCustomerId;

  if (!customerId) {
    throw new HttpsError(
      "failed-precondition",
      "No Square customer on file."
    );
  }

  const client = getSquareClient();

  await createCardOnFile({
    client,
    customerId,
    sourceId,
  });

  if (
    userData.subscriptionStatus ===
    "past_due"
  ) {
    await userRef.update({
      subscriptionStatus: "active",
    });
  }

  return { success: true };
}

async function applyRenewalSuccess(
  firestore,
  {
    userId,
    subscriptionEndDate,
    subscriptionId,
  }
) {
  const userRef = firestore
    .collection("users")
    .doc(userId);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    return null;
  }

  const userData = userSnap.data() || {};
  const tier =
    userData.subscriptionTier ||
    SUBSCRIPTION_TIERS.FREE;
  const plan =
    getSubscriptionPlan(tier);

  const patch = {
    subscriptionStatus: "active",
    subscriptionEndDate,
    subscriptionRenewalDate:
      subscriptionEndDate,
    subscriptionEnd: subscriptionEndDate,
  };

  if (subscriptionId) {
    patch.squareSubscriptionId =
      subscriptionId;
  }

  await userRef.update(patch);

  await trackSubscriptionEvent(
    firestore,
    SUBSCRIPTION_ANALYTICS_EVENTS.SUBSCRIPTION_RENEWED,
    {
      userId,
      subscriptionTier: tier,
    }
  );

  try {
    await sendSubscriptionRenewedEmail({
      email: userData.email,
      planName: plan.name,
      renewalDate:
        subscriptionEndDate,
    });
  } catch (emailError) {
    console.error(
      "subscription renewed email failed",
      emailError
    );
  }

  return userData;
}

async function applyPaymentFailure(
  firestore,
  userId
) {
  const userRef = firestore
    .collection("users")
    .doc(userId);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    return null;
  }

  const userData = userSnap.data() || {};
  const tier =
    userData.subscriptionTier ||
    SUBSCRIPTION_TIERS.FREE;
  const plan =
    getSubscriptionPlan(tier);

  await userRef.update({
    subscriptionStatus: "past_due",
  });

  try {
    await sendPaymentFailedEmail({
      email: userData.email,
      planName: plan.name,
    });
  } catch (emailError) {
    console.error(
      "payment failed email failed",
      emailError
    );
  }

  return userData;
}

module.exports = {
  createSubscriptionCore,
  cancelSubscriptionCore,
  reactivateSubscriptionCore,
  updatePaymentMethodCore,
  applyRenewalSuccess,
  applyPaymentFailure,
  parseSquareDate,
  getSquareClient,
  getSquareLocationId,
  getOrCreateSquareCustomer,
};
