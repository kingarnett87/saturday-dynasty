import {
  getFunctions,
  httpsCallable,
} from "firebase/functions";

import { app } from "../firebase";

const REGION = "us-central1";

function getInviteFunctions() {
  return getFunctions(
    app,
    REGION
  );
}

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

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://saturday-dynasty.web.app";

  return `${origin}/join-league?code=${encodeURIComponent(code)}`;
}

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

export function buildSmsInvitationBody(
  options
) {
  const fullMessage =
    buildInvitationMessage(
      options
    );

  if (fullMessage.length <= 320) {
    return fullMessage;
  }

  return `${fullMessage.slice(0, 317)}...`;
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
}) {
  const functions =
    getInviteFunctions();
  const sendInvites =
    httpsCallable(
      functions,
      "sendLeagueInvites"
    );

  const result =
    await sendInvites({
      leagueId,
      emails,
      phoneNumbers,
      personalMessage,
    });

  return result.data;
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
