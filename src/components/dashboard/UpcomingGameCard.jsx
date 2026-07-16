import TeamLogo from "./TeamLogo";
import {
  formatKickoffTime,
  formatSpread,
  getUserPickTeamsInGame,
} from "../../utils/gamedaySchedule";

function TeamLine({
  team,
  rank,
  logoUrl,
  isUserPick,
  compact = false,
}) {
  return (
    <div
      className={`sd-upcoming-game__team ${
        isUserPick
          ? "sd-upcoming-game__team--pick"
          : ""
      }`}
    >
      <TeamLogo
        team={team}
        logoUrl={logoUrl}
        size={compact ? 22 : 36}
      />
      <div className="sd-upcoming-game__team-meta">
        {rank != null && (
          <span className="sd-upcoming-game__rank">
            #{rank}
          </span>
        )}
        <span className="sd-upcoming-game__name">
          {team}
        </span>
        {isUserPick && (
          <span className="sd-upcoming-game__pick-badge">
            Your Pick
          </span>
        )}
      </div>
    </div>
  );
}

export default function UpcomingGameCard({
  game,
  userPicks,
  compact = false,
}) {
  const userPickTeams =
    getUserPickTeamsInGame(
      game,
      userPicks
    );
  const spread = formatSpread(game);

  return (
    <article
      className={`sd-upcoming-game ${
        compact
          ? "sd-upcoming-game--compact"
          : ""
      }`}
    >
      <div className="sd-upcoming-game__matchup">
        <TeamLine
          team={game.awayTeam}
          rank={game.awayRank}
          logoUrl={game.awayLogo}
          isUserPick={userPickTeams.includes(
            game.awayTeam
          )}
          compact={compact}
        />
        <span
          className="sd-upcoming-game__at"
          aria-hidden="true"
        >
          @
        </span>
        <TeamLine
          team={game.homeTeam}
          rank={game.homeRank}
          logoUrl={game.homeLogo}
          isUserPick={userPickTeams.includes(
            game.homeTeam
          )}
          compact={compact}
        />
      </div>

      <div className="sd-upcoming-game__footer">
        <span className="sd-upcoming-game__kickoff">
          {formatKickoffTime(
            game.kickoff
          )}
        </span>
        {spread && (
          <span className="sd-upcoming-game__spread">
            {spread}
          </span>
        )}
      </div>
    </article>
  );
}
