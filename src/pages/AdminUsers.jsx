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
import UserReviewPanel from "../components/admin/UserReviewPanel";
import {
  Badge,
  Button,
} from "../components/ui";
import { isAdminUser } from "../utils/admin";
import {
  filterUsers,
  loadAllLeagues,
  userMatchesSearch,
} from "../utils/userModeration";
import {
  getAccountStatusLabel,
  getAccountType,
  getAccountTypeLabel,
  isUserSuspended,
} from "../utils/userRoles";
import {
  formatLeagueCreatedDate,
} from "../utils/leagueModeration";

const USER_FILTERS = [
  { id: "all", label: "All" },
  {
    id: "active",
    label: "Active",
  },
  {
    id: "suspended",
    label: "Suspended",
  },
  {
    id: "owners",
    label: "Owners",
  },
  {
    id: "players",
    label: "Players",
  },
  {
    id: "recent",
    label: "Recently Registered",
  },
];

export default function AdminUsers() {
  const navigate = useNavigate();
  const [searchParams] =
    useSearchParams();
  const [users, setUsers] =
    useState([]);
  const [leagues, setLeagues] =
    useState([]);
  const [loading, setLoading] =
    useState(true);
  const [activeFilter,
    setActiveFilter] =
    useState("all");
  const [searchTerm,
    setSearchTerm] =
    useState("");
  const [reviewUserId,
    setReviewUserId] =
    useState(null);
  const [refreshKey,
    setRefreshKey] =
    useState(0);

  useEffect(() => {
    if (
      !isAdminUser(
        auth.currentUser
      )
    ) {
      return;
    }

    const unsubscribe =
      onSnapshot(
        collection(
          db,
          "users"
        ),
        (snapshot) => {
          setUsers(
            snapshot.docs.map(
              (userDoc) => ({
                id: userDoc.id,
                ...userDoc.data(),
              })
            )
          );
          setLoading(false);
        },
        (error) => {
          console.error(error);
          setLoading(false);
        }
      );

    loadAllLeagues().then(
      setLeagues
    );

    return unsubscribe;
  }, [refreshKey]);

  useEffect(() => {
    const reviewId =
      searchParams.get(
        "review"
      );

    if (reviewId) {
      setReviewUserId(reviewId);
    }
  }, [searchParams]);

  const filteredUsers =
    useMemo(() => {
      const filtered =
        filterUsers(
          users,
          activeFilter
        );

      return filtered.filter(
        (user) =>
          userMatchesSearch(
            user,
            searchTerm,
            leagues
          )
      );
    }, [
      users,
      leagues,
      activeFilter,
      searchTerm,
    ]);

  if (
    !isAdminUser(
      auth.currentUser
    )
  ) {
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        <PageNav />
        <h1>Access Denied</h1>
      </div>
    );
  }

  const reviewUser =
    users.find(
      (user) =>
        user.id === reviewUserId
    ) || null;

  return (
    <div className="sd-admin-page">
      <PageNav showDashboard={false} />

      <div className="sd-page-brand">
        <Logo
          size="page"
          glow
        />
        <div>
          <span className="sd-gameday-strip">
            User Management
          </span>
          <h1 className="sd-page-brand__title">
            Admin User Management
            Center
          </h1>
          <p className="sd-page-brand__subtitle">
            Search users, review
            accounts, suspend, promote,
            and delete.
          </p>
        </div>
      </div>

      <div className="sd-action-bar">
        <Button
          variant="secondary"
          onClick={() =>
            navigate(
              "/admin-dashboard"
            )
          }
        >
          ← Admin Dashboard
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            navigate("/admin/manage")
          }
        >
          League Management
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            navigate(
              "/admin/audit-log"
            )
          }
        >
          Audit Log
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            navigate(
              "/admin/reports"
            )
          }
        >
          Reports Center
        </Button>
      </div>

      <div className="sd-moderation-toolbar sd-stadium-panel">
        <input
          className="sd-input"
          type="search"
          placeholder="Search username, email, user ID, league name..."
          value={searchTerm}
          onChange={(event) =>
            setSearchTerm(
              event.target.value
            )
          }
        />

        <div className="sd-moderation-tabs">
          {USER_FILTERS.map(
            (filter) => (
              <button
                key={filter.id}
                type="button"
                className={`sd-moderation-tab ${
                  activeFilter ===
                  filter.id
                    ? "sd-moderation-tab--active"
                    : ""
                }`}
                onClick={() =>
                  setActiveFilter(
                    filter.id
                  )
                }
              >
                {filter.label}
              </button>
            )
          )}
        </div>
      </div>

      {loading && (
        <p className="sd-text sd-text--muted">
          Loading users...
        </p>
      )}

      {!loading &&
        filteredUsers.length ===
          0 && (
          <div className="sd-moderation-empty sd-stadium-panel">
            <p className="sd-text">
              No users match this
              search.
            </p>
          </div>
        )}

      <div className="sd-moderation-grid">
        {filteredUsers.map(
          (user) => {
            const accountType =
              getAccountType(user);

            return (
              <div
                key={user.id}
                className="sd-moderation-card sd-stadium-panel"
              >
                <div className="sd-moderation-card__header">
                  <h3 className="sd-moderation-card__title">
                    {user.username ||
                      "Unknown"}
                  </h3>
                  <Badge
                    variant={
                      isUserSuspended(
                        user
                      )
                        ? "warning"
                        : "green"
                    }
                  >
                    {getAccountStatusLabel(
                      user
                    )}
                  </Badge>
                </div>

                <div className="sd-moderation-card__meta">
                  <p>
                    <strong>
                      Email:
                    </strong>{" "}
                    {user.email}
                  </p>
                  <p>
                    <strong>
                      Type:
                    </strong>{" "}
                    {getAccountTypeLabel(
                      accountType
                    )}
                  </p>
                  <p>
                    <strong>
                      Joined:
                    </strong>{" "}
                    {formatLeagueCreatedDate(
                      user.createdAt
                    )}
                  </p>
                  <p className="sd-text sd-text--muted sd-text--sm">
                    {user.id}
                  </p>
                </div>

                <div className="sd-moderation-card__actions">
                  <Button
                    variant="gold"
                    size="sm"
                    onClick={() =>
                      setReviewUserId(
                        user.id
                      )
                    }
                  >
                    Review User
                  </Button>
                </div>
              </div>
            );
          }
        )}
      </div>

      {reviewUserId && (
        <UserReviewPanel
          userId={reviewUserId}
          adminEmail={
            auth.currentUser
              ?.email
          }
          adminUsername={
            reviewUser?.username ||
            null
          }
          onClose={() =>
            setReviewUserId(null)
          }
          onUpdated={() =>
            setRefreshKey(
              (value) => value + 1
            )
          }
        />
      )}
    </div>
  );
}
