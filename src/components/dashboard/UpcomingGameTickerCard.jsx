import {
  formatKickoffTime,
} from "../../utils/gamedaySchedule";

function formatTeamLabel(team, rank) {
  if (rank != null) {
    return `#${rank} ${team}`;
  }

  return team;
}

export default function UpcomingGameTickerCard({
  game,
}) {
  return (
    <article className="sd-upcoming-ticker-card">
      <p className="sd-upcoming-ticker-card__matchup">
        <span>
          {formatTeamLabel(
            game.awayTeam,
            game.awayRank
          )}
        </span>
        <span
          className="sd-upcoming-ticker-card__at"
          aria-hidden="true"
        >
          @
        </span>
        <span>
          {formatTeamLabel(
            game.homeTeam,
            game.homeRank
          )}
        </span>
      </p>
      <p className="sd-upcoming-ticker-card__time">
        {formatKickoffTime(
          game.kickoff
        )}
      </p>
    </article>
  );
}
