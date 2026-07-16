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
  buildSubscriptionUserPatch,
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
        applicationStatus:
          "pending_review",
        status: "Pending",
        submittedAt:
          FieldValue.serverTimestamp(),
        reviewedAt: null,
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

  if (squareCustomerId) {
    await userRef.set(
      { squareCustomerId },
      { merge: true }
    );
  }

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

  return {
    applicationId: applicationRef.id,
    amountPaid: amountDueCents,
    paymentStatus: "paid",
    applicationStatus:
      "pending_review",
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

  const startDate = new Date();
  const endDate = new Date(startDate);
  endDate.setFullYear(
    endDate.getFullYear() + 1
  );

  const userPatch =
    buildSubscriptionUserPatch(
      tier,
      {
        squareCustomerId:
          application.squareCustomerId ||
          "",
        squareSubscriptionId: "",
        subscriptionStartDate:
          startDate,
        subscriptionEndDate:
          endDate,
        subscriptionStatus: "active",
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

module.exports = {
  requireAdminEmail,
  submitPaidOwnerApplicationCore,
  approveOwnerApplicationCore,
  rejectOwnerApplicationCore,
};
