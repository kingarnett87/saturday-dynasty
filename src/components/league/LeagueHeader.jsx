import { motion } from "framer-motion";

import { Button } from "../ui";
import OfficialLeagueBadge from "../OfficialLeagueBadge";
import OfficialLeagueLabel from "../OfficialLeagueLabel";
import { isOfficialLeague } from "../../utils/officialLeague";

export default function LeagueHeader({
  league,
  showInvite = false,
  onInviteMembers = null,
}) {
  const hideOwner =
    isOfficialLeague(league);

  const memberCount =
    league.members?.length || 0;

  const memberLimit =
    hideOwner
      ? null
      : league.memberLimit || 75;

  return (
    <motion.header
      className="sd-league-header"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <h1 className="sd-league-header__title">
        <span className="sd-league-header__title-text">
          {league.leagueName}
        </span>
        {hideOwner && (
          <OfficialLeagueBadge />
        )}
      </h1>
      <div className="sd-league-header__meta">
        <span className="sd-league-header__meta-item">
          👥 {memberCount}
          {memberLimit
            ? ` / ${memberLimit >= 999999 ? "∞" : memberLimit}`
            : ""}{" "}
          members
        </span>
        {hideOwner ? (
          <>
            <span className="sd-league-header__meta-divider">
              ·
            </span>
            <span className="sd-league-header__meta-item">
              <OfficialLeagueLabel />
            </span>
          </>
        ) : (
          <>
            <span className="sd-league-header__meta-divider">
              ·
            </span>
            <span className="sd-league-header__meta-item">
              👑 Owner:{" "}
              {league.ownerUsername ||
                league.owner?.split(
                  "@"
                )[0] ||
                league.owner}
            </span>
          </>
        )}
      </div>

      {showInvite && (
        <div className="sd-league-header__actions">
          <Button
            variant="gold"
            size="sm"
            onClick={onInviteMembers}
          >
            📨 Invite Members
          </Button>
        </div>
      )}
    </motion.header>
  );
}
