import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import {
  useParams,
  useNavigate,
  Navigate
} from "react-router-dom";

import {
  doc,
  getDoc
} from "firebase/firestore";

import { auth, db } from "../firebase";

import PageNav from "../components/PageNav";
import AppShell from "../components/layout/AppShell";
import { Button, Card, Badge, StatCard } from "../components/ui";
import SeasonCountdown from "../components/SeasonCountdown";
import Logo from "../components/common/Logo";
import AppLoading from "../components/common/AppLoading";

import PostAnnouncement from "../components/PostAnnouncement";
import LeagueAnnouncements from "../components/LeagueAnnouncements";
import LeagueActivityFeed from "../components/LeagueActivityFeed";
import BigChallengeBadge from "../components/BigChallengeBadge";
import OfficialLeagueBadge from "../components/OfficialLeagueBadge";
import LeagueWeeklyMVP from "../components/LeagueWeeklyMVP";
import LeagueRecords from "../components/LeagueRecords";

import { isAdminUser } from "../utils/admin";
import { isSeasonLongLeague } from "../utils/leagueTypes";
import { isOfficialLeague } from "../utils/officialLeague";

export default function LeagueDetails() {


  const { leagueId } = useParams();

  const navigate = useNavigate();

  const [league, setLeague] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [copyMessage, setCopyMessage] =
    useState("");

  useEffect(() => {
    loadLeague();
  }, []);

  const loadLeague = async () => {
    try {
      const leagueRef = doc(
        db,
        "leagues",
        leagueId
      );

      const leagueSnap =
        await getDoc(leagueRef);

      if (leagueSnap.exists()) {
        setLeague({
          id: leagueSnap.id,
          ...leagueSnap.data(),
        });
      }
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  const copyLeagueCode = async () => {
    try {
      await navigator.clipboard.writeText(
        league.leagueCode
      );

      setCopyMessage(
        "✅ League Code Copied!"
      );

      setTimeout(() => {
        setCopyMessage("");
      }, 3000);
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <PageNav />
        <AppLoading message="Loading league..." />
      </AppShell>
    );
  }

  if (!league) {
    return (
      <AppShell>
        <PageNav />
        <h2 className="sd-heading sd-heading--lg">
          League Not Found
        </h2>
      </AppShell>
    );
  }

  const isAdmin = isAdminUser(
    auth.currentUser
  );

  const isMember =
    league.members?.includes(
      auth.currentUser?.email
    );

  if (
    isAdmin &&
    !isMember
  ) {
    return (
      <Navigate
        to={`/admin/league/${leagueId}`}
        replace
      />
    );
  }

  const isOwner =
    league.owner ===
    auth.currentUser?.email;

  return (
    <AppShell>
      <PageNav />
      <SeasonCountdown />

      <motion.div
        className="sd-page-brand sd-page-brand--row"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Logo
          size="page"
          glow
        />
        <div>
          <span className="sd-gameday-strip">
            League Hub
          </span>
          <h1 className="sd-page-brand__title">
            <span>{league.leagueName}</span>
            {isOfficialLeague(league) && (
              <>
                {" "}
                <OfficialLeagueBadge />
              </>
            )}
          </h1>
          <p className="sd-page-brand__subtitle">
            League Code: {league.leagueCode}
          </p>
        </div>
      </motion.div>

      <div
        className="sd-row"
        style={{
          marginBottom: "var(--sd-space-lg)",
          justifyContent: "center",
        }}
      >
        <Button
          variant="secondary"
          size="sm"
          onClick={copyLeagueCode}
        >
          📋 Copy Code
        </Button>
      </div>

      {copyMessage && (
        <div className="sd-alert sd-alert--success">
          {copyMessage}
        </div>
      )}

      <div className="sd-stadium-panel sd-stack sd-stack--lg">
        <div className="sd-row">
          {isSeasonLongLeague(league) && (
            <BigChallengeBadge />
          )}
        </div>

        <div className="sd-grid sd-grid--3">
          {isOfficialLeague(league) ? (
            <StatCard
              label="League"
              value="Official Saturday Dynasty League"
              icon="🛡"
              delay={0.05}
            />
          ) : (
            <StatCard
              label="Owner"
              value={
                league.ownerUsername ||
                league.owner?.split("@")[0] ||
                league.owner
              }
              icon="👑"
              delay={0.05}
            />
          )}
          <StatCard
            label="Members"
            value={`${league.members?.length || 0}${
              isOfficialLeague(league)
                ? ""
                : " / 75"
            }`}
            icon="👥"
            delay={0.1}
          />
          <StatCard
            label="League Code"
            value={league.leagueCode}
            icon="🔑"
            delay={0.15}
            className="sd-stat-card--compact"
          />
        </div>

        <Card title="League Dashboard">
          <p className="sd-text">
            Select one team from SEC · Big Ten · ACC · Big 12 · Group of 5
          </p>
          <p className="sd-text sd-text--muted">
            Army vs Navy score prediction serves as the season tiebreaker.
          </p>
        </Card>

        <Card title="📨 Invite Players">
          <p className="sd-text">
            Share this league code with players:
          </p>
          <p className="sd-heading sd-heading--md">
            {league.leagueCode}
          </p>
          <p className="sd-text sd-text--muted sd-text--sm">
            Players must enter the league code manually to join.
          </p>
        </Card>

        <LeagueWeeklyMVP leagueId={leagueId} />
        <LeagueRecords leagueId={leagueId} />

        <div className="sd-action-grid">
          <button
            type="button"
            className="sd-action-tile"
            onClick={() =>
              navigate(`/league/${leagueId}/team-selection`)
            }
          >
            <span className="sd-action-tile__icon">🏈</span>
            My Teams
          </button>
          <button
            type="button"
            className="sd-action-tile"
            onClick={() =>
              navigate(`/league/${leagueId}/members`)
            }
          >
            <span className="sd-action-tile__icon">👥</span>
            Members
          </button>
          <button
            type="button"
            className="sd-action-tile"
            onClick={() =>
              navigate(`/league/${leagueId}/standings`)
            }
          >
            <span className="sd-action-tile__icon">🏆</span>
            Standings
          </button>
          <button
            type="button"
            className="sd-action-tile"
            onClick={() => navigate("/history")}
          >
            <span className="sd-action-tile__icon">📈</span>
            My History
          </button>
          <button
            type="button"
            className="sd-action-tile"
            onClick={() =>
              navigate("/weekly-results")
            }
          >
            <span className="sd-action-tile__icon">📊</span>
            Weekly Results
          </button>
          {isAdmin && (
            <button
              type="button"
              className="sd-action-tile"
              onClick={() =>
                navigate("/admin-scoring")
              }
            >
              <span className="sd-action-tile__icon">👑</span>
              Admin Scoring
            </button>
          )}
          {(isOwner || isAdmin) && (
            <button
              type="button"
              className="sd-action-tile"
              onClick={() =>
                navigate(`/league/${leagueId}/settings`)
              }
            >
              <span className="sd-action-tile__icon">⚙️</span>
              League Settings
            </button>
          )}
        </div>

        <PostAnnouncement
          leagueId={leagueId}
          ownerEmail={league.owner}
        />
        <LeagueAnnouncements leagueId={leagueId} />
        <LeagueActivityFeed leagueId={leagueId} />

        <Card title="Scoring System">
          <ul
            className="sd-text"
            style={{
              margin: 0,
              paddingLeft: "1.25rem",
            }}
          >
            <li>Win Game = +1</li>
            <li>Defeat Ranked Team = +2</li>
            <li>Cover Spread = +1</li>
            <li>Lose to 10+ Point Underdog = -3</li>
          </ul>
          <hr className="sd-divider" />
          <p className="sd-text sd-text--muted sd-text--sm">
            Maximum 4 points per team · Maximum 20 points per player
          </p>
          <p className="sd-text sd-text--muted sd-text--sm">
            Weekly Maximum: 20 Points
            <br />
            Season Maximum: Unlimited
          </p>
        </Card>
      </div>
    </AppShell>
  );
}