const CACHE_TTL_MS = 60 * 1000;

const cacheByLeagueId = new Map();

export function getLeaderboardCache(
  leagueId
) {
  const entry =
    cacheByLeagueId.get(leagueId);

  if (!entry) {
    return null;
  }

  if (
    Date.now() - entry.timestamp >
    CACHE_TTL_MS
  ) {
    cacheByLeagueId.delete(leagueId);
    return null;
  }

  return entry;
}

export function setLeaderboardCache(
  leagueId,
  snapshot
) {
  cacheByLeagueId.set(leagueId, {
    ...snapshot,
    timestamp: Date.now(),
  });
}

export function clearLeaderboardCache(
  leagueId = null
) {
  if (leagueId) {
    cacheByLeagueId.delete(leagueId);
    return;
  }

  cacheByLeagueId.clear();
}
