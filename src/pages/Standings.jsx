import {
  memo,
  useCallback,
  useMemo,
} from "react";
import { motion } from "framer-motion";
import {
  useParams,
} from "react-router-dom";

import { Badge } from "../components/ui";
import { Button } from "../components/ui";
import OfficialLeagueBadge from "../components/OfficialLeagueBadge";
import LeaderboardSkeleton from "../components/standings/LeaderboardSkeleton";
import StandingsYourRankCard from "../components/standings/StandingsYourRankCard";
import { useAuth } from "../context/AuthContext";
import { useLeaderboard } from "../hooks/useLeaderboard";
import {
  isOfficialLeague,
} from "../utils/officialLeague";
import {
  formatMemberLocation,
  formatTeamPicksLine,
  getPlayerRank,
  getRankIndicator,
} from "../utils/standingsDisplay";

const RankIndicator = memo(
  function RankIndicator({
    player,
  }) {
    const indicator =
      getRankIndicator(player);

    if (!indicator) {
      return null;
    }

    return (
      <span
        className={`sd-lb-ind sd-lb-ind--${indicator.type}`}
        title={indicator.label}
        aria-label={indicator.label}
      >
        {indicator.icon}
      </span>
    );
  }
);

const PodiumSpot = memo(
  function PodiumSpot({
    player,
    place,
    pedestal,
  }) {
    const location =
      formatMemberLocation(player);

    return (
      <motion.div
        className={`sd-podium-spot sd-podium-spot--${pedestal}`}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="sd-podium-spot__card">
          <span className="sd-podium-spot__place">
            {place}
          </span>
          {player.currentRank === 1 && (
            <span
              className="sd-podium-spot__leader"
              title="Current Leader"
              aria-label="Current Leader"
            >
              🔥
            </span>
          )}
          <p className="sd-podium-spot__name">
            {player.username}
          </p>
          <p className="sd-podium-spot__points">
            {player.totalPoints}
            <span> pts</span>
          </p>
          {location && (
            <p className="sd-podium-spot__location">
              {location}
            </p>
          )}
          {player.isOwner && (
            <Badge variant="gold">
              👑
            </Badge>
          )}
        </div>
        <div className="sd-podium-spot__pedestal" />
      </motion.div>
    );
  }
);

const LeaderboardRow = memo(
  function LeaderboardRow({
    player,
    index,
  }) {
    const rank = getPlayerRank(
      player,
      index
    );
    const location =
      formatMemberLocation(player);
    const picksLine =
      formatTeamPicksLine(player);

    return (
      <motion.article
        className={`sd-lb-row ${
          rank === 1
            ? "sd-lb-row--leader"
            : ""
        }`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          delay: Math.min(
            index * 0.02,
            0.4
          ),
        }}
      >
        <div className="sd-lb-row__rank-col">
          <span className="sd-lb-row__rank">
            {rank}
          </span>
          <RankIndicator
            player={player}
          />
        </div>

        <div className="sd-lb-row__body">
          <div className="sd-lb-row__top">
            <p className="sd-lb-row__name">
              {player.username}
              {player.isOwner && (
                <span className="sd-lb-row__owner">
                  👑
                </span>
              )}
            </p>
            <p className="sd-lb-row__points">
              {player.totalPoints}
            </p>
          </div>

          {location && (
            <p className="sd-lb-row__location">
              {location}
            </p>
          )}

          <p
            className="sd-lb-row__picks"
            title={picksLine}
          >
            {picksLine}
          </p>
        </div>
      </motion.article>
    );
  }
);

export default function Standings() {
  const { leagueId } = useParams();
  const { user } = useAuth();

  const {
    league,
    players,
    yourRank,
    memberCount,
    initialLoading,
    loadingMore,
    hasMore,
    error,
    loadMoreError,
    reload,
    retryLoadMore,
  } = useLeaderboard(
    leagueId,
    user
  );

  const podiumPlayers =
    useMemo(() => {
      return players.slice(0, 3);
    }, [players]);

  const handleRetry =
    useCallback(() => {
      reload();
    }, [reload]);

  const handleRetryLoadMore =
    useCallback(() => {
      retryLoadMore();
    }, [retryLoadMore]);

  if (error && !players.length) {
    return (
      <div className="sd-standings sd-stadium-panel sd-stack sd-stack--lg">
        <div className="sd-alert sd-alert--error">
          {error}
        </div>
        <Button
          variant="secondary"
          onClick={handleRetry}
        >
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="sd-standings sd-stadium-panel">
      {isOfficialLeague(league) && (
        <div className="sd-standings__badge">
          <OfficialLeagueBadge />
        </div>
      )}

      {yourRank && (
        <StandingsYourRankCard
          player={yourRank}
        />
      )}

      {initialLoading ? (
        <LeaderboardSkeleton rows={10} />
      ) : (
        <>
          {podiumPlayers.length >= 3 && (
            <section
              className="sd-standings-podium"
              aria-label="Top 3 podium"
            >
              <div className="sd-podium-mobile">
                <PodiumSpot
                  player={podiumPlayers[1]}
                  place="2nd"
                  pedestal="second"
                />
                <PodiumSpot
                  player={podiumPlayers[0]}
                  place="1st"
                  pedestal="first"
                />
                <PodiumSpot
                  player={podiumPlayers[2]}
                  place="3rd"
                  pedestal="third"
                />
              </div>
            </section>
          )}

          <section
            className="sd-standings-board"
            aria-label="Full leaderboard"
          >
            <header className="sd-standings-board__header">
              <h2 className="sd-standings-board__title">
                Leaderboard
              </h2>
              <span className="sd-standings-board__count">
                {memberCount} players
              </span>
            </header>

            <div className="sd-standings-board__list">
              {players.length === 0 ? (
                <p className="sd-text sd-text--muted sd-text--sm sd-standings-board__empty">
                  No standings yet. Scores
                  will appear here after
                  the first week is
                  processed.
                </p>
              ) : (
                players.map(
                  (player, index) => (
                    <LeaderboardRow
                      key={player.id}
                      player={player}
                      index={index}
                    />
                  )
                )
              )}
            </div>

            {loadingMore && (
              <p
                className="sd-standings-board__loading-more"
                aria-live="polite"
              >
                Loading more players...
              </p>
            )}

            {loadMoreError && (
              <div className="sd-standings-board__load-more-error">
                <p className="sd-text sd-text--sm">
                  {loadMoreError}
                </p>
                <Button
                  variant="secondary"
                  onClick={
                    handleRetryLoadMore
                  }
                >
                  Retry
                </Button>
              </div>
            )}

            {!hasMore &&
              players.length > 0 && (
                <p
                  className="sd-standings-board__end"
                  aria-live="polite"
                >
                  No More Players
                </p>
              )}

            <div
              id="leaderboard-scroll-sentinel"
              className="sd-standings-board__sentinel"
              aria-hidden="true"
            />
          </section>
        </>
      )}
    </div>
  );
}
