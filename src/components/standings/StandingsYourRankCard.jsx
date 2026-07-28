import { memo } from "react";

import {
  formatMemberLocation,
} from "../../utils/standingsDisplay";

function StandingsYourRankCard({
  player,
}) {
  if (!player) {
    return null;
  }

  const location =
    formatMemberLocation(player);
  const rank =
    player.currentRank ?? "—";

  return (
    <section
      className="sd-standings-your-rank"
      aria-label="Your rank"
    >
      <p className="sd-standings-your-rank__label">
        Your Rank
      </p>
      <div className="sd-standings-your-rank__body">
        <p className="sd-standings-your-rank__rank">
          #{rank}
        </p>
        <div className="sd-standings-your-rank__details">
          <p className="sd-standings-your-rank__name">
            {player.username}
          </p>
          <p className="sd-standings-your-rank__points">
            {player.totalPoints} pts
          </p>
          {location && (
            <p className="sd-standings-your-rank__location">
              {location}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default memo(
  StandingsYourRankCard
);
