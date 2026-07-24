const {
  HttpsError,
} = require("firebase-functions/v2/https");

const TIER_RANK = {
  free: 0,
  basic: 1,
  premium: 2,
  pro: 3,
  elite: 4,
};

const OWNER_PLAN_TO_TIER = {
  None: "free",
  Basic: "basic",
  Premium: "premium",
  Pro: "pro",
  Elite: "elite",
};

const INVITE_CHANNELS = {
  email: {
    permissionKey: "canSendEmailInvites",
    deniedMessage:
      "Email invitations require a Pro owner plan or higher.",
  },
  sms: {
    permissionKey: "canSendTextInvites",
    deniedMessage:
      "SMS invitations require an active Elite subscription.",
  },
};

function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase();
}

function resolveUserTier(userData = {}) {
  let tier = "free";

  if (userData.subscriptionTier) {
    tier = userData.subscriptionTier;
  } else if (userData.ownerPlan) {
    tier =
      OWNER_PLAN_TO_TIER[
        userData.ownerPlan
      ] || "free";
  }

  return String(tier).toLowerCase();
}

function tierAtLeast(
  tier,
  minimumTier
) {
  return (
    (TIER_RANK[tier] ?? 0) >=
    (TIER_RANK[minimumTier] ?? 0)
  );
}

function getInviteAccessForUser(
  userData = {}
) {
  const tier =
    resolveUserTier(userData);

  return {
    tier,
    canCopyInviteLink:
      tierAtLeast(
        tier,
        "premium"
      ),
    canNativeShare: tierAtLeast(
      tier,
      "premium"
    ),
    canSendEmailInvites:
      tierAtLeast(tier, "pro"),
    canSendTextInvites:
      tierAtLeast(
        tier,
        "elite"
      ),
  };
}

function isLeagueOwner({
  league = {},
  userId,
  userEmail,
}) {
  const normalizedEmail =
    normalizeEmail(userEmail);

  return (
    league.ownerId === userId ||
    normalizeEmail(
      league.owner
    ) === normalizedEmail
  );
}

function assertInvitePermission({
  userData = {},
  league = {},
  userId,
  userEmail,
  channel,
}) {
  const channelConfig =
    INVITE_CHANNELS[channel];

  if (!channelConfig) {
    throw new HttpsError(
      "invalid-argument",
      "Unsupported invitation channel."
    );
  }

  if (
    !isLeagueOwner({
      league,
      userId,
      userEmail,
    })
  ) {
    const ownerMessage =
      channel === "sms"
        ? "Only the league owner can send SMS invitations."
        : "Only the league owner can send invitations.";

    throw new HttpsError(
      "permission-denied",
      ownerMessage
    );
  }

  const inviteAccess =
    getInviteAccessForUser(
      userData
    );

  if (
    !inviteAccess[
      channelConfig.permissionKey
    ]
  ) {
    throw new HttpsError(
      "permission-denied",
      channelConfig.deniedMessage
    );
  }

  return inviteAccess;
}

module.exports = {
  TIER_RANK,
  OWNER_PLAN_TO_TIER,
  INVITE_CHANNELS,
  normalizeEmail,
  resolveUserTier,
  tierAtLeast,
  getInviteAccessForUser,
  isLeagueOwner,
  assertInvitePermission,
};
