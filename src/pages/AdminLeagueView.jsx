import {
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
  Navigate,
  Link,
} from "react-router-dom";

import {
  doc,
  getDoc,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import Logo from "../components/common/Logo";
import LeagueAnnouncements from "../components/LeagueAnnouncements";
import LeagueReviewPanel from "../components/admin/LeagueReviewPanel";
import {
  Badge,
  Button,
} from "../components/ui";
import OfficialLeagueBadge from "../components/OfficialLeagueBadge";
import { isAdminUser } from "../utils/admin";
import { isOfficialLeague } from "../utils/officialLeague";
import {
  fetchOwnerUsername,
  formatLeagueCreatedDate,
  formatLeagueTypeLabel,
  getLeagueModerationStatus,
  LEAGUE_STATUS_DELETED,
} from "../utils/leagueModeration";
import {
  getLeagueStatusBadge,
} from "../utils/leagueModerationUi";

const ADMIN_VIEW_LINKS = [
  {
    id: "standings",
    label: "🏆 Standings",
    path: (leagueId) =>
      `/league/${leagueId}/standings?adminView=1`,
  },
  {
    id: "members",
    label: "👥 Members & Picks",
    path: (leagueId) =>
      `/league/${leagueId}/members?adminView=1`,
  },
  {
    id: "history",
    label: "📈 League History",
    path: (leagueId) =>
      `/admin/league/${leagueId}/history`,
  },
  {
    id: "activity",
    label: "🔥 Activity",
    path: (leagueId) =>
      `/league/${leagueId}/activity?adminView=1`,
  },
  {
    id: "announcements",
    label: "💬 Announcements",
    path: (leagueId) =>
      `/league/${leagueId}/announcements?adminView=1`,
  },
  {
    id: "mvp",
    label: "🏅 MVP",
    path: (leagueId) =>
      `/league/${leagueId}/mvp?adminView=1`,
  },
];

export default function AdminLeagueView() {
  const { leagueId } = useParams();
  const navigate = useNavigate();

  const [league, setLeague] =
    useState(null);
  const [ownerUsername,
    setOwnerUsername] =
    useState("");
  const [loading, setLoading] =
    useState(true);
  const [showReview,
    setShowReview] =
    useState(false);

  const isAdmin = isAdminUser(
    auth.currentUser
  );

  useEffect(() => {
    loadLeague();
  }, [leagueId]);

  const loadLeague = async () => {
    setLoading(true);

    try {
      const leagueSnap = await getDoc(
        doc(
          db,
          "leagues",
          leagueId
        )
      );

      if (leagueSnap.exists()) {
        const leagueData = {
          id: leagueSnap.id,
          ...leagueSnap.data(),
        };

        setLeague(leagueData);

        const username =
          await fetchOwnerUsername(
            leagueData
          );

        setOwnerUsername(username);
      } else {
        setLeague(null);
      }
    } catch (error) {
      console.error(error);
      setLeague(null);
    }

    setLoading(false);
  };

  const handleLeagueUpdated = (
    deletedLeagueId
  ) => {
    if (deletedLeagueId) {
      navigate("/admin/manage");
      return;
    }

    loadLeague();
  };

  if (!isAdmin) {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  if (loading) {
    return (
      <div className="sd-moderation-page">
        <PageNav />
        <p className="sd-text sd-text--muted">
          Loading league...
        </p>
      </div>
    );
  }

  if (!league) {
    return (
      <div className="sd-moderation-page">
        <PageNav />
        <div className="sd-moderation-empty sd-stadium-panel">
          <h2>League Not Found</h2>
          <Button
            variant="secondary"
            onClick={() =>
              navigate("/admin/manage")
            }
          >
            ← League Moderation Center
          </Button>
        </div>
      </div>
    );
  }

  const statusBadge =
    getLeagueStatusBadge(league);
  const isDeleted =
    getLeagueModerationStatus(
      league
    ) === LEAGUE_STATUS_DELETED;

  return (
    <div className="sd-moderation-page">
      <PageNav />

      <div className="sd-page-brand">
        <Logo size="page" glow />
        <div>
          <h1 className="sd-page-brand__title">
            Admin League View
          </h1>
          <p className="sd-page-brand__subtitle">
            Read-only league hub connected to the
            League Moderation Center.
          </p>
        </div>
      </div>

      <div className="sd-admin-league-hub sd-stadium-panel">
        <div className="sd-admin-league-hub__header">
          <div>
            <h2 className="sd-admin-league-hub__title">
              🏈{" "}
              <span>{league.leagueName}</span>
              {isOfficialLeague(league) && (
                <>
                  {" "}
                  <OfficialLeagueBadge />
                </>
              )}
            </h2>
            <p className="sd-text sd-text--muted sd-text--sm">
              League ID: {leagueId}
            </p>
          </div>
          <Badge
            variant={statusBadge.variant}
          >
            {statusBadge.label}
          </Badge>
        </div>

        <div className="sd-moderation-info-grid">
          <div>
            <span className="sd-moderation-info-grid__label">
              Owner
            </span>
            <strong>
              {ownerUsername || "Unknown"}
            </strong>
            <p className="sd-text sd-text--muted sd-text--sm">
              {league.owner}
            </p>
          </div>
          <div>
            <span className="sd-moderation-info-grid__label">
              Code
            </span>
            <strong>
              {league.leagueCode || "—"}
            </strong>
          </div>
          <div>
            <span className="sd-moderation-info-grid__label">
              Members
            </span>
            <strong>
              {league.members?.length || 0}
            </strong>
          </div>
          <div>
            <span className="sd-moderation-info-grid__label">
              Type
            </span>
            <strong>
              {formatLeagueTypeLabel(league)}
            </strong>
          </div>
          <div>
            <span className="sd-moderation-info-grid__label">
              Created
            </span>
            <strong>
              {formatLeagueCreatedDate(
                league.createdAt
              )}
            </strong>
          </div>
        </div>

        {isDeleted && (
          <p className="sd-alert sd-alert--warning">
            This league is marked deleted. Browsing
            may be limited, but moderation history
            remains available.
          </p>
        )}

        <div className="sd-admin-league-hub__actions">
          <Button
            variant="gold"
            onClick={() =>
              setShowReview(true)
            }
          >
            👀 Review League
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              navigate("/admin/manage")
            }
          >
            ← Moderation Center
          </Button>
        </div>
      </div>

      <section className="sd-admin-league-hub__section">
        <h3 className="sd-moderation-panel__section-title">
          Browse League (Read-Only)
        </h3>
        <div className="sd-admin-league-hub__grid">
          {ADMIN_VIEW_LINKS.map((link) => (
            <Button
              key={link.id}
              variant="secondary"
              onClick={() =>
                navigate(
                  link.path(leagueId)
                )
              }
              disabled={isDeleted}
            >
              {link.label}
            </Button>
          ))}
        </div>
        {isDeleted && (
          <p className="sd-text sd-text--muted sd-text--sm">
            Deleted leagues cannot be browsed in
            the live league hub.
          </p>
        )}
      </section>

      <section className="sd-admin-league-hub__section">
        <h3 className="sd-moderation-panel__section-title">
          Announcements Preview
        </h3>
        <LeagueAnnouncements
          leagueId={leagueId}
        />
      </section>

      <div className="sd-admin-league-hub__footer">
        <Link to="/admin/manage">
          ← Back to League Moderation Center
        </Link>
      </div>

      {showReview && (
        <LeagueReviewPanel
          league={league}
          ownerUsername={
            ownerUsername || "Unknown"
          }
          adminEmail={
            auth.currentUser?.email
          }
          onClose={() =>
            setShowReview(false)
          }
          onUpdated={
            handleLeagueUpdated
          }
        />
      )}
    </div>
  );
}
