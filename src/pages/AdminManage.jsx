import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  collection,
  onSnapshot,
} from "firebase/firestore";

import {
  auth,
  db,
} from "../firebase";

import PageNav from "../components/PageNav";
import Logo from "../components/common/Logo";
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
  leagueMatchesSearch,
  LEAGUE_STATUS_ACTIVE,
  LEAGUE_STATUS_DELETED,
  LEAGUE_STATUS_SUSPENDED,
} from "../utils/leagueModeration";
import {
  getLeagueStatusBadge,
} from "../utils/leagueModerationUi";

const STATUS_TABS = [
  { id: "all", label: "All" },
  {
    id: LEAGUE_STATUS_ACTIVE,
    label: "Active",
  },
  {
    id: LEAGUE_STATUS_SUSPENDED,
    label: "Suspended",
  },
  {
    id: LEAGUE_STATUS_DELETED,
    label: "Deleted",
  },
];

export default function AdminManage() {
  const navigate = useNavigate();
  const [searchParams] =
    useSearchParams();
  const [leagues, setLeagues] =
    useState([]);
  const [ownerNames,
    setOwnerNames] =
    useState({});
  const [loading, setLoading] =
    useState(true);
  const [activeTab, setActiveTab] =
    useState("all");
  const [searchTerm,
    setSearchTerm] =
    useState("");
  const [reviewLeague,
    setReviewLeague] =
    useState(null);
  const [reviewOwnerName,
    setReviewOwnerName] =
    useState("");

  useEffect(() => {
    const unsubscribe =
      onSnapshot(
        collection(db, "leagues"),
        async (snapshot) => {
          const leaguesData =
            snapshot.docs.map(
              (leagueDoc) => ({
                id: leagueDoc.id,
                ...leagueDoc.data(),
              })
            );

          setLeagues(leaguesData);

          const names = {};

          await Promise.all(
            leaguesData.map(
              async (league) => {
                names[league.id] =
                  await fetchOwnerUsername(
                    league
                  );
              }
            )
          );

          setOwnerNames(names);
          setLoading(false);
        },
        (error) => {
          console.error(error);
          setLoading(false);
        }
      );

    return () => unsubscribe();
  }, []);

  const statusCounts =
    useMemo(() => {
      const counts = {
        all: leagues.length,
        [LEAGUE_STATUS_ACTIVE]: 0,
        [LEAGUE_STATUS_SUSPENDED]: 0,
        [LEAGUE_STATUS_DELETED]: 0,
      };

      for (const league of leagues) {
        const status =
          getLeagueModerationStatus(
            league
          );
        counts[status] += 1;
      }

      return counts;
    }, [leagues]);

  const filteredLeagues =
    useMemo(() => {
      return leagues
        .filter((league) => {
          const status =
            getLeagueModerationStatus(
              league
            );

          if (
            activeTab !== "all" &&
            status !== activeTab
          ) {
            return false;
          }

          return leagueMatchesSearch(
            league,
            ownerNames[league.id],
            searchTerm
          );
        })
        .sort((a, b) =>
          (
            a.leagueName || ""
          ).localeCompare(
            b.leagueName || ""
          )
        );
    }, [
      leagues,
      activeTab,
      searchTerm,
      ownerNames,
    ]);

  const openReview = (
    league
  ) => {
    setReviewLeague(league);
    setReviewOwnerName(
      ownerNames[league.id] ||
        "Unknown"
    );
  };

  useEffect(() => {
    const reviewLeagueId =
      searchParams.get("review");

    if (
      !reviewLeagueId ||
      loading
    ) {
      return;
    }

    const league = leagues.find(
      (item) =>
        item.id === reviewLeagueId
    );

    if (
      league &&
      reviewLeague?.id !==
        reviewLeagueId
    ) {
      openReview(league);
    }
  }, [
    searchParams,
    leagues,
    loading,
    ownerNames,
    reviewLeague?.id,
  ]);

  const handleLeagueUpdated = (
    deletedLeagueId
  ) => {
    if (deletedLeagueId) {
      setLeagues((current) =>
        current.filter(
          (league) =>
            league.id !==
            deletedLeagueId
        )
      );
      setReviewLeague(null);
      return;
    }

    setReviewLeague((current) => {
      if (!current) {
        return null;
      }

      const refreshed =
        leagues.find(
          (league) =>
            league.id ===
            current.id
        );

      return refreshed || current;
    });
  };

  if (
    !isAdminUser(
      auth.currentUser
    )
  ) {
    return (
      <div className="sd-page-center">
        <h1>Access Denied</h1>
      </div>
    );
  }

  return (
    <div className="sd-moderation-page">
      <PageNav />

      <div className="sd-page-brand">
        <Logo
          size="page"
          glow
        />
        <div>
          <h1 className="sd-page-brand__title">
            League Moderation Center
          </h1>
          <p className="sd-page-brand__subtitle">
            Review, suspend, restore, and
            permanently delete leagues.
          </p>
        </div>
      </div>

      <div className="sd-moderation-toolbar">
        <div className="sd-moderation-tabs">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`sd-moderation-tabs__tab ${
                activeTab === tab.id
                  ? "sd-moderation-tabs__tab--active"
                  : ""
              }`}
              onClick={() =>
                setActiveTab(tab.id)
              }
            >
              {tab.label} (
              {statusCounts[tab.id] ??
                statusCounts.all}
              )
            </button>
          ))}
        </div>

        <input
          className="sd-input sd-moderation-search"
          type="search"
          placeholder="Search league name, owner username, or email"
          value={searchTerm}
          onChange={(event) =>
            setSearchTerm(
              event.target.value
            )
          }
        />
      </div>

      {loading && (
        <p className="sd-text sd-text--muted">
          Loading leagues...
        </p>
      )}

      {!loading &&
        filteredLeagues.length ===
          0 && (
          <div className="sd-moderation-empty sd-stadium-panel">
            <p className="sd-text">
              No leagues match this
              filter.
            </p>
          </div>
        )}

      <div className="sd-moderation-grid">
        {filteredLeagues.map(
          (league) => {
            const statusBadge =
              getLeagueStatusBadge(
                league
              );
            const ownerUsername =
              ownerNames[league.id] ||
              "Unknown";

            return (
              <div
                key={league.id}
                className="sd-moderation-card sd-stadium-panel"
              >
                <div className="sd-moderation-card__header">
                  <h3 className="sd-moderation-card__title">
                    <span>{league.leagueName}</span>
                    {isOfficialLeague(league) && (
                      <>
                        {" "}
                        <OfficialLeagueBadge />
                      </>
                    )}
                  </h3>
                  <Badge
                    variant={
                      statusBadge.variant
                    }
                  >
                    {statusBadge.label}
                  </Badge>
                </div>

                <div className="sd-moderation-card__meta">
                  <p>
                    <strong>
                      Owner:
                    </strong>{" "}
                    {ownerUsername}
                  </p>
                  <p className="sd-text sd-text--muted sd-text--sm">
                    {league.owner}
                  </p>
                  <p>
                    <strong>
                      Members:
                    </strong>{" "}
                    {league.members
                      ?.length || 0}
                  </p>
                  <p>
                    <strong>
                      Type:
                    </strong>{" "}
                    {formatLeagueTypeLabel(
                      league
                    )}
                  </p>
                  <p>
                    <strong>
                      Created:
                    </strong>{" "}
                    {formatLeagueCreatedDate(
                      league.createdAt
                    )}
                  </p>
                </div>

                <div className="sd-moderation-card__actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      navigate(
                        `/admin/league/${league.id}`
                      )
                    }
                  >
                    👁 View League
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      openReview(
                        league
                      )
                    }
                  >
                    👀 Review League
                  </Button>
                </div>
              </div>
            );
          }
        )}
      </div>

      {reviewLeague && (
        <LeagueReviewPanel
          league={reviewLeague}
          ownerUsername={
            reviewOwnerName
          }
          adminEmail={
            auth.currentUser?.email
          }
          onClose={() =>
            setReviewLeague(null)
          }
          onUpdated={
            handleLeagueUpdated
          }
        />
      )}
    </div>
  );
}
