const SIGN_OUT_ITEM = {
  id: "signout",
  label: "Sign Out",
  icon: "🚪",
  isSignOut: true,
};

const ONBOARDING_NAV_ITEMS = [
  {
    id: "picks",
    label: "Picks",
    path: "/official/team-selection",
    icon: "🏈",
    match: (path) =>
      path.includes("/team-selection") ||
      path.startsWith(
        "/official/team-selection"
      ),
  },
  {
    id: "profile",
    label: "Profile",
    path: "/profile",
    icon: "👤",
    match: (path) =>
      path.startsWith("/profile"),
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
];

const COMPLETED_NAV_ITEMS = [
  {
    id: "dashboard",
    label: "Dashboard",
    path: "/dashboard",
    icon: "🏠",
    match: (path) =>
      path === "/dashboard" ||
      path === "/",
  },
  {
    id: "profile",
    label: "Profile",
    path: "/profile",
    icon: "👤",
    match: (path) =>
      path.startsWith("/profile"),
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
];

const ADMIN_NAV_ITEM = {
  id: "admin",
  label: "Admin",
  path: "/admin-dashboard",
  icon: "👑",
  match: (path) =>
    path.startsWith("/admin"),
};

const ACCOUNT_ITEMS = [
  {
    id: "account-settings",
    label: "Account Settings",
    icon: "⚙️",
    path: "/profile",
  },
  {
    id: "upgrade",
    label: "Upgrade Plan",
    icon: "💳",
    path: "/upgrade-plan",
  },
  {
    id: "help",
    label: "Help & Support",
    icon: "💬",
    path: "/official/faq",
  },
];

export function buildMobileMenuSections({
  isOnboarding,
  isAdmin,
}) {
  const navItems = isOnboarding
    ? ONBOARDING_NAV_ITEMS
    : isAdmin
      ? [
          ...COMPLETED_NAV_ITEMS,
          ADMIN_NAV_ITEM,
        ]
      : COMPLETED_NAV_ITEMS;

  const accountItems = ACCOUNT_ITEMS;

  return {
    navItems,
    accountItems,
    signOutItem: SIGN_OUT_ITEM,
  };
}
