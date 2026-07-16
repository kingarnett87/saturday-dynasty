let cachedFlagshipKey = null;
let cachedFlagshipStatus = undefined;

export function buildFlagshipCacheKey({
  uid,
  isBetaMode,
  userDoc,
}) {
  return [
    uid || "",
    isBetaMode ? "beta" : "live",
    userDoc?.officialLeaguePicksConfirmed
      ? "confirmed"
      : "pending",
    userDoc?.hasCompletedOfficialPicks
      ? "complete"
      : "incomplete",
  ].join(":");
}

export function getCachedFlagshipStatus() {
  return cachedFlagshipStatus;
}

export function setCachedFlagshipStatus(
  key,
  status
) {
  cachedFlagshipKey = key;
  cachedFlagshipStatus = status;
}

export function invalidateFlagshipStatusCache() {
  cachedFlagshipKey = null;
  cachedFlagshipStatus = undefined;
}

export function readFlagshipCache(
  cacheKey
) {
  if (
    cachedFlagshipKey === cacheKey &&
    cachedFlagshipStatus !== undefined
  ) {
    return cachedFlagshipStatus;
  }

  return undefined;
}
