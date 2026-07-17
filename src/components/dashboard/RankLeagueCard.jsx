import { motion } from "framer-motion";

import { Badge } from "../ui";
import BigChallengeBadge from "../BigChallengeBadge";
import OfficialLeagueBadge from "../OfficialLeagueBadge";
import WeeklyMVPCard from "../WeeklyMVPCard";
import { useCountUp } from "../../hooks/useCountUp";
import { isOfficialLeague } from "../../utils/officialLeague";

export default function RankLeagueCard({
  league,
  placementLabel,
  index,
  showBigChallenge,
  mvpData,
  onOpen,
}) {
  const animatedRank = useCountUp(
    league.placement < 999
      ? league.placement
      : 0,
    { duration: 1200 + index * 100 }
  );
  const animatedPoints = useCountUp(
    league.totalPoints || 0,
    { duration: 1400 + index * 100 }
  );

  const rankDisplay =
    league.placement < 999
      ? `${animatedRank}${getSuffix(animatedRank)}`
      : placementLabel;

  return (
    <motion.div
      className="sd-rank-card"
      initial={{ opacity: 0, y: 28, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.45,
        delay: index * 0.08,
      }}
      whileHover={{
        y: -6,
        scale: 1.02,
      }}
      whileTap={{ scale: 0.98 }}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (
          event.key === "Enter" ||
          event.key === " "
        ) {
          onOpen();
        }
      }}
    >
      <div className="sd-rank-card__glow" aria-hidden="true" />

      <div className="sd-rank-card__header">
        <div>
          <p className="sd-rank-card__label">
            League Rank
          </p>
          <div className="sd-rank-card__rank">
            {rankDisplay}
          </div>
        </div>
        <div
          className="sd-rank-card__ring"
          title="Season total points"
          aria-label={`${league.totalPoints || 0} total points`}
        >
          <span className="sd-rank-card__ring-value">
            {animatedPoints}
          </span>
        </div>
      </div>

      <h3 className="sd-rank-card__title">
        <span>{league.leagueName}</span>
        {isOfficialLeague(league) && (
          <>
            {" "}
            <OfficialLeagueBadge />
          </>
        )}
      </h3>

      <div className="sd-row sd-rank-card__meta">
        {showBigChallenge && (
          <BigChallengeBadge />
        )}
        <Badge variant="green">
          {animatedPoints} pts total
        </Badge>
      </div>

      {mvpData && (
        <WeeklyMVPCard
          week={mvpData.week}
          username="You"
          winners={
            mvpData.winners?.length > 1
              ? mvpData.winners
              : undefined
          }
          points={mvpData.points}
          highlight
        />
      )}

      <p className="sd-rank-card__cta">
        Open League Hub →
      </p>
    </motion.div>
  );
}

function getSuffix(rank) {
  if (!rank || rank < 1) {
    return "";
  }

  const mod100 = rank % 100;
  const mod10 = rank % 10;

  if (mod100 >= 11 && mod100 <= 13) {
    return "th";
  }

  if (mod10 === 1) return "st";
  if (mod10 === 2) return "nd";
  if (mod10 === 3) return "rd";
  return "th";
}
