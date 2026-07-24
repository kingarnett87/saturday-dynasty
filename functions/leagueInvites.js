const { HttpsError } = require("firebase-functions/v2/https");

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

function resolveUserTier(userData = {}) {
  if (userData.subscriptionTier) {
    return userData.subscriptionTier;
  }

  return (
    OWNER_PLAN_TO_TIER[
      userData.ownerPlan
    ] || "free"
  );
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

async function sendEmail({
  to,
  subject,
  html,
  replyTo = null,
}) {
  const apiKey =
    process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(
      "[leagueInvites] email skipped — no RESEND_API_KEY",
      { to, subject }
    );
    return { skipped: true };
  }

  const from =
    process.env.SUBSCRIPTION_EMAIL_FROM ||
    "Saturday Dynasty <notifications@saturdaydynasty.com>";

  const response = await fetch(
    "https://api.resend.com/emails",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type":
          "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
        ...(replyTo
          ? { reply_to: replyTo }
          : {}),
      }),
    }
  );

  if (!response.ok) {
    const errorBody =
      await response.text();
    let resendMessage = errorBody;

    try {
      const parsed = JSON.parse(errorBody);
      resendMessage =
        parsed?.message ||
        errorBody;
    } catch {
      // keep raw body
    }

    if (
      response.status === 401 &&
      String(resendMessage)
        .toLowerCase()
        .includes("api key")
    ) {
      throw new HttpsError(
        "failed-precondition",
        "Email service is not configured. Update the Resend API key in Firebase secrets."
      );
    }

    throw new HttpsError(
      "failed-precondition",
      resendMessage ||
        `Email send failed (${response.status}).`
    );
  }

  return response.json();
}

function buildInviteEmailHtml({
  leagueName,
  ownerName,
  leagueCode,
  joinLink,
  personalMessage,
}) {
  const personalBlock =
    personalMessage?.trim()
      ? `<p><strong>Message from ${ownerName}:</strong><br>${personalMessage.trim()}</p>`
      : "";

  return `
    <p>You've been invited to join <strong>${leagueName}</strong> on Saturday Dynasty.</p>
    <p><strong>League Code:</strong> ${leagueCode}</p>
    <p><a href="${joinLink}">Join this league</a></p>
    ${personalBlock}
    <p>Pick one team from each conference and compete all season long.</p>
  `;
}

function normalizeEmailList(
  emails = []
) {
  const emailPattern =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  return [
    ...new Set(
      (Array.isArray(emails)
        ? emails
        : []
      )
        .map((entry) =>
          String(entry || "")
            .trim()
            .toLowerCase()
        )
        .filter((entry) =>
          emailPattern.test(entry)
        )
    ),
  ];
}

async function sendLeagueInvitesCore(
  firestore,
  userId,
  userEmail,
  {
    leagueId,
    emails = [],
    phoneNumbers = [],
    personalMessage = "",
    joinLink = "",
  }
) {
  if (!leagueId) {
    throw new HttpsError(
      "invalid-argument",
      "A league ID is required."
    );
  }

  const normalizedEmails =
    normalizeEmailList(emails);
  const phoneNumbersProvided =
    Array.isArray(phoneNumbers)
      ? phoneNumbers.filter(
          (entry) =>
            String(entry || "").trim()
        )
      : [];

  if (
    phoneNumbersProvided.length > 0
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Use sendLeagueInviteSMS for text invitations."
    );
  }

  if (
    normalizedEmails.length === 0
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Provide at least one email address."
    );
  }

  const [userSnap, leagueSnap] =
    await Promise.all([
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
  const inviteAccess =
    getInviteAccessForUser(
      userData
    );

  const isOwner =
    league.owner === userEmail ||
    league.ownerId === userId;

  if (!isOwner) {
    throw new HttpsError(
      "permission-denied",
      "Only the league owner can send invitations."
    );
  }

  if (
    normalizedEmails.length > 0 &&
    !inviteAccess.canSendEmailInvites
  ) {
    throw new HttpsError(
      "permission-denied",
      "Email invitations require a Pro owner plan or higher."
    );
  }

  const memberCount = Array.isArray(
    league.members
  )
    ? league.members.length
    : 0;
  const memberLimit =
    Number(league.memberLimit) ||
    75;
  const inviteTotal =
    normalizedEmails.length;

  if (
    memberLimit < 999999 &&
    memberCount + inviteTotal >
      memberLimit
  ) {
    throw new HttpsError(
      "failed-precondition",
      "Sending these invitations would exceed your league member limit."
    );
  }

  const leagueName =
    league.leagueName ||
    "Saturday Dynasty League";
  const leagueCode =
    league.leagueCode || "";
  const ownerName =
    league.ownerUsername ||
    userData.username ||
    userEmail?.split("@")[0] ||
    "League Owner";
  const resolvedJoinLink =
    joinLink ||
    `https://saturday-dynasty.web.app/join-league?code=${encodeURIComponent(
      leagueCode
    )}`;

  let emailsSent = 0;
  const failures = [];

  for (const email of normalizedEmails) {
    try {
      await sendEmail({
        to: email,
        replyTo: userEmail || null,
        subject: `You're invited to ${leagueName} on Saturday Dynasty`,
        html: buildInviteEmailHtml(
          {
            leagueName,
            ownerName,
            leagueCode,
            joinLink:
              resolvedJoinLink,
            personalMessage,
          }
        ),
      });
      emailsSent += 1;
    } catch (error) {
      failures.push({
        target: email,
        channel: "email",
        message:
          error.message ||
          "Email failed",
      });
    }
  }

  if (emailsSent === 0) {
    throw new HttpsError(
      "internal",
      failures[0]?.message ||
        "Unable to send invitations."
    );
  }

  return {
    emailsSent,
    smsSent: 0,
    failures,
  };
}

module.exports = {
  getInviteAccessForUser,
  sendLeagueInvitesCore,
};
