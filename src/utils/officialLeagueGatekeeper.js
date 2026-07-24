import { isAdminUser } from "./admin";

export const ONBOARDING_GLOBAL_PATHS = [
  "/profile",
  "/official/onboarding",
  "/official/championship-prizes",
  "/official/team-selection",
  "/official/scoring",
  "/official/faq",
  "/terms",
  "/suspended",
];

export function isOnboardingTeamSelectionPath(
  pathname
) {
  return /^\/league\/[^/]+\/team-selection\/?$/.test(
    pathname
  );
}

export function isLeagueHubPath(pathname) {
  return /^\/league\/[^/]+(\/.*)?$/.test(
    pathname
  );
}

export function isLeagueDiscoveryPath(
  pathname
) {
  return (
    pathname === "/leagues" ||
    pathname === "/join-league" ||
    pathname === "/join" ||
    pathname.startsWith("/join/") ||
    pathname === "/public-leagues" ||
    pathname.startsWith("/join-league?")
  );
}

export function resolveOnboardingLeagueId(
  sources = {}
) {
  return (
    sources.flagshipLeagueId ||
    sources.officialLeagueId ||
    null
  );
}

export function isPlatformAdmin(
  user,
  userDoc
) {
  return (
    isAdminUser(user) ||
    userDoc?.role === "admin"
  );
}

export function logOfficialPicksStatus(
  uid,
  userDoc
) {
  console.log(
    "Official Picks Status",
    {
      uid: uid || null,
      hasCompletedOfficialPicks:
        userDoc?.hasCompletedOfficialPicks ===
        true,
      officialLeagueCompleted:
        userDoc?.officialLeagueCompleted ===
        true,
      officialLeaguePicksConfirmed:
        userDoc?.officialLeaguePicksConfirmed ===
        true,
    }
  );
}

export function hasConfirmedOfficialPicks(
  userDoc
) {
  return (
    userDoc?.hasCompletedOfficialPicks ===
      true ||
    userDoc?.officialLeagueCompleted ===
      true ||
    userDoc?.officialLeaguePicksConfirmed ===
      true
  );
}

export function hasOfficialLeagueAccess(
  userDoc,
  isAdmin = false,
  options = {}
) {
  if (
    options.skipOnboarding === true
  ) {
    return true;
  }

  if (isAdmin) {
    return true;
  }

  if (
    hasConfirmedOfficialPicks(
      userDoc
    )
  ) {
    return true;
  }

  return (
    options.picksConfirmed === true
  );
}

export function isPathAllowedDuringOnboarding(
  pathname,
  flagshipLeagueId
) {
  if (
    ONBOARDING_GLOBAL_PATHS.some(
      (allowedPath) =>
        pathname === allowedPath ||
        pathname.startsWith(
          `${allowedPath}/`
        )
    )
  ) {
    return true;
  }

  if (
    isOnboardingTeamSelectionPath(
      pathname
    )
  ) {
    console.log(
      "[ONBOARDING] allowing team-selection",
      {
        pathname,
        flagshipLeagueId,
      }
    );

    return true;
  }

  if (isLeagueHubPath(pathname)) {
    console.log(
      "[ONBOARDING] allowing league hub",
      { pathname }
    );

    return true;
  }

  if (
    isLeagueDiscoveryPath(pathname)
  ) {
    return true;
  }

  return false;
}

export function formatOfficialPickDate(
  timestamp
) {
  if (!timestamp) {
    return "—";
  }

  const date = timestamp.toDate
    ? timestamp.toDate()
    : new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );
}
