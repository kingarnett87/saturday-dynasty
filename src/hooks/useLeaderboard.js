import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  clearLeaderboardCache,
  getLeaderboardCache,
  setLeaderboardCache,
} from "../utils/leaderboardCache";
import {
  enrichLeaderboardPlayersWithProfiles,
  fetchAuthenticatedMemberRank,
  fetchLeaderboardPage,
  fetchLeagueDocument,
  getLeaderboardMemberCount,
  LEADERBOARD_PAGE_SIZE,
  mapMemberDocToLeaderboardPlayer,
} from "../utils/leaderboardQuery";
import {
  isOfficialLeague,
} from "../utils/officialLeague";
import {
  getUserFacingError,
} from "../utils/userFacingError";

function stripInternalPlayerFields(
  player
) {
  const {
    needsProfile,
    memberData,
    ...displayPlayer
  } = player;

  return displayPlayer;
}

function mapDocsToPlayers({
  docs,
  leagueOwnerEmail,
  hideOwner,
}) {
  return docs.map((memberDoc) => {
    const memberData =
      memberDoc.data();

    return {
      ...mapMemberDocToLeaderboardPlayer(
        {
          memberUid: memberDoc.id,
          memberData,
          leagueOwnerEmail,
          hideOwner,
        }
      ),
      memberData,
    };
  });
}

export function useLeaderboard(
  leagueId,
  currentUser
) {
  const [league, setLeague] =
    useState(null);
  const [
    players,
    setPlayers,
  ] = useState([]);
  const [
    yourRank,
    setYourRank,
  ] = useState(null);
  const [
    initialLoading,
    setInitialLoading,
  ] = useState(true);
  const [
    loadingMore,
    setLoadingMore,
  ] = useState(false);
  const [hasMore, setHasMore] =
    useState(true);
  const [loadMoreError, setLoadMoreError] =
    useState(null);
  const [error, setError] =
    useState(null);

  const lastVisibleDocRef =
    useRef(null);
  const loadingMoreRef =
    useRef(false);
  const hasMoreRef = useRef(true);
  const leagueMetaRef = useRef({
    leagueOwnerEmail: null,
    hideOwner: false,
  });
  const playersRef = useRef([]);
  const yourRankRef = useRef(null);
  const leagueRef = useRef(null);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  useEffect(() => {
    yourRankRef.current = yourRank;
  }, [yourRank]);

  useEffect(() => {
    leagueRef.current = league;
  }, [league]);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  const memberCount =
    getLeaderboardMemberCount(
      league
    ) ?? players.length;

  const persistCache =
    useCallback(
      (snapshot) => {
        if (!leagueId) {
          return;
        }

        setLeaderboardCache(
          leagueId,
          currentUser?.uid ?? null,
          snapshot
        );
      },
      [currentUser?.uid, leagueId]
    );

  const applyProfileEnrichment =
    useCallback(
      async (
        nextPlayers,
        append = false
      ) => {
        try {
          const enriched =
            await enrichLeaderboardPlayersWithProfiles(
              nextPlayers
            );

          const displayPlayers =
            enriched.map(
              stripInternalPlayerFields
            );

          setPlayers((current) => {
            const baseIndex = append
              ? current.length
              : 0;
            const rankedDisplayPlayers =
              displayPlayers.map(
                (player, index) => ({
                  ...player,
                  currentRank:
                    player.currentRank ??
                    baseIndex +
                      index +
                      1,
                })
              );
            const existingIds =
              new Set(
                current.map(
                  (player) =>
                    player.id
                )
              );
            const uniqueDisplayPlayers =
              rankedDisplayPlayers.filter(
                (player) =>
                  !existingIds.has(
                    player.id
                  )
              );
            const merged = append
              ? [
                  ...current,
                  ...uniqueDisplayPlayers,
                ]
              : rankedDisplayPlayers;

            persistCache({
              league:
                leagueRef.current,
              players: merged,
              yourRank:
                yourRankRef.current,
              authUid:
                currentUser?.uid ??
                null,
              hasMore:
                hasMoreRef.current,
              lastVisibleDoc:
                lastVisibleDocRef.current,
              leagueMeta:
                leagueMetaRef.current,
            });

            return merged;
          });
        } catch (profileError) {
          console.warn(
            "[Leaderboard] profile enrichment failed",
            profileError
          );

          const fallbackPlayers =
            nextPlayers.map(
              stripInternalPlayerFields
            );

          setPlayers((current) => {
            const baseIndex = append
              ? current.length
              : 0;
            const rankedFallbackPlayers =
              fallbackPlayers.map(
                (player, index) => ({
                  ...player,
                  currentRank:
                    player.currentRank ??
                    baseIndex +
                      index +
                      1,
                })
              );
            const existingIds =
              new Set(
                current.map(
                  (player) =>
                    player.id
                )
              );
            const uniqueFallbackPlayers =
              rankedFallbackPlayers.filter(
                (player) =>
                  !existingIds.has(
                    player.id
                  )
              );
            const merged = append
              ? [
                  ...current,
                  ...uniqueFallbackPlayers,
                ]
              : rankedFallbackPlayers;

            persistCache({
              league:
                leagueRef.current,
              players: merged,
              yourRank:
                yourRankRef.current,
              authUid:
                currentUser?.uid ??
                null,
              hasMore:
                hasMoreRef.current,
              lastVisibleDoc:
                lastVisibleDocRef.current,
              leagueMeta:
                leagueMetaRef.current,
            });

            return merged;
          });
        }
      },
      [currentUser?.uid, persistCache]
    );

  const loadInitial =
    useCallback(async (
      forceRefresh = false
    ) => {
      if (!leagueId) {
        return;
      }

      if (forceRefresh) {
        clearLeaderboardCache(
          leagueId,
          currentUser?.uid ?? null
        );
      }

      const cached =
        !forceRefresh &&
        getLeaderboardCache(
          leagueId,
          currentUser?.uid ?? null
        );

      if (cached) {
        const authUid =
          currentUser?.uid ?? null;

        if (
          cached.authUid &&
          authUid &&
          cached.authUid !== authUid
        ) {
          clearLeaderboardCache(
            leagueId,
            authUid
          );
        } else {
          setLeague(cached.league);
          setPlayers(cached.players);
          setYourRank(
            cached.yourRank &&
              authUid &&
              cached.yourRank.id ===
                authUid
              ? cached.yourRank
              : null
          );
          setHasMore(cached.hasMore);
          hasMoreRef.current =
            cached.hasMore;
          lastVisibleDocRef.current =
            cached.lastVisibleDoc;
          leagueMetaRef.current =
            cached.leagueMeta;
          setInitialLoading(false);
          setError(null);
          setLoadMoreError(null);
          return;
        }
      }

      setInitialLoading(true);
      setError(null);
      setLoadMoreError(null);
      setPlayers([]);
      setYourRank(null);
      setHasMore(true);
      hasMoreRef.current = true;
      lastVisibleDocRef.current =
        null;

      try {
        const authUid =
          currentUser?.uid ?? null;

        const [
          leagueData,
          pageResult,
          authenticatedRank,
        ] =
          await Promise.all([
            fetchLeagueDocument(
              leagueId
            ),
            fetchLeaderboardPage({
              leagueId,
            }),
            fetchAuthenticatedMemberRank(
              {
                leagueId,
                authUid,
              }
            ),
          ]);

        if (!leagueData) {
          throw new Error(
            "League not found."
          );
        }

        const hideOwner =
          isOfficialLeague(
            leagueData
          );
        const leagueOwnerEmail =
          leagueData.owner ??
          null;

        leagueMetaRef.current = {
          leagueOwnerEmail,
          hideOwner,
        };

        setLeague(leagueData);

        const mappedPlayers =
          mapDocsToPlayers({
            docs: pageResult.docs,
            leagueOwnerEmail,
            hideOwner,
          });

        lastVisibleDocRef.current =
          pageResult.lastVisibleDoc;
        hasMoreRef.current =
          pageResult.hasMore;
        setHasMore(pageResult.hasMore);

        let nextYourRank = null;

        if (
          authenticatedRank &&
          authenticatedRank.id ===
            authUid
        ) {
          nextYourRank =
            authenticatedRank;
          setYourRank(nextYourRank);
        } else {
          setYourRank(null);
        }

        setInitialLoading(false);

        await applyProfileEnrichment(
          mappedPlayers,
          false
        );
      } catch (loadError) {
        console.error(loadError);
        setError(
          getUserFacingError(
            loadError,
            "Unable to load standings. Please try again."
          )
        );
        setPlayers([]);
        setYourRank(null);
      } finally {
        setInitialLoading(false);
      }
    }, [
      applyProfileEnrichment,
      currentUser?.uid,
      leagueId,
      persistCache,
    ]);

  const loadMore =
    useCallback(async () => {
      if (
        !leagueId ||
        !hasMore ||
        loadingMoreRef.current ||
        !lastVisibleDocRef.current
      ) {
        return;
      }

      loadingMoreRef.current = true;
      setLoadingMore(true);
      setLoadMoreError(null);

      try {
        const pageResult =
          await fetchLeaderboardPage(
            {
              leagueId,
              lastVisibleDoc:
                lastVisibleDocRef.current,
            }
          );

        const mappedPlayers =
          mapDocsToPlayers({
            docs: pageResult.docs,
            leagueOwnerEmail:
              leagueMetaRef.current
                .leagueOwnerEmail,
            hideOwner:
              leagueMetaRef.current
                .hideOwner,
          });

        lastVisibleDocRef.current =
          pageResult.lastVisibleDoc;
        hasMoreRef.current =
          pageResult.hasMore;
        setHasMore(pageResult.hasMore);

        await applyProfileEnrichment(
          mappedPlayers,
          true
        );
      } catch (moreError) {
        console.error(moreError);
        setLoadMoreError(
          getUserFacingError(
            moreError,
            "Unable to load more players."
          )
        );
      } finally {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }, [
      applyProfileEnrichment,
      hasMore,
      leagueId,
    ]);

  const requestLoadMore =
    useCallback(() => {
      if (
        initialLoading ||
        loadingMoreRef.current ||
        !hasMore
      ) {
        return;
      }

      loadMore();
    }, [
      hasMore,
      initialLoading,
      loadMore,
    ]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (initialLoading) {
      return undefined;
    }

    const sentinel = document.getElementById(
      "leaderboard-scroll-sentinel"
    );

    if (!sentinel) {
      return undefined;
    }

    const observer =
      new IntersectionObserver(
        (entries) => {
          if (
            entries.some(
              (entry) =>
                entry.isIntersecting
            )
          ) {
            requestLoadMore();
          }
        },
        {
          root: null,
          rootMargin: "120px",
          threshold: 0,
        }
      );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [
    initialLoading,
    players.length,
    requestLoadMore,
  ]);

  return {
    league,
    players,
    yourRank,
    memberCount,
    initialLoading,
    loadingMore,
    hasMore,
    error,
    loadMoreError,
    pageSize:
      LEADERBOARD_PAGE_SIZE,
    reload: () =>
      loadInitial(true),
    retryLoadMore: loadMore,
  };
}
