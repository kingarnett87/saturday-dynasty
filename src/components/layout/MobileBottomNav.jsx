import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";

import { useSignOut } from "../auth/SignOutProvider";
import { useOnboardingGate } from "../../hooks/useOnboardingGate";
import { useMobileMenu } from "./MobileMenuContext";

const SIGN_OUT_ITEM = {
  id: "signout",
  label: "Sign Out",
  icon: "🚪",
  isSignOut: true,
};

const ONBOARDING_ITEMS = [
  {
    id: "picks",
    label: "Picks",
    path: "/official/team-selection",
    icon: "🏈",
    match: (path) =>
      path.includes("/team-selection") ||
      path.startsWith("/official/team-selection"),
  },
  {
    id: "profile",
    label: "Profile",
    path: "/profile",
    icon: "👤",
    match: (path) => path.startsWith("/profile"),
  },
  {
    id: "rules",
    label: "Rules",
    path: "/terms",
    icon: "📖",
    match: (path) => path === "/terms",
  },
  {
    id: "scoring",
    label: "Scoring",
    path: "/official/scoring",
    icon: "📊",
    match: (path) =>
      path.startsWith("/official/scoring"),
  },
  SIGN_OUT_ITEM,
];

const COMPLETED_USER_ITEMS = [
  {
    id: "dashboard",
    label: "Dashboard",
    path: "/dashboard",
    icon: "🏠",
    match: (path) =>
      path === "/dashboard" || path === "/",
  },
  {
    id: "profile",
    label: "Profile",
    path: "/profile",
    icon: "👤",
    match: (path) => path.startsWith("/profile"),
  },
  {
    id: "rules",
    label: "Rules",
    path: "/terms",
    icon: "📖",
    match: (path) => path === "/terms",
  },
  {
    id: "scoring",
    label: "Scoring",
    path: "/official/scoring",
    icon: "📊",
    match: (path) =>
      path.startsWith("/official/scoring"),
  },
  SIGN_OUT_ITEM,
];

const ADMIN_EXTRA_ITEM = {
  id: "admin",
  label: "Admin",
  path: "/admin-dashboard",
  icon: "👑",
  match: (path) =>
    path.startsWith("/admin"),
};

function buildBottomNavItems({
  isOnboarding,
  isAdmin,
}) {
  if (isOnboarding) {
    return ONBOARDING_ITEMS;
  }

  if (isAdmin) {
    return [
      ...COMPLETED_USER_ITEMS,
      ADMIN_EXTRA_ITEM,
    ];
  }

  return COMPLETED_USER_ITEMS;
}

export default function MobileBottomNav() {
  const location = useLocation();
  const { requestSignOut } =
    useSignOut();
  const { menuOpen } =
    useMobileMenu();
  const {
    user,
    isAdmin,
    isOnboarding,
  } = useOnboardingGate();

  if (!user || !menuOpen) {
    return null;
  }

  const items = buildBottomNavItems({
    isOnboarding,
    isAdmin,
  });

  return createPortal(
    <nav
      className="sd-bottom-nav sd-bottom-nav--menu-open"
      aria-label="Mobile navigation"
    >
      <div className="sd-bottom-nav__inner">
        {items.map((item) => {
          if (item.isSignOut) {
            return (
              <button
                key={item.id}
                type="button"
                className="sd-bottom-nav__item sd-bottom-nav__item--signout"
                onClick={requestSignOut}
                aria-label="Sign Out"
              >
                <span
                  className="sd-bottom-nav__icon"
                  aria-hidden
                >
                  {item.icon}
                </span>
                <span className="sd-bottom-nav__label">
                  {item.label}
                </span>
              </button>
            );
          }

          const active = item.match(
            location.pathname
          );

          return (
            <Link
              key={item.id}
              to={item.path}
              className={`sd-bottom-nav__item ${
                active
                  ? "sd-bottom-nav__item--active"
                  : ""
              }`}
            >
              <span
                className="sd-bottom-nav__icon"
                aria-hidden
              >
                {item.icon}
              </span>
              <span className="sd-bottom-nav__label">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>,
    document.body
  );
}
