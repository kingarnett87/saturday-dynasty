import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

import { auth } from "../firebase";
import AppShell from "../components/layout/AppShell";
import PageNav from "../components/PageNav";
import AppLoading from "../components/common/AppLoading";
import OfficialLeagueBadge from "../components/OfficialLeagueBadge";
import { Button } from "../components/ui";
import {
  FLAGSHIP_LEAGUE_NAME,
} from "../utils/flagshipLeague";
import {
  isOfficialLeague,
} from "../utils/officialLeague";
import {
  loadUserLeagueSummaries,
} from "../utils/loadUserLeagues";

function formatPlacement(rank) {
  if (!rank || rank >= 999) {
    return "—";
  }

  const mod100 = rank % 100;
  const mod10 = rank % 10;
  let suffix = "th";

  if (mod100 < 11 || mod100 > 13) {
    if (mod10 === 1) suffix = "st";
    else if (mod10 === 2) suffix = "nd";
    else if (mod10 === 3) suffix = "rd";
  }

  return `${rank}${suffix}`;
}

function LeagueQuickLink({
  to,
  label,
}) {
  return (
    <Link
      to={to}
      className="sd-m-leagues__quick-link"
    >
      {label}
    </Link>
  );
}

function OfficialLeagueCard({
  league,
}) {
  const basePath = `/league/${league.id}`;

  return (
    <article className="sd-m-leagues__official">
      <div className="sd-m-leagues__official-head">
        <h2 className="sd-m-leagues__official-title">
          {FLAGSHIP_LEAGUE_NAME}
        </h2>
        <OfficialLeagueBadge />
      </div>

      <div className="sd-m-leagues__stats">
        <div className="sd-m-leagues__stat">
          <span className="sd-m-leagues__stat-value">
            {league.memberCount}
          </span>
          <span className="sd-m-leagues__stat-label">
            Members
          </span>
        </div>
        <div className="sd-m-leagues__stat">
          <span className="sd-m-leagues__stat-value">
            {formatPlacement(
              league.placement
            )}
          </span>
          <span className="sd-m-leagues__stat-label">
            Your Rank
          </span>
        </div>
        <div className="sd-m-leagues__stat">
          <span className="sd-m-leagues__stat-value">
            {league.totalPoints}
          </span>
          <span className="sd-m-leagues__stat-label">
            Points
          </span>
        </div>
      </div>

      <div className="sd-m-leagues__quick-links">
        <LeagueQuickLink
          to={basePath}
          label="Standings"
        />
        <LeagueQuickLink
          to={`${basePath}/activity`}
          label="Activity"
        />
        <LeagueQuickLink
          to={`${basePath}/records`}
          label="Records"
        />
      </div>
    </article>
  );
}

function LeagueListCard({
  league,
  onOpen,
}) {
  return (
    <article
      className="sd-m-leagues__card"
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (
          event.key === "Enter" ||
          event.key === " "
        ) {
          onOpen();
        }
      }}
    >
      <div className="sd-m-leagues__card-top">
        <h3 className="sd-m-leagues__card-title">
          {league.leagueName}
        </h3>
        {isOfficialLeague(league) && (
          <OfficialLeagueBadge />
        )}
      </div>

      <div className="sd-m-leagues__card-meta">
        <span>
          Rank{" "}
          {formatPlacement(
            league.placement
          )}
        </span>
        <span>
          {league.memberCount} members
        </span>
        <span>
          {league.totalPoints} pts
        </span>
      </div>
    </article>
  );
}

export default function MyLeagues() {
  const navigate = useNavigate();

  const [leagues, setLeagues] =
    useState([]);
  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        async (currentUser) => {
          if (!currentUser) {
            setLeagues([]);
            setLoading(false);
            return;
          }

          setLoading(true);

          try {
            const summaries =
              await loadUserLeagueSummaries(
                currentUser
              );
            setLeagues(summaries);
          } catch (error) {
            console.error(
              "[MyLeagues] load failed",
              error
            );
            setLeagues([]);
          } finally {
            setLoading(false);
          }
        }
      );

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <AppShell>
        <PageNav />
        <AppLoading message="Loading leagues..." />
      </AppShell>
    );
  }

  const officialLeague =
    leagues.find((league) =>
      isOfficialLeague(league)
    );
  const privateLeagues =
    leagues.filter(
      (league) =>
        !isOfficialLeague(league)
    );

  return (
    <AppShell>
      <PageNav />

      <div className="sd-m-leagues">
        <header className="sd-m-leagues__header">
          <h1 className="sd-m-leagues__title">
            My Leagues
          </h1>
          <p className="sd-m-leagues__subtitle">
            {leagues.length} league
            {leagues.length !== 1
              ? "s"
              : ""}
          </p>
        </header>

        {leagues.length === 0 ? (
          <div className="sd-m-leagues__empty">
            <p>
              You have not joined any
              leagues yet.
            </p>
            <Button
              variant="primary"
              onClick={() =>
                navigate(
                  "/join-league"
                )
              }
            >
              Join a League
            </Button>
          </div>
        ) : (
          <>
            {officialLeague && (
              <OfficialLeagueCard
                league={officialLeague}
              />
            )}

            {privateLeagues.length >
              0 && (
              <section className="sd-m-leagues__section">
                <h2 className="sd-m-leagues__section-title">
                  Private Leagues
                </h2>
                <div className="sd-m-leagues__list">
                  {privateLeagues.map(
                    (league) => (
                      <LeagueListCard
                        key={league.id}
                        league={league}
                        onOpen={() =>
                          navigate(
                            `/league/${league.id}`
                          )
                        }
                      />
                    )
                  )}
                </div>
              </section>
            )}

            <div className="sd-m-leagues__actions">
              <Button
                variant="secondary"
                onClick={() =>
                  navigate(
                    "/join-league"
                  )
                }
              >
                Join League
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  navigate(
                    "/public-leagues"
                  )
                }
              >
                Browse Public
              </Button>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
