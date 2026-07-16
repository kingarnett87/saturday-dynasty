import {
  Link,
  useLocation,
} from "react-router-dom";
import {
  resolvePublicDisplayName,
} from "../../utils/publicDisplay";
import Button from "../ui/Button";
import Logo from "../common/Logo";
import { useOnboardingGate } from "../../hooks/useOnboardingGate";
import { useSignOut } from "../auth/SignOutProvider";

export default function AppNav() {
  const location = useLocation();
  const {
    user,
    userDoc,
    isAdmin,
    hasFullAccess,
    isOnboarding,
  } = useOnboardingGate();

  const isActive = (path) => {
    if (path === "/dashboard") {
      return (
        location.pathname ===
          "/dashboard" ||
        location.pathname === "/"
      );
    }

    if (path === "/terms") {
      return (
        location.pathname === "/terms"
      );
    }

    return location.pathname.startsWith(
      path
    );
  };

  const onboardingNavLinks = [
    {
      label: "Complete Picks",
      path: "/official/team-selection",
    },
    {
      label: "Profile",
      path: "/profile",
    },
    {
      label: "Rules",
      path: "/terms",
    },
    {
      label: "Scoring",
      path: "/official/scoring",
    },
    {
      label: "FAQ",
      path: "/official/faq",
    },
  ];

  const completedNavLinks = [
    {
      label: "Dashboard",
      path: "/dashboard",
    },
    {
      label: "Profile",
      path: "/profile",
    },
    {
      label: "Rules",
      path: "/terms",
    },
    {
      label: "Scoring",
      path: "/official/scoring",
    },
    {
      label: "FAQ",
      path: "/official/faq",
    },
  ];

  const adminNavLinks = [
    {
      label: "Dashboard",
      path: "/dashboard",
    },
    {
      label: "Profile",
      path: "/profile",
    },
    {
      label: "Admin",
      path: "/admin-dashboard",
    },
  ];

  const navLinks = isOnboarding
    ? onboardingNavLinks
    : isAdmin
      ? adminNavLinks
      : completedNavLinks;

  const { requestSignOut } =
    useSignOut();

  if (!user) {
    return null;
  }

  const displayName =
    resolvePublicDisplayName({
      username: userDoc?.username,
      uid: user.uid,
    });

  const brandPath = hasFullAccess
    ? "/dashboard"
    : "/official/onboarding";

  return (
    <nav className="sd-nav sd-nav--desktop-only">
      <div className="sd-nav__inner">
        <Link
          to={brandPath}
          className="sd-nav__brand"
        >
          <Logo size="nav" glow />
        </Link>

        <div className="sd-nav__links">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`sd-nav__link ${
                isActive(link.path)
                  ? "sd-nav__link--active"
                  : ""
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="sd-nav__actions">
          <span
            className="sd-text sd-text--sm sd-text--muted"
            style={{
              color: "var(--sd-text-on-nav)",
              maxWidth: "180px",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {displayName}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={requestSignOut}
            style={{
              color: "var(--sd-text-on-nav)",
            }}
          >
            Logout
          </Button>
        </div>
      </div>
    </nav>
  );
}
