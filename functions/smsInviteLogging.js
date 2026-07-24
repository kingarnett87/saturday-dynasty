const { logger } = require("firebase-functions");

const LOG_LABEL =
  "sendLeagueInviteSMS step";

function maskPhoneNumber(phoneNumber) {
  const digits = String(
    phoneNumber || ""
  ).replace(/\D/g, "");

  if (digits.length < 4) {
    return null;
  }

  return `***${digits.slice(-4)}`;
}

function maskAccountSid(accountSid) {
  const value = String(
    accountSid || ""
  ).trim();

  if (!value) {
    return null;
  }

  if (value.length <= 8) {
    return `${value.slice(0, 2)}…`;
  }

  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

function maskFromNumber(fromNumber) {
  const value = String(
    fromNumber || ""
  ).trim();

  if (!value) {
    return null;
  }

  if (value.length <= 4) {
    return value;
  }

  return `…${value.slice(-4)}`;
}

function logSmsInviteStep(
  step,
  details = {}
) {
  logger.info(LOG_LABEL, {
    step,
    ...details,
  });
}

module.exports = {
  logSmsInviteStep,
  maskPhoneNumber,
  maskAccountSid,
  maskFromNumber,
};
