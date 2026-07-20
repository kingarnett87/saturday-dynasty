import { Link, useLocation } from "react-router-dom";

const TABS = [
  {
    id: "home",
    label: "🏠 Home",
    path: "overview",
  },
  {
    id: "leaderboard",
    label: "🏆 Leaderboard",
    path: "",
  },
  {
    id: "picks",
    label: "📝 Picks",
    path: "team-selection",
  },
  {
    id: "history",
    label: "📜 History",
    path: "history",
  },
  {
    id: "announcements",
    label: "💬 Announcements",
    path: "announcements",
  },
  {
    id: "activity",
    label: "🔥 Activity",
    path: "activity",
  },
  {
    id: "mvp",
    label: "🏅 MVP",
    path: "mvp",
  },
  {
    id: "records",
    label: "📊 Records",
    path: "records",
  },
];

function isTabActive(
  tab,
  pathname,
  basePath
) {
  if (tab.id === "leaderboard") {
    return (
      pathname === basePath ||
      pathname === `${basePath}/standings`
    );
  }

  return pathname.startsWith(
    `${basePath}/${tab.path}`
  );
}

export default function LeagueNav({
  leagueId,
  isOwner = false,
  isAdminView = false,
}) {
  const location = useLocation();
  const basePath = `/league/${leagueId}`;
  const adminQuery = isAdminView
    ? "?adminView=1"
    : "";

  const buildPath = (path) => {
    if (!path) {
      return `${basePath}${adminQuery}`;
    }

    return `${basePath}/${path}${adminQuery}`;
  };

  return (
    <nav
      className="sd-league-nav"
      aria-label="League navigation"
    >
      <div className="sd-league-nav__track">
        {TABS.map((tab) => {
          const active = isTabActive(
            tab,
            location.pathname,
            basePath
          );
          const to = buildPath(
            tab.path
          );

          return (
            <Link
              key={tab.id}
              to={to}
              className={`sd-league-nav__tab ${
                active
                  ? "sd-league-nav__tab--active"
                  : ""
              }`}
            >
              {tab.label}
            </Link>
          );
        })}

        {isOwner && !isAdminView && (
          <Link
            to={buildPath("settings")}
            className={`sd-league-nav__tab ${
              location.pathname.startsWith(
                `${basePath}/settings`
              )
                ? "sd-league-nav__tab--active"
                : ""
            }`}
          >
            ⚙️ Settings
          </Link>
        )}
      </div>
    </nav>
  );
}
