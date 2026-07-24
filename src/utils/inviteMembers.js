import {
  buildLeagueInviteUrl,
  buildProductionLeagueInviteUrl,
} from "../config/appLinks";
import {
  sendLeagueInviteSMSCallable,
  sendLeagueInvitesCallable,
} from "./callableFunctions";
import {
  logSmsInviteStep,
  maskPhoneNumber,
} from "./smsInviteLogging";

export function buildInviteLink(
  leagueCode
) {
  const code = String(
    leagueCode || ""
  )
    .trim()
    .toUpperCase();

  if (!code) {
    return "";
  }

  if (typeof window !== "undefined") {
    return buildLeagueInviteUrl(
      code,
      window.location.origin
    );
  }

  return buildProductionLeagueInviteUrl(
    code
  );
}

export {
  buildLeagueInviteUrl,
  buildProductionLeagueInviteUrl,
} from "../config/appLinks";

export function buildInvitationMessage({
  leagueName,
  ownerName,
  leagueCode,
  joinLink,
  personalMessage = "",
}) {
  const lines = [
    `You're invited to join "${leagueName}" on Saturday Dynasty!`,
    "",
    `League Code: ${leagueCode}`,
  ];

  if (joinLink) {
    lines.push(
      `Join link: ${joinLink}`
    );
  }

  lines.push(
    "",
    "Pick one team from each conference and compete all season long."
  );

  if (personalMessage?.trim()) {
    lines.push(
      "",
      `Message from ${ownerName}:`,
      personalMessage.trim()
    );
  }

  return lines.join("\n");
}

export function buildSmsInvitationBody({
  leagueName,
  leagueCode,
  customMessage = "",
}) {
  const lines = [
    "🏈 You're invited to join my Saturday Dynasty league!",
    "",
    "League:",
    leagueName ||
      "Saturday Dynasty League",
    "",
    "League Code:",
    leagueCode || "",
    "",
    "Join:",
    buildProductionLeagueInviteUrl(
      leagueCode
    ),
  ];

  const trimmedMessage =
    String(
      customMessage || ""
    ).trim();

  if (trimmedMessage) {
    lines.push("", trimmedMessage);
  }

  const body = lines.join("\n");

  if (body.length <= 1600) {
    return body;
  }

  return `${body.slice(0, 1597)}...`;
}

export function parseUsPhoneNumber(
  value = ""
) {
  const digits = String(value)
    .trim()
    .replace(/\D/g, "");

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

export function isValidUsPhoneNumber(
  value = ""
) {
  const normalized =
    parseUsPhoneNumber(value);

  if (!normalized) {
    return false;
  }

  return /^\+1[2-9]\d{9}$/.test(
    normalized
  );
}

export function parseRecipientList(
  value = ""
) {
  return String(value)
    .split(/[\n,;]+/)
    .map((entry) =>
      entry.trim()
    )
    .filter(Boolean);
}

export function parseEmailList(
  value = ""
) {
  const emailPattern =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  return parseRecipientList(
    value
  ).filter((entry) =>
    emailPattern.test(entry)
  );
}

export function parsePhoneList(
  value = ""
) {
  return parseRecipientList(
    value
  )
    .map((entry) =>
      entry.replace(
        /[^\d+]/g,
        ""
      )
    )
    .filter(
      (entry) =>
        entry.length >= 10
    );
}

export function formatMemberCapacity(
  memberCount,
  memberLimit
) {
  const count =
    Number(memberCount) || 0;
  const limit =
    Number(memberLimit) || 0;

  if (limit >= 999999) {
    return `${count} members (unlimited)`;
  }

  return `${count} / ${limit} members`;
}

export function isLeagueAtCapacity(
  memberCount,
  memberLimit
) {
  const count =
    Number(memberCount) || 0;
  const limit =
    Number(memberLimit) || 75;

  if (limit >= 999999) {
    return false;
  }

  return count >= limit;
}

export function isNativeShareSupported() {
  return (
    typeof navigator !==
      "undefined" &&
    typeof navigator.share ===
      "function"
  );
}

export async function sendLeagueInvites({
  leagueId,
  emails = [],
  phoneNumbers = [],
  personalMessage = "",
  joinLink = "",
}) {
  return sendLeagueInvitesCallable({
    leagueId,
    emails,
    phoneNumbers,
    personalMessage,
    joinLink,
  });
}

export function mapEmailInviteError(
  error
) {
  console.error(
    "[sendLeagueInvites] error",
    {
      code: error?.code ?? null,
      message:
        error?.message ?? null,
    },
    error
  );

  const code = String(
    error?.code || ""
  ).replace("functions/", "");
  let message =
    error?.message || "";

  if (
    !code &&
    message
  ) {
    const lowerMessage =
      message.toLowerCase();

    if (
      lowerMessage.includes(
        "authentication is required"
      ) ||
      lowerMessage.includes(
        "invalid authentication token"
      )
    ) {
      return "Please sign in to send email invitations.";
    }

    if (
      lowerMessage.includes(
        "api key"
      ) ||
      lowerMessage.includes(
        "resend api key"
      )
    ) {
      return "Email service is not configured yet. Add a valid Resend API key in Firebase secrets.";
    }

    if (
      lowerMessage.includes("pro")
    ) {
      return "Email invitations require a Pro owner plan or higher.";
    }

    return message;
  }

  if (
    message.toLowerCase() ===
      "internal" ||
    message === "INTERNAL"
  ) {
    message = "";
  }

  switch (code) {
    case "invalid-argument":
      return (
        message ||
        "Enter at least one valid email address."
      );
    case "permission-denied":
      return (
        message ||
        "Email invitations require a Pro owner plan or higher."
      );
    case "not-found":
      return (
        message || "League not found."
      );
    case "failed-precondition":
      return (
        message ||
        "Sending these invitations would exceed your league member limit."
      );
    case "unauthenticated":
      return (
        message ||
        "Please sign in to send email invitations."
      );
    default:
      return (
        message ||
        "Unable to send email invitations. Please try again."
      );
  }
}

export function mapSmsInviteError(
  error
) {
  console.error(
    "[sendLeagueInviteSMS] callable error",
    {
      code: error?.code ?? null,
      message:
        error?.message ?? null,
      details: error?.details ?? null,
      customData:
        error?.customData ?? null,
    },
    error
  );

  const code = String(
    error?.code || ""
  ).replace("functions/", "");
  let message =
    error?.message || "";

  if (
    !code &&
    message
  ) {
    const lowerMessage =
      message.toLowerCase();

    if (
      lowerMessage.includes(
        "authentication is required"
      ) ||
      lowerMessage.includes(
        "invalid authentication token"
      )
    ) {
      return "Please sign in to send SMS invitations.";
    }

    if (
      lowerMessage.includes(
        "elite"
      )
    ) {
      return "SMS invitations are available with an active Elite subscription.";
    }

    if (
      lowerMessage.includes(
        "daily sms limit"
      )
    ) {
      return message;
    }

    if (
      lowerMessage.includes(
        "valid us phone"
      )
    ) {
      return "Please enter a valid US phone number.";
    }

    return message;
  }

  if (
    message.toLowerCase() ===
      "internal" ||
    message === "INTERNAL"
  ) {
    message = "";
  }

  if (
    typeof error?.details ===
      "string" &&
    error.details.trim()
  ) {
    message = error.details;
  }

  switch (code) {
    case "invalid-argument":
      return (
        message ||
        "Please enter a valid US phone number."
      );
    case "permission-denied":
      if (
        message
          .toLowerCase()
          .includes("elite")
      ) {
        return "SMS invitations are available with an active Elite subscription.";
      }

      return (
        message ||
        "You do not have permission to send invitations for this league."
      );
    case "resource-exhausted":
      return (
        message ||
        "Daily SMS limit reached. Try again tomorrow."
      );
    case "not-found":
      return (
        message || "League not found."
      );
    case "unauthenticated":
      return (
        message ||
        "Please sign in to send SMS invitations."
      );
    case "failed-precondition":
      return (
        message ||
        "SMS invitations are not available right now."
      );
    case "internal":
    case "unavailable":
      return (
        message ||
        "The SMS service returned an unexpected error. Check the browser console and Cloud Functions logs."
      );
    default:
      return (
        message ||
        "Unable to send SMS invitation. Please try again."
      );
  }
}

export async function sendLeagueInviteSMS({
  leagueId,
  phoneNumber,
  customMessage = "",
}) {
  logSmsInviteStep(
    "client_send_started",
    {
      leagueId: leagueId || null,
      phoneMasked: maskPhoneNumber(
        phoneNumber
      ),
      customMessageLength: String(
        customMessage || ""
      ).trim().length,
    }
  );

  const result =
    await sendLeagueInviteSMSCallable({
      leagueId,
      phoneNumber,
      customMessage,
    });

  logSmsInviteStep(
    "client_send_completed",
    {
      leagueId: leagueId || null,
      sid: result?.sid || null,
      deliveryStatus:
        result?.status || null,
    }
  );

  return result;
}

export async function copyToClipboard(
  text
) {
  if (
    !text ||
    typeof navigator ===
      "undefined"
  ) {
    return false;
  }

  await navigator.clipboard.writeText(
    text
  );

  return true;
}

export async function shareInvitation({
  title,
  text,
  url,
}) {
  if (!isNativeShareSupported()) {
    throw new Error(
      "Sharing is not supported on this device."
    );
  }

  await navigator.share({
    title,
    text,
    url,
  });
}