import { useMemo } from "react";

import UpcomingGameCard from "./UpcomingGameCard";
import UpcomingGameTickerCard from "./UpcomingGameTickerCard";
import { useUpcomingGames } from "../../hooks/useUpcomingGames";
import {
  buildGameSections,
  extractUserPickTeams,
} from "../../utils/gamedaySchedule";

function GameSection({
  title,
  games,
  userPicks,
  compact = false,
  ticker = false,
}) {
  if (!games.length) {
    return null;
  }

  return (
    <section
      className={`sd-upcoming-games__section ${
        ticker
          ? "sd-upcoming-games__section--ticker"
          : ""
      }`}
    >
      <h3 className="sd-upcoming-games__title">
        {title}
      </h3>
      <div
        className={`sd-upcoming-games__track ${
          ticker
            ? "sd-upcoming-games__track--ticker"
            : ""
        }`}
        role="list"
      >
        {games.map((game) => (
          <div
            key={game.id}
            className={`sd-upcoming-games__slide ${
              ticker
                ? "sd-upcoming-games__slide--ticker"
                : ""
            }`}
            role="listitem"
          >
            {ticker ? (
              <UpcomingGameTickerCard
                game={game}
              />
            ) : (
              <UpcomingGameCard
                game={game}
                userPicks={userPicks}
                compact={compact}
              />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function UpcomingGamesBoard({
  officialPicks,
  compact = false,
  showWeekLabel = true,
}) {
  const {
    games,
    week: snapshotWeek,
    displayWeek,
    requestedWeek,
    loading,
    isStale,
    isFallback,
    isLive,
  } = useUpcomingGames();

  const userPicks = useMemo(
    () =>
      extractUserPickTeams(
        officialPicks
      ),
    [officialPicks]
  );

  const { yourTeams, top25 } =
    useMemo(
      () =>
        buildGameSections(
          games,
          userPicks
        ),
      [games, userPicks]
    );

  if (loading) {
    return (
      <div
        className={`sd-upcoming-games ${
          compact
            ? "sd-upcoming-games--compact"
            : ""
        }`}
        aria-busy="true"
        aria-label="Loading upcoming games"
      >
        <p className="sd-upcoming-games__status">
          Loading schedule...
        </p>
      </div>
    );
  }

  const hasGames =
    yourTeams.length > 0 ||
    top25.length > 0;

  return (
    <div
      className={`sd-upcoming-games ${
        compact
          ? "sd-upcoming-games--compact"
          : ""
      }`}
      aria-label="Upcoming games"
    >
      <div className="sd-upcoming-games__header">
        <h2 className="sd-upcoming-games__heading">
          🏈 Upcoming Games
        </h2>
        {showWeekLabel && (
          <span className="sd-upcoming-games__week">
            Week {displayWeek}
            {isLive && (
              <span className="sd-upcoming-games__live-dot">
                {" "}
                · Live
              </span>
            )}
          </span>
        )}
      </div>

      {isStale && (
        <p className="sd-upcoming-games__status">
          Showing Week {snapshotWeek} schedule
          until Week{" "}
          {requestedWeek ?? displayWeek} live
          data refreshes.
        </p>
      )}

      {isFallback && !isStale && (
        <p className="sd-upcoming-games__status sd-upcoming-games__status--muted">
          Showing preview schedule until live
          Week {displayWeek} data refreshes.
        </p>
      )}

      {!hasGames ? (
        <p className="sd-upcoming-games__status">
          No ranked games scheduled this week.
        </p>
      ) : (
        <>
          <GameSection
            title="Your Teams Playing"
            games={yourTeams}
            userPicks={userPicks}
            compact={compact}
          />
          <GameSection
            title="AP Top 25"
            games={top25}
            userPicks={userPicks}
            compact={compact}
            ticker={compact}
          />
        </>
      )}
    </div>
  );
}
