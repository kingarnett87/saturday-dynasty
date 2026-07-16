import { motion } from "framer-motion";
import { Link } from "react-router-dom";

import Logo from "../common/Logo";
import { useCountUp } from "../../hooks/useCountUp";
import HeroParticles from "./HeroParticles";
import UpcomingGamesBoard from "./UpcomingGamesBoard";
import OfficialPicksIdentity from "./OfficialPicksIdentity";
import OfficialPicksMobileCard from "./OfficialPicksMobileCard";
import AdminOfficialLeagueNote from "./AdminOfficialLeagueNote";

function formatPlacement(rank) {
  if (!rank || rank < 1) {
    return "—";
  }

  const mod100 = rank % 100;
  const mod10 = rank % 10;

  let suffix = "th";

  if (mod100 < 11 || mod100 > 13) {
    if (mod10 === 1) {
      suffix = "st";
    } else if (mod10 === 2) {
      suffix = "nd";
    } else if (mod10 === 3) {
      suffix = "rd";
    }
  }

  return `${rank}${suffix}`;
}

function HeroStat({
  label,
  value,
  countUp,
  formatCount,
  hideOnMobile = false,
}) {
  const shouldCount =
    typeof countUp === "number" &&
    !Number.isNaN(countUp);

  const animated = useCountUp(
    shouldCount ? countUp : 0,
    { enabled: shouldCount }
  );

  const display = shouldCount
    ? formatCount
      ? formatCount(animated)
      : animated
    : value;

  return (
    <div
      className={`sd-hero__stat sd-hero__stat--compact sd-stat-card ${
        hideOnMobile
          ? "sd-hero__stat--hide-mobile"
          : ""
      }`}
    >
      <span className="sd-hero__stat-label">
        {label}
      </span>
      <span className="sd-hero__stat-value">
        {display}
      </span>
    </div>
  );
}

function HeroPicksPreview({
  league,
  loading,
}) {
  if (loading) {
    return (
      <p className="sd-hero__picks-empty">
        Loading picks...
      </p>
    );
  }

  if (!league) {
    return (
      <p className="sd-hero__picks-empty">
        Join a league to see your picks.
      </p>
    );
  }

  const picks = [
    { abbr: "SEC", value: league.secTeam },
    { abbr: "B1G", value: league.bigTenTeam },
    { abbr: "ACC", value: league.accTeam },
    { abbr: "XII", value: league.big12Team },
    { abbr: "G5", value: league.g5Team },
  ];

  const hasPicks = picks.some(
    (pick) => pick.value
  );

  if (!hasPicks) {
    return (
      <p className="sd-hero__picks-empty">
        No picks yet for {league.leagueName}
      </p>
    );
  }

  return (
    <div className="sd-hero__picks-preview">
      <span className="sd-hero__picks-label">
        {league.leagueName}
      </span>
      <div className="sd-hero__picks-chips">
        {picks.map((pick) => (
          <span
            key={pick.abbr}
            className={`sd-hero__pick-chip ${
              pick.value
                ? "sd-hero__pick-chip--filled"
                : ""
            }`}
          >
            <span className="sd-hero__pick-chip-abbr">
              {pick.abbr}
            </span>
            <span className="sd-hero__pick-chip-team">
              {pick.value || "—"}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

function MobileDashboardHero({
  totalPoints,
  bestRank,
  hasOfficialIdentity,
  officialPicks,
  officialPicksLoading,
  isAdmin,
  primaryLeague,
  loading,
  canCreate,
  onCreateLeague,
  onUpgrade,
  onLeagues,
  onLeaderboard,
  onProfile,
  onAdminManage,
}) {
  const rankDisplay =
    bestRank && bestRank < 999
      ? `#${bestRank}`
      : "—";

  return (
    <section className="sd-m-dash">
      <div className="sd-m-dash__stats">
        <div className="sd-m-dash-stat">
          <span className="sd-m-dash-stat__value">
            {rankDisplay}
          </span>
          <span className="sd-m-dash-stat__label">
            Rank
          </span>
        </div>
        <div className="sd-m-dash-stat">
          <span className="sd-m-dash-stat__value">
            {totalPoints}
          </span>
          <span className="sd-m-dash-stat__label">
            Points
          </span>
        </div>
      </div>

      <div className="sd-m-dash__actions">
        {canCreate ? (
          <button
            type="button"
            className="sd-m-dash-action"
            onClick={onCreateLeague}
          >
            Create League
          </button>
        ) : (
          <button
            type="button"
            className="sd-m-dash-action"
            onClick={onUpgrade}
          >
            Upgrade
          </button>
        )}
        <Link
          to="/leagues"
          className="sd-m-dash-action sd-m-dash-action--link"
          onClick={onLeagues}
        >
          Leagues
        </Link>
        <button
          type="button"
          className="sd-m-dash-action"
          onClick={onLeaderboard}
        >
          Leaderboard
        </button>
        <button
          type="button"
          className="sd-m-dash-action"
          onClick={onProfile}
        >
          Profile
        </button>
      </div>

      {hasOfficialIdentity ? (
        <OfficialPicksMobileCard
          picks={officialPicks}
          loading={officialPicksLoading}
        />
      ) : isAdmin ? (
        <AdminOfficialLeagueNote
          onManage={onAdminManage}
        />
      ) : (
        <article className="sd-m-dash-card">
          <HeroPicksPreview
            league={primaryLeague}
            loading={loading}
          />
        </article>
      )}
    </section>
  );
}

export default function StadiumHero({
  username,
  uid,
  totalPoints = 0,
  bestRank = null,
  mvpAwards = 0,
  primaryLeague = null,
  hasOfficialIdentity = false,
  officialPicks = null,
  officialPicksLoading = false,
  isAdmin = false,
  loading = false,
  canCreate = false,
  onCreateLeague,
  onUpgrade,
  onLeagues,
  onLeaderboard,
  onProfile,
  onAdminManage,
}) {
  const rankDisplay =
    bestRank && bestRank < 999
      ? `#${formatPlacement(bestRank)}`
      : "—";

  return (
    <>
      <MobileDashboardHero
        totalPoints={totalPoints}
        bestRank={bestRank}
        hasOfficialIdentity={
          hasOfficialIdentity
        }
        officialPicks={officialPicks}
        officialPicksLoading={
          officialPicksLoading
        }
        isAdmin={isAdmin}
        primaryLeague={primaryLeague}
        loading={loading}
        canCreate={canCreate}
        onCreateLeague={onCreateLeague}
        onUpgrade={onUpgrade}
        onLeagues={onLeagues}
        onLeaderboard={onLeaderboard}
        onProfile={onProfile}
        onAdminManage={onAdminManage}
        canCreate={canCreate}
        onCreateLeague={onCreateLeague}
        onUpgrade={onUpgrade}
      />

      <motion.section
        className="sd-hero sd-hero--stadium sd-hero--flagship sd-hero--compact sd-hero-desktop-only"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        <div
          className="sd-stadium-lights"
          aria-hidden="true"
        >
          <span className="sd-stadium-lights__beam sd-stadium-lights__beam--1" />
          <span className="sd-stadium-lights__beam sd-stadium-lights__beam--2" />
          <span className="sd-stadium-lights__beam sd-stadium-lights__beam--3" />
          <span className="sd-stadium-lights__beam sd-stadium-lights__beam--4" />
          <span className="sd-stadium-lights__glow" />
        </div>

        <HeroParticles />

        <div className="sd-hero__content sd-hero__content--flagship sd-hero__content--compact">
          <motion.div
            className="sd-hero__logo-wrap sd-hero__logo-wrap--flagship sd-hero__logo-wrap--compact"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: 0.5,
              delay: 0.05,
            }}
          >
            <Logo
              size="flagship"
              glow
              float
            />
          </motion.div>

          <motion.div
            className="sd-hero__broadcast sd-hero__broadcast--compact"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              delay: 0.15,
            }}
          >
            <p className="sd-hero__welcome sd-hero__welcome--compact">
              {username
                ? `Welcome back, ${username}`
                : "Welcome back, Player"}
            </p>

            <div className="sd-hero__stats sd-hero__stats--compact">
              <HeroStat
                label="Rank"
                value={rankDisplay}
                countUp={
                  bestRank && bestRank < 999
                    ? bestRank
                    : undefined
                }
                formatCount={(rank) =>
                  rank > 0
                    ? `#${formatPlacement(rank)}`
                    : "—"
                }
              />
              <HeroStat
                label="Points"
                countUp={totalPoints}
              />
              <HeroStat
                label="MVP Awards"
                countUp={mvpAwards}
              />
            </div>

            <div className="sd-hero__quick-actions sd-hero__quick-actions--grid">
              {canCreate ? (
                <button
                  type="button"
                  className="sd-hero__quick-btn"
                  onClick={onCreateLeague}
                >
                  Create League
                </button>
              ) : (
                <button
                  type="button"
                  className="sd-hero__quick-btn"
                  onClick={onUpgrade}
                >
                  Upgrade
                </button>
              )}
              <button
                type="button"
                className="sd-hero__quick-btn"
                onClick={onLeagues}
              >
                Leagues
              </button>
              <button
                type="button"
                className="sd-hero__quick-btn"
                onClick={onLeaderboard}
              >
                Leaderboard
              </button>
              <button
                type="button"
                className="sd-hero__quick-btn"
                onClick={onProfile}
              >
                Profile
              </button>
            </div>

            {hasOfficialIdentity ? (
              <OfficialPicksIdentity
                picks={officialPicks}
                loading={officialPicksLoading}
              />
            ) : isAdmin ? (
              <AdminOfficialLeagueNote
                onManage={onAdminManage}
              />
            ) : (
              <HeroPicksPreview
                league={primaryLeague}
                loading={loading}
              />
            )}
          </motion.div>
        </div>
      </motion.section>

      {!isAdmin && (
        <div className="sd-gameday-desktop">
          <UpcomingGamesBoard
            officialPicks={officialPicks}
            compact
          />
        </div>
      )}
    </>
  );
}
