const CACHE_TTL_MS = 60 * 1000;

const cacheByKey = new Map();

function buildCacheKey(
  leagueId,
  authUid
) {
  return `${leagueId}:${authUid || "anonymous"}`;
}

export function getLeaderboardCache(
  leagueId,
  authUid = null
) {
  const entry = cacheByKey.get(
    buildCacheKey(
      leagueId,
      authUid
    )
  );

  if (!entry) {
    return null;
  }

  if (
    Date.now() - entry.timestamp >
    CACHE_TTL_MS
  ) {
    cacheByKey.delete(
      buildCacheKey(
        leagueId,
        authUid
      )
    );
    return null;
  }

  if (
    authUid &&
    entry.authUid &&
    entry.authUid !== authUid
  ) {
    return null;
  }

  return entry;
}

export function setLeaderboardCache(
  leagueId,
  authUid,
  snapshot
) {
  cacheByKey.set(
    buildCacheKey(
      leagueId,
      authUid
    ),
    {
      ...snapshot,
      authUid:
        authUid || null,
      timestamp: Date.now(),
    }
  );
}

export function clearLeaderboardCache(
  leagueId = null,
  authUid = null
) {
  if (!leagueId) {
    cacheByKey.clear();
    return;
  }

  if (authUid) {
    cacheByKey.delete(
      buildCacheKey(
        leagueId,
        authUid
      )
    );
    return;
  }

  for (const key of cacheByKey.keys()) {
    if (
      key.startsWith(`${leagueId}:`)
    ) {
      cacheByKey.delete(key);
    }
  }
}
