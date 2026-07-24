const twilio = require("twilio");
const { HttpsError } = require("firebase-functions/v2/https");
const { logger } = require("firebase-functions");
const {
  FieldValue,
  Timestamp,
} = require("firebase-admin/firestore");
const {
  logSmsInviteStep,
  maskPhoneNumber,
  maskAccountSid,
  maskFromNumber,
} = require("./smsInviteLogging");

const LEAGUE_SMS_DAILY_LIMIT = 20;
const OWNER_SMS_DAILY_LIMIT = 50;
const SMS_MAX_LENGTH = 1600;
const {
  buildLeagueInviteUrl,
} = require("./appLinks");
const {
  assertInvitePermission,
} = require("./inviteAuthorization");

function normalizeUsPhoneNumber(
  phoneNumber
) {
  const digits = String(
    phoneNumber || ""
  ).replace(/\D/g, "");

  if (digits.length === 10) {
    return `+1${digits}`;
  }

  if (
    digits.length === 11 &&
    digits.startsWith("1")
  ) {
    return `+${digits}`;
  }

  return null;
}

function isValidUsPhoneNumber(
  phoneNumber
) {
  const normalized =
    normalizeUsPhoneNumber(
      phoneNumber
    );

  if (!normalized) {
    return null;
  }

  return /^\+1[2-9]\d{9}$/.test(
    normalized
  )
    ? normalized
    : null;
}

function buildInviteSmsBody({
  leagueName,
  leagueCode,
  customMessage = "",
}) {
  const lines = [
    "🏈 You're invited to join my Saturday Dynasty league!",
    "",
    "League:",
    leagueName,
    "",
    "League Code:",
    leagueCode,
    "",
    "Join:",
    buildLeagueInviteUrl(leagueCode),
  ];

  const trimmedMessage =
    String(
      customMessage || ""
    ).trim();

  if (trimmedMessage) {
    lines.push("", trimmedMessage);
  }

  const body = lines.join("\n");

  if (body.length > SMS_MAX_LENGTH) {
    throw new HttpsError(
      "invalid-argument",
      `Invitation message must be ${SMS_MAX_LENGTH} characters or fewer.`
    );
  }

  return body;
}

function getStartOfUtcDay(date = new Date()) {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate()
    )
  );
}

async function countSmsInvitesSince(
  firestore,
  filters,
  since
) {
  let query = firestore
    .collection("smsInvites")
    .where(
      "timestamp",
      ">=",
      Timestamp.fromDate(since)
    );

  if (filters.leagueId) {
    query = query.where(
      "leagueId",
      "==",
      filters.leagueId
    );
  }

  if (filters.ownerUid) {
    query = query.where(
      "ownerUid",
      "==",
      filters.ownerUid
    );
  }

  const snapshot = await query.get();
  return snapshot.size;
}

async function assertWithinRateLimits(
  firestore,
  {
    leagueId,
    ownerUid,
  }
) {
  const since =
    getStartOfUtcDay();

  const [
    leagueCount,
    ownerCount,
  ] = await Promise.all([
    countSmsInvitesSince(
      firestore,
      { leagueId },
      since
    ),
    countSmsInvitesSince(
      firestore,
      { ownerUid },
      since
    ),
  ]);

  if (
    leagueCount >=
    LEAGUE_SMS_DAILY_LIMIT
  ) {
    throw new HttpsError(
      "resource-exhausted",
      "This league has reached its daily SMS limit (20). Try again tomorrow."
    );
  }

  if (
    ownerCount >=
    OWNER_SMS_DAILY_LIMIT
  ) {
    throw new HttpsError(
      "resource-exhausted",
      "You have reached your daily SMS limit (50). Try again tomorrow."
    );
  }
}

async function logSmsInvite(
  firestore,
  {
    ownerUid,
    leagueId,
    phoneNumber,
    messageSid,
    deliveryStatus,
  }
) {
  await firestore
    .collection("smsInvites")
    .add({
      ownerUid,
      leagueId,
      phoneNumber,
      timestamp:
        FieldValue.serverTimestamp(),
      messageSid,
      deliveryStatus,
    });
}

function logUnexpectedError(
  step,
  error,
  context = {}
) {
  logger.error(
    "sendLeagueInviteSMS failed",
    {
      step,
      message: error?.message,
      stack: error?.stack,
      code: error?.code,
      status: error?.status,
      ...context,
    }
  );
}

function toHttpsError(
  error,
  step
) {
  if (error instanceof HttpsError) {
    return error;
  }

  const message =
    error?.message ||
    `Unable to complete SMS invitation during ${step}.`;

  if (
    error?.code === 21211 ||
    error?.code === 21614
  ) {
    return new HttpsError(
      "invalid-argument",
      "Enter a valid US phone number."
    );
  }

  if (
    typeof message === "string" &&
    message.includes(
      "requires an index"
    )
  ) {
    return new HttpsError(
      "failed-precondition",
      "SMS rate limiting is not fully configured. Contact support."
    );
  }

  if (
    error?.code ===
      "failed-precondition" ||
    error?.code === 9
  ) {
    return new HttpsError(
      "failed-precondition",
      message
    );
  }

  if (
    error?.code ===
      "permission-denied" ||
    error?.code === 7
  ) {
    return new HttpsError(
      "permission-denied",
      message
    );
  }

  if (
    error?.code === "not-found" ||
    error?.code === 5
  ) {
    return new HttpsError(
      "not-found",
      message
    );
  }

  return new HttpsError(
    "failed-precondition",
    message
  );
}

async function sendLeagueInviteSMSCore(
  firestore,
  {
    userId,
    userEmail,
    leagueId,
    phoneNumber,
    customMessage = "",
    twilioConfig = {},
  }
) {
  const logContext = {
    userId: userId || null,
    leagueId: leagueId || null,
  };

  try {
    logSmsInviteStep(
      "core_started",
      logContext
    );

    if (!userId) {
      throw new HttpsError(
        "unauthenticated",
        "Authentication is required."
      );
    }

    if (!leagueId) {
      throw new HttpsError(
        "invalid-argument",
        "A league ID is required."
      );
    }

    const normalizedPhone =
      isValidUsPhoneNumber(
        phoneNumber
      );

    logSmsInviteStep(
      "phone_normalized",
      {
        ...logContext,
        rawPhoneMasked: maskPhoneNumber(
          phoneNumber
        ),
        normalizedPhoneMasked:
          maskPhoneNumber(
            normalizedPhone
          ),
        isValid: Boolean(
          normalizedPhone
        ),
      }
    );

    if (!normalizedPhone) {
      throw new HttpsError(
        "invalid-argument",
        "Enter a valid US phone number."
      );
    }

    logSmsInviteStep(
      "input_validation_passed",
      {
        ...logContext,
        phoneMasked: maskPhoneNumber(
          normalizedPhone
        ),
        customMessageLength:
          String(
            customMessage || ""
          ).trim().length,
      }
    );

    const [
      userSnap,
      leagueSnap,
    ] = await Promise.all([
      firestore
        .collection("users")
        .doc(userId)
        .get(),
      firestore
        .collection("leagues")
        .doc(leagueId)
        .get(),
    ]);

    if (!userSnap.exists) {
      throw new HttpsError(
        "not-found",
        "User profile not found."
      );
    }

    if (!leagueSnap.exists) {
      throw new HttpsError(
        "not-found",
        "League not found."
      );
    }

    const userData =
      userSnap.data() || {};
    const league =
      leagueSnap.data() || {};

    logSmsInviteStep(
      "league_loaded",
      {
        ...logContext,
        leagueName:
          league.leagueName ||
          null,
        leagueCode:
          league.leagueCode ||
          null,
        ownerId:
          league.ownerId || null,
        subscriptionTier:
          userData.subscriptionTier ||
          null,
        subscriptionStatus:
          userData.subscriptionStatus ||
          null,
        ownerPlan:
          userData.ownerPlan || null,
      }
    );

    const inviteAccess =
      assertInvitePermission({
        userData,
        league,
        userId,
        userEmail,
        channel: "sms",
      });

    logSmsInviteStep(
      "elite_subscription_verified",
      {
        ...logContext,
        resolvedTier:
          inviteAccess.tier,
        subscriptionTier:
          userData.subscriptionTier ||
          null,
        subscriptionStatus:
          userData.subscriptionStatus ||
          null,
        ownerPlan:
          userData.ownerPlan || null,
        ownerStatus:
          userData.ownerStatus ||
          null,
      }
    );

    logSmsInviteStep(
      "owner_verified",
      logContext
    );

    await assertWithinRateLimits(
      firestore,
      {
        leagueId,
        ownerUid: userId,
      }
    );

    logSmsInviteStep(
      "rate_limits_passed",
      logContext
    );

    const {
      accountSid,
      authToken,
      fromNumber,
    } = twilioConfig;

    if (
      !accountSid ||
      !authToken ||
      !fromNumber
    ) {
      logSmsInviteStep(
        "twilio_config_missing",
        {
          ...logContext,
          accountSidConfigured:
            Boolean(accountSid),
          authTokenConfigured:
            Boolean(authToken),
          fromNumberConfigured:
            Boolean(fromNumber),
        }
      );

      throw new HttpsError(
        "failed-precondition",
        "SMS invitations are not configured yet. Contact support."
      );
    }

    logSmsInviteStep(
      "twilio_config_loaded",
      {
        ...logContext,
        accountSidMasked:
          maskAccountSid(accountSid),
        fromNumberMasked:
          maskFromNumber(fromNumber),
        authTokenConfigured:
          Boolean(authToken),
      }
    );

    const leagueName =
      league.leagueName ||
      "Saturday Dynasty League";
    const leagueCode =
      league.leagueCode || "";
    const smsBody = buildInviteSmsBody(
      {
        leagueName,
        leagueCode,
        customMessage,
      }
    );

    const client = twilio(
      accountSid,
      authToken
    );

    logSmsInviteStep(
      "twilio_client_initialized",
      {
        ...logContext,
        fromNumberMasked:
          maskFromNumber(fromNumber),
        smsBodyLength:
          smsBody.length,
      }
    );

    logSmsInviteStep(
      "twilio_messages_create_called",
      {
        ...logContext,
        phoneMasked: maskPhoneNumber(
          normalizedPhone
        ),
      }
    );

    let message;

    try {
      message =
        await client.messages.create(
          {
            body: smsBody,
            from: fromNumber,
            to: normalizedPhone,
          }
        );
    } catch (twilioError) {
      logSmsInviteStep(
        "twilio_error",
        {
          ...logContext,
          phoneMasked: maskPhoneNumber(
            normalizedPhone
          ),
          errorCode:
            twilioError?.code || null,
          errorMessage:
            twilioError?.message ||
            null,
          errorStatus:
            twilioError?.status ||
            null,
        }
      );

      if (
        twilioError?.code === 21211 ||
        twilioError?.code === 21614
      ) {
        throw new HttpsError(
          "invalid-argument",
          "Enter a valid US phone number."
        );
      }

      throw new HttpsError(
        "failed-precondition",
        twilioError?.message
          ? `SMS delivery failed: ${twilioError.message}`
          : "Unable to send SMS invitation. Please try again later."
      );
    }

    logSmsInviteStep(
      "twilio_response_received",
      {
        ...logContext,
        phoneMasked: maskPhoneNumber(
          normalizedPhone
        ),
        messageSid:
          message.sid || null,
        deliveryStatus:
          message.status || null,
      }
    );

    await logSmsInvite(firestore, {
      ownerUid: userId,
      leagueId,
      phoneNumber: normalizedPhone,
      messageSid: message.sid,
      deliveryStatus:
        message.status,
    });

    return {
      success: true,
      sid: message.sid,
      status: message.status,
    };
  } catch (error) {
    logUnexpectedError(
      "sendLeagueInviteSMSCore",
      error,
      logContext
    );

    if (error instanceof HttpsError) {
      throw error;
    }

    throw toHttpsError(
      error,
      "sendLeagueInviteSMSCore"
    );
  }
}

module.exports = {
  LEAGUE_SMS_DAILY_LIMIT,
  OWNER_SMS_DAILY_LIMIT,
  buildInviteSmsBody,
  isValidUsPhoneNumber,
  sendLeagueInviteSMSCore,
};
