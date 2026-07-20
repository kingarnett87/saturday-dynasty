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
      }),
    }
  );

  if (!response.ok) {
    const errorBody =
      await response.text();
    throw new Error(
      `Email send failed (${response.status}): ${errorBody}`
    );
  }

  return response.json();
}

async function sendSms({
  to,
  body,
}) {
  const accountSid =
    process.env.TWILIO_ACCOUNT_SID;
  const authToken =
    process.env.TWILIO_AUTH_TOKEN;
  const fromNumber =
    process.env.TWILIO_FROM_NUMBER;

  if (
    !accountSid ||
    !authToken ||
    !fromNumber
  ) {
    throw new HttpsError(
      "failed-precondition",
      "SMS invitations are not configured yet. Contact support."
    );
  }

  const credentials = Buffer.from(
    `${accountSid}:${authToken}`
  ).toString("base64");

  const params =
    new URLSearchParams({
      To: to,
      From: fromNumber,
      Body: body,
    });

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type":
          "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    }
  );

  if (!response.ok) {
    const errorBody =
      await response.text();
    throw new Error(
      `SMS send failed (${response.status}): ${errorBody}`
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

function normalizePhoneList(
  phoneNumbers = []
) {
  return [
    ...new Set(
      (Array.isArray(phoneNumbers)
        ? phoneNumbers
        : []
      )
        .map((entry) =>
          String(entry || "").replace(
            /[^\d+]/g,
            ""
          )
        )
        .filter(
          (entry) =>
            entry.length >= 10
        )
    ),
  ];
}

function buildSmsBody({
  leagueName,
  ownerName,
  leagueCode,
  joinLink,
  personalMessage,
}) {
  const lines = [
    `Join "${leagueName}" on Saturday Dynasty.`,
    `Code: ${leagueCode}`,
    joinLink
      ? `Link: ${joinLink}`
      : null,
    personalMessage?.trim()
      ? `${ownerName}: ${personalMessage.trim()}`
      : null,
  ].filter(Boolean);

  const body = lines.join(" ");

  if (body.length <= 320) {
    return body;
  }

  return `${body.slice(0, 317)}...`;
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
  const normalizedPhones =
    normalizePhoneList(
      phoneNumbers
    );

  if (
    normalizedEmails.length ===
      0 &&
    normalizedPhones.length === 0
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Provide at least one email address or phone number."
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

  if (
    normalizedPhones.length > 0 &&
    !inviteAccess.canSendTextInvites
  ) {
    throw new HttpsError(
      "permission-denied",
      "SMS invitations require an Elite owner plan."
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
    normalizedEmails.length +
    normalizedPhones.length;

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
  let smsSent = 0;
  const failures = [];

  for (const email of normalizedEmails) {
    try {
      await sendEmail({
        to: email,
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

  for (const phone of normalizedPhones) {
    try {
      await sendSms({
        to: phone,
        body: buildSmsBody({
          leagueName,
          ownerName,
          leagueCode,
          joinLink:
            resolvedJoinLink,
          personalMessage,
        }),
      });
      smsSent += 1;
    } catch (error) {
      failures.push({
        target: phone,
        channel: "sms",
        message:
          error.message ||
          "SMS failed",
      });
    }
  }

  if (
    emailsSent === 0 &&
    smsSent === 0
  ) {
    throw new HttpsError(
      "internal",
      failures[0]?.message ||
        "Unable to send invitations."
    );
  }

  return {
    emailsSent,
    smsSent,
    failures,
  };
}

module.exports = {
  getInviteAccessForUser,
  sendLeagueInvitesCore,
};
