const LOG_PREFIX =
  "[sendLeagueInviteSMS]";

export function logSmsInviteStep(
  step,
  details = {}
) {
  console.info(LOG_PREFIX, {
    step,
    at: new Date().toISOString(),
    ...details,
  });
}

export function maskPhoneNumber(
  phoneNumber
) {
  const digits = String(
    phoneNumber || ""
  ).replace(/\D/g, "");

  if (digits.length < 4) {
    return null;
  }

  return `***${digits.slice(-4)}`;
}
