const { randomUUID } = require("crypto");
const {
  FieldValue,
} = require("firebase-admin/firestore");
const { HttpsError } = require("firebase-functions/v2/https");

const {
  getSquareClient,
  getSquareLocationId,
  getOrCreateSquareCustomer,
} = require("./squareBilling");
const {
  buildImmediateSubscriptionActivationPatch,
} = require("./subscriptionPlans");
const {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
} = require("./subscriptionAnalytics");
const {
  getAmountDueCents,
  getRequestedTier,
  resolveOwnerPlan,
  isSystemBetaMode,
} = require("./ownerApplicationPricing");
const {
  sendOwnerApplicationSubmittedEmail,
  sendOwnerApplicationApprovedEmail,
  sendOwnerApplicationRejectedEmail,
} = require("./ownerApplicationEmails");

function requireAdminEmail(request) {
  const ADMIN_EMAIL =
    "kingarnett87@gmail.com";

  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Authentication is required."
    );
  }

  const email =
    request.auth.token.email?.toLowerCase();

  if (
    email !==
    ADMIN_EMAIL.toLowerCase()
  ) {
    throw new HttpsError(
      "permission-denied",
      "Admin access is required."
    );
  }
}

async function chargeApplicationPayment({
  userId,
  userData,
  amountCents,
  sourceId,
}) {
  if (amountCents <= 0) {
    return {
      squarePaymentId: "",
      squareCustomerId:
        userData.squareCustomerId ||
        "",
    };
  }

  const client = getSquareClient();
  const locationId =
    getSquareLocationId();

  const customer =
    await getOrCreateSquareCustomer({
      client,
      userId,
      email: userData.email,
      displayName:
        userData.username ||
        userData.fullName ||
        userData.email,
      existingCustomerId:
        userData.squareCustomerId,
    });

  const paymentResponse =
    await client.paymentsApi.createPayment(
      {
        idempotencyKey:
          randomUUID(),
        sourceId,
        amountMoney: {
          amount: amountCents,
          currency: "USD",
        },
        locationId,
        customerId: customer.id,
        note: `Saturday Dynasty owner application (${userId})`,
      }
    );

  const payment =
    paymentResponse.result?.payment;

  if (
    !payment?.id ||
    payment.status !== "COMPLETED"
  ) {
    throw new HttpsError(
      "internal",
      "Square payment did not complete successfully."
    );
  }

  return {
    squarePaymentId: payment.id,
    squareCustomerId: customer.id,
  };
}

async function refundApplicationPayment({
  squarePaymentId,
  amountCents,
}) {
  if (
    !squarePaymentId ||
    amountCents <= 0
  ) {
    return null;
  }

  const client = getSquareClient();

  const refundResponse =
    await client.refundsApi.refundPayment(
      {
        idempotencyKey:
          randomUUID(),
        paymentId:
          squarePaymentId,
        amountMoney: {
          amount: amountCents,
          currency: "USD",
        },
        reason:
          "Owner application rejected",
      }
    );

  return (
    refundResponse.result?.refund ||
    null
  );
}

function normalizeApplicationPayload(
  applicationData = {}
) {
  const applicationType =
    resolveOwnerPlan(
      applicationData.applicationType
    );

  if (
    ![
      "Basic",
      "Premium",
      "Pro",
      "Elite",
    ].includes(applicationType)
  ) {
    throw new HttpsError(
      "invalid-argument",
      "A valid owner plan is required."
    );
  }

  return {
    ...applicationData,
    applicationType,
    requestedTier:
      getRequestedTier(
        applicationType
      ),
  };
}

async function submitPaidOwnerApplicationCore(
  firestore,
  userId,
  { sourceId, applicationData }
) {
  const normalized =
    normalizeApplicationPayload(
      applicationData
    );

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
  const currentPlan =
    userData.ownerPlan || "None";
  const amountDueCents =
    getAmountDueCents(
      currentPlan,
      normalized.applicationType
    );
  const betaMode =
    await isSystemBetaMode(
      firestore
    );

  if (
    amountDueCents > 0 &&
    !sourceId &&
    !betaMode
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Payment is required before submitting an owner application."
    );
  }

  const existingPending =
    await firestore
      .collection(
        "ownerApplications"
      )
      .where("userId", "==", userId)
      .where(
        "applicationStatus",
        "==",
        "pending_review"
      )
      .where(
        "paymentStatus",
        "==",
        "paid"
      )
      .limit(1)
      .get();

  if (!existingPending.empty) {
    throw new HttpsError(
      "already-exists",
      "You already have a pending owner application."
    );
  }

  let squarePaymentId = "";
  let squareCustomerId =
    userData.squareCustomerId || "";

  if (
    amountDueCents > 0 &&
    !betaMode
  ) {
    const paymentResult =
      await chargeApplicationPayment({
        userId,
        userData,
        amountCents: amountDueCents,
        sourceId,
      });

    squarePaymentId =
      paymentResult.squarePaymentId;
    squareCustomerId =
      paymentResult.squareCustomerId;
  }

  const paidViaSquare =
    amountDueCents > 0 &&
    !betaMode &&
    Boolean(squarePaymentId);
  const applicationStatus =
    paidViaSquare
      ? "approved"
      : "pending_review";
  const reviewStatus =
    paidViaSquare
      ? "Approved"
      : "Pending";

  const applicationRef =
    await firestore
      .collection(
        "ownerApplications"
      )
      .add({
        userId,
        uid: userId,
        email:
          normalized.email ||
          userData.email ||
          "",
        username:
          normalized.username ||
          userData.username ||
          "",
        requestedTier:
          normalized.requestedTier,
        applicationType:
          normalized.applicationType,
        amountPaid: amountDueCents,
        amountDue: amountDueCents,
        currentPlan,
        squarePaymentId,
        squareCustomerId,
        paymentStatus: "paid",
        applicationStatus,
        status: reviewStatus,
        submittedAt:
          FieldValue.serverTimestamp(),
        reviewedAt: paidViaSquare
          ? FieldValue.serverTimestamp()
          : null,
        reviewedBy: paidViaSquare
          ? "square_payment"
          : null,
        refundDate: null,
        fullName:
          normalized.fullName || "",
        phoneNumber:
          normalized.phoneNumber ||
          null,
        state:
          normalized.state || "",
        leagueName:
          normalized.leagueName ||
          "",
        leagueTypeIntent:
          normalized.leagueTypeIntent ||
          "",
        expectedMembers:
          normalized.expectedMembers ||
          "",
        hasExperience:
          normalized.hasExperience ===
          true,
        experienceDescription:
          normalized.experienceDescription ||
          "",
        recruitmentMethods:
          normalized.recruitmentMethods ||
          [],
        estimatedEntryFee:
          normalized.estimatedEntryFee ||
          null,
        prizePlan:
          normalized.prizePlan || null,
        agreementAccepted: true,
        reason:
          normalized.experienceDescription ||
          "",
      });

  if (paidViaSquare) {
    const userPatch =
      buildImmediateSubscriptionActivationPatch(
        normalized.requestedTier,
        {
          squareCustomerId,
        }
      );

    await userRef.update(userPatch);

    await trackSubscriptionEvent(
      firestore,
      SUBSCRIPTION_ANALYTICS_EVENTS.SUBSCRIPTION_STARTED,
      {
        userId,
        subscriptionTier:
          normalized.requestedTier,
      }
    );

    try {
      await sendOwnerApplicationApprovedEmail(
        {
          email:
            normalized.email ||
            userData.email,
          requestedTier:
            normalized.applicationType,
        }
      );
    } catch (emailError) {
      console.error(
        "owner application approved email failed",
        emailError
      );
    }
  } else if (squareCustomerId) {
    await userRef.set(
      { squareCustomerId },
      { merge: true }
    );

    try {
      await sendOwnerApplicationSubmittedEmail(
        {
          email:
            normalized.email ||
            userData.email,
          requestedTier:
            normalized.applicationType,
          amountPaid: amountDueCents,
        }
      );
    } catch (emailError) {
      console.error(
        "owner application submitted email failed",
        emailError
      );
    }
  }

  return {
    applicationId: applicationRef.id,
    amountPaid: amountDueCents,
    paymentStatus: "paid",
    applicationStatus,
    subscriptionActivated:
      paidViaSquare,
  };
}

async function approveOwnerApplicationCore(
  firestore,
  applicationId,
  reviewerEmail
) {
  const applicationRef = firestore
    .collection("ownerApplications")
    .doc(applicationId);
  const applicationSnap =
    await applicationRef.get();

  if (!applicationSnap.exists) {
    throw new HttpsError(
      "not-found",
      "Application not found."
    );
  }

  const application =
    applicationSnap.data() || {};

  if (application.paymentStatus !== "paid") {
    throw new HttpsError(
      "failed-precondition",
      "Only paid applications can be approved."
    );
  }

  if (
    application.applicationStatus ===
    "approved"
  ) {
    return {
      applicationId,
      applicationStatus: "approved",
    };
  }

  if (
    application.applicationStatus !==
    "pending_review"
  ) {
    throw new HttpsError(
      "failed-precondition",
      "Only pending applications can be approved."
    );
  }

  const tier =
    application.requestedTier ||
    getRequestedTier(
      application.applicationType
    );

  const userPatch =
    buildImmediateSubscriptionActivationPatch(
      tier,
      {
        squareCustomerId:
          application.squareCustomerId ||
          "",
      }
    );

  await firestore
    .collection("users")
    .doc(application.userId)
    .update(userPatch);

  await applicationRef.update({
    applicationStatus: "approved",
    status: "Approved",
    reviewedAt:
      FieldValue.serverTimestamp(),
    reviewedBy: reviewerEmail,
  });

  await trackSubscriptionEvent(
    firestore,
    SUBSCRIPTION_ANALYTICS_EVENTS.SUBSCRIPTION_STARTED,
    {
      userId: application.userId,
      subscriptionTier: tier,
    }
  );

  try {
    await sendOwnerApplicationApprovedEmail(
      {
        email: application.email,
        requestedTier:
          application.applicationType,
      }
    );
  } catch (emailError) {
    console.error(
      "owner application approved email failed",
      emailError
    );
  }

  return {
    applicationId,
    applicationStatus: "approved",
  };
}

async function rejectOwnerApplicationCore(
  firestore,
  applicationId,
  reviewerEmail
) {
  const applicationRef = firestore
    .collection("ownerApplications")
    .doc(applicationId);
  const applicationSnap =
    await applicationRef.get();

  if (!applicationSnap.exists) {
    throw new HttpsError(
      "not-found",
      "Application not found."
    );
  }

  const application =
    applicationSnap.data() || {};

  if (application.paymentStatus !== "paid") {
    throw new HttpsError(
      "failed-precondition",
      "Only paid applications can be rejected."
    );
  }

  if (
    application.applicationStatus !==
    "pending_review"
  ) {
    throw new HttpsError(
      "failed-precondition",
      "Only pending applications can be rejected."
    );
  }

  const amountPaid =
    Number(application.amountPaid) ||
    0;

  if (
    application.squarePaymentId &&
    amountPaid > 0
  ) {
    await refundApplicationPayment({
      squarePaymentId:
        application.squarePaymentId,
      amountCents: amountPaid,
    });
  }

  await applicationRef.update({
    applicationStatus: "rejected",
    paymentStatus: "refunded",
    status: "Rejected",
    reviewedAt:
      FieldValue.serverTimestamp(),
    reviewedBy: reviewerEmail,
    refundDate:
      FieldValue.serverTimestamp(),
  });

  try {
    await sendOwnerApplicationRejectedEmail(
      {
        email: application.email,
        requestedTier:
          application.applicationType,
      }
    );
  } catch (emailError) {
    console.error(
      "owner application rejected email failed",
      emailError
    );
  }

  return {
    applicationId,
    applicationStatus: "rejected",
    paymentStatus: "refunded",
  };
}

const PLAN_RANK = {
  None: 0,
  Free: 0,
  Basic: 1,
  Premium: 2,
  Pro: 3,
  Elite: 4,
};

function canUpgradeToPlan(
  currentPlan,
  requestedPlan
) {
  const current =
    resolveOwnerPlan(currentPlan);
  const requested =
    resolveOwnerPlan(requestedPlan);

  return (
    (PLAN_RANK[requested] ?? 0) >
    (PLAN_RANK[current] ?? 0)
  );
}

async function submitPaidOwnerUpgradeCore(
  firestore,
  userId,
  { sourceId, requestedPlan }
) {
  const normalizedPlan =
    resolveOwnerPlan(
      requestedPlan
    );

  if (
    ![
      "Basic",
      "Premium",
      "Pro",
      "Elite",
    ].includes(normalizedPlan)
  ) {
    throw new HttpsError(
      "invalid-argument",
      "A valid owner plan is required."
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
  const currentPlan =
    userData.ownerPlan || "None";

  if (
    userData.ownerStatus !==
      "Approved" ||
    userData.isLeagueOwner !== true
  ) {
    throw new HttpsError(
      "failed-precondition",
      "You must be an approved league owner to request a plan upgrade."
    );
  }

  if (
    !canUpgradeToPlan(
      currentPlan,
      normalizedPlan
    )
  ) {
    throw new HttpsError(
      "failed-precondition",
      "Owner plans may only move upward."
    );
  }

  const amountDueCents =
    getAmountDueCents(
      currentPlan,
      normalizedPlan
    );
  const betaMode =
    await isSystemBetaMode(
      firestore
    );

  if (
    amountDueCents > 0 &&
    !sourceId &&
    !betaMode
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Payment is required before submitting a plan upgrade."
    );
  }

  const existingPending =
    await firestore
      .collection(
        "ownerUpgradeRequests"
      )
      .where("uid", "==", userId)
      .where("status", "==", "Pending")
      .where(
        "paymentStatus",
        "==",
        "paid"
      )
      .limit(1)
      .get();

  if (!existingPending.empty) {
    throw new HttpsError(
      "already-exists",
      "You already have a pending upgrade request."
    );
  }

  let squarePaymentId = "";
  let squareCustomerId =
    userData.squareCustomerId || "";

  if (
    amountDueCents > 0 &&
    !betaMode
  ) {
    const paymentResult =
      await chargeApplicationPayment({
        userId,
        userData,
        amountCents: amountDueCents,
        sourceId,
      });

    squarePaymentId =
      paymentResult.squarePaymentId;
    squareCustomerId =
      paymentResult.squareCustomerId;
  }

  const paidViaSquare =
    amountDueCents > 0 &&
    !betaMode &&
    Boolean(squarePaymentId);
  const requestStatus =
    paidViaSquare
      ? "Approved"
      : "Pending";

  const requestRef =
    await firestore
      .collection(
        "ownerUpgradeRequests"
      )
      .add({
        uid: userId,
        username:
          userData.username ||
          userData.email ||
          "",
        email:
          userData.email || "",
        currentPlan,
        requestedPlan:
          normalizedPlan,
        amountPaid: amountDueCents,
        amountDue: amountDueCents,
        squarePaymentId,
        squareCustomerId,
        paymentStatus: "paid",
        status: requestStatus,
        createdAt:
          FieldValue.serverTimestamp(),
        reviewedAt: paidViaSquare
          ? FieldValue.serverTimestamp()
          : null,
        reviewedBy: paidViaSquare
          ? "square_payment"
          : null,
        refundDate: null,
      });

  if (paidViaSquare) {
    const tier =
      getRequestedTier(
        normalizedPlan
      );
    const userPatch =
      buildImmediateSubscriptionActivationPatch(
        tier,
        {
          squareCustomerId,
        }
      );

    await userRef.update(userPatch);

    await trackSubscriptionEvent(
      firestore,
      SUBSCRIPTION_ANALYTICS_EVENTS.SUBSCRIPTION_STARTED,
      {
        userId,
        subscriptionTier: tier,
      }
    );
  } else if (squareCustomerId) {
    await userRef.set(
      { squareCustomerId },
      { merge: true }
    );
  }

  return {
    requestId: requestRef.id,
    amountPaid: amountDueCents,
    paymentStatus: "paid",
    status: requestStatus,
    subscriptionActivated:
      paidViaSquare,
  };
}

async function approveOwnerUpgradeCore(
  firestore,
  requestId,
  reviewerEmail
) {
  const requestRef = firestore
    .collection(
      "ownerUpgradeRequests"
    )
    .doc(requestId);
  const requestSnap =
    await requestRef.get();

  if (!requestSnap.exists) {
    throw new HttpsError(
      "not-found",
      "Upgrade request not found."
    );
  }

  const request =
    requestSnap.data() || {};

  if (request.paymentStatus !== "paid") {
    throw new HttpsError(
      "failed-precondition",
      "Only paid upgrade requests can be approved."
    );
  }

  if (request.status === "Approved") {
    return {
      requestId,
      status: "Approved",
    };
  }

  if (request.status !== "Pending") {
    throw new HttpsError(
      "failed-precondition",
      "Only pending upgrade requests can be approved."
    );
  }

  const tier =
    getRequestedTier(
      request.requestedPlan
    );

  const userPatch =
    buildImmediateSubscriptionActivationPatch(
      tier,
      {
        squareCustomerId:
          request.squareCustomerId ||
          "",
      }
    );

  await firestore
    .collection("users")
    .doc(request.uid)
    .update(userPatch);

  await requestRef.update({
    status: "Approved",
    reviewedAt:
      FieldValue.serverTimestamp(),
    reviewedBy: reviewerEmail,
  });

  await trackSubscriptionEvent(
    firestore,
    SUBSCRIPTION_ANALYTICS_EVENTS.SUBSCRIPTION_STARTED,
    {
      userId: request.uid,
      subscriptionTier: tier,
    }
  );

  return {
    requestId,
    status: "Approved",
  };
}

async function rejectOwnerUpgradeCore(
  firestore,
  requestId,
  reviewerEmail
) {
  const requestRef = firestore
    .collection(
      "ownerUpgradeRequests"
    )
    .doc(requestId);
  const requestSnap =
    await requestRef.get();

  if (!requestSnap.exists) {
    throw new HttpsError(
      "not-found",
      "Upgrade request not found."
    );
  }

  const request =
    requestSnap.data() || {};

  if (request.paymentStatus !== "paid") {
    throw new HttpsError(
      "failed-precondition",
      "Only paid upgrade requests can be rejected."
    );
  }

  if (request.status !== "Pending") {
    throw new HttpsError(
      "failed-precondition",
      "Only pending upgrade requests can be rejected."
    );
  }

  const amountPaid =
    Number(request.amountPaid) ||
    0;

  if (
    request.squarePaymentId &&
    amountPaid > 0
  ) {
    await refundApplicationPayment({
      squarePaymentId:
        request.squarePaymentId,
      amountCents: amountPaid,
    });
  }

  await requestRef.update({
    status: "Rejected",
    paymentStatus: "refunded",
    reviewedAt:
      FieldValue.serverTimestamp(),
    reviewedBy: reviewerEmail,
    refundDate:
      FieldValue.serverTimestamp(),
  });

  return {
    requestId,
    status: "Rejected",
    paymentStatus: "refunded",
  };
}

module.exports = {
  requireAdminEmail,
  submitPaidOwnerApplicationCore,
  approveOwnerApplicationCore,
  rejectOwnerApplicationCore,
  submitPaidOwnerUpgradeCore,
  approveOwnerUpgradeCore,
  rejectOwnerUpgradeCore,
};
