import {
  useEffect,
  useState,
} from "react";
import {
  Navigate,
  useLocation,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { auth } from "../firebase";
import { isUserSuspended } from "../utils/userRoles";
import {
  getFlagshipOnboardingStatus,
  FLAGSHIP_REQUIRED_MESSAGE,
  trackOnboardingRedirect,
} from "../utils/flagshipLeague";
import {
  hasOfficialLeagueAccess,
  isPathAllowedDuringOnboarding,
  isPlatformAdmin,
  resolveOnboardingLeagueId,
} from "../utils/officialLeagueGatekeeper";
import {
  buildFlagshipCacheKey,
  invalidateFlagshipStatusCache,
  readFlagshipCache,
  setCachedFlagshipStatus,
} from "../utils/flagshipStatusCache";
import {
  OFFICIAL_LEAGUE_LOOKUP_TIMEOUT_MS,
  withTimeout,
} from "../utils/withTimeout";
import AppLoading from "./common/AppLoading";
import BetaModeNotice from "./common/BetaModeNotice";
import MobileChromeLayout from "./layout/MobileChromeLayout";
import PendingLeagueInviteHandler from "./PendingLeagueInviteHandler";
import { useSystemMode } from "../hooks/useSystemMode";
import {
  hasPendingLeagueInvite,
  savePendingLeagueInvite,
} from "../utils/pendingLeagueInvite";

export default function ProtectedRoute({
  children,
}) {
  const location = useLocation();
  const {
    user,
    userDoc,
    authLoading,
    isAdminByEmail,
  } = useAuth();
  const sessionUser =
    user ?? auth.currentUser;
  const authStatePending =
    user === undefined &&
    !auth.currentUser;
  const {
    isBetaMode,
    loading: systemModeLoading,
  } = useSystemMode();
  const [flagshipStatus,
    setFlagshipStatus] =
    useState(() =>
      readFlagshipCache(
        buildFlagshipCacheKey({
          uid: sessionUser?.uid,
          isBetaMode,
          userDoc,
        })
      ) ?? undefined
    );

  const [
    pendingInviteHandled,
    setPendingInviteHandled,
  ] = useState(false);

  const onChampionshipOnboardingPage =
    location.pathname ===
    "/official/championship-prizes";

  const loadingOfficialLeague =
    sessionUser &&
    !systemModeLoading &&
    !isPlatformAdmin(
      sessionUser,
      userDoc
    ) &&
    !isBetaMode &&
    !onChampionshipOnboardingPage &&
    flagshipStatus === undefined;

  useEffect(() => {
    if (
      authLoading ||
      systemModeLoading
    ) {
      return;
    }

    if (!sessionUser?.uid) {
      invalidateFlagshipStatusCache();
      setFlagshipStatus(null);
      return;
    }

    const cacheKey =
      buildFlagshipCacheKey({
        uid: sessionUser.uid,
        isBetaMode,
        userDoc,
      });

    const cachedStatus =
      readFlagshipCache(cacheKey);

    if (cachedStatus !== undefined) {
      setFlagshipStatus(cachedStatus);
      return;
    }

    if (
      isPlatformAdmin(
        sessionUser,
        userDoc
      )
    ) {
      const status = {
        ready: true,
        needsPicks: false,
        picksConfirmed: true,
        leagueId: null,
        message: null,
      };

      setCachedFlagshipStatus(
        cacheKey,
        status
      );
      setFlagshipStatus(status);
      return;
    }

    if (isBetaMode) {
      const status = {
        ready: true,
        needsPicks: false,
        picksConfirmed: true,
        leagueId: null,
        message: null,
      };

      setCachedFlagshipStatus(
        cacheKey,
        status
      );
      setFlagshipStatus(status);
      return;
    }

    if (
      userDoc === undefined &&
      !isAdminByEmail
    ) {
      return;
    }

    let cancelled = false;

    const loadFlagshipStatus =
      async () => {
        try {
          const status =
            await withTimeout(
              getFlagshipOnboardingStatus(
                {
                  uid: sessionUser.uid,
                  email:
                    sessionUser.email,
                }
              ),
              OFFICIAL_LEAGUE_LOOKUP_TIMEOUT_MS,
              "Onboarding status"
            );

          if (!cancelled) {
            if (status.message) {
              sessionStorage.setItem(
                "flagshipMembershipMessage",
                status.message
              );
            }

            setCachedFlagshipStatus(
              cacheKey,
              status
            );
            setFlagshipStatus(status);
          }
        } catch (error) {
          console.error(error);

          if (!cancelled) {
            const fallbackStatus = {
              ready: true,
              needsPicks: true,
              picksConfirmed: false,
              leagueId: null,
              message: null,
            };

            setCachedFlagshipStatus(
              cacheKey,
              fallbackStatus
            );
            setFlagshipStatus(
              fallbackStatus
            );
          }
        }
      };

    setFlagshipStatus(undefined);
    loadFlagshipStatus();

    return () => {
      cancelled = true;
    };
  }, [
    authLoading,
    systemModeLoading,
    sessionUser?.uid,
    sessionUser?.email,
    userDoc,
    isBetaMode,
    isAdminByEmail,
  ]);

  if (
    authStatePending ||
    authLoading ||
    systemModeLoading ||
    loadingOfficialLeague
  ) {
    return (
      <MobileChromeLayout>
        <AppLoading message="Checking authentication..." />
      </MobileChromeLayout>
    );
  }

  if (!sessionUser) {
    const inviteCode =
      new URLSearchParams(
        location.search
      ).get("code");

    if (
      location.pathname ===
        "/join-league" &&
      inviteCode
    ) {
      savePendingLeagueInvite({
        code: inviteCode,
        source: "protected_route",
      });
    }

    return (
      <MobileChromeLayout>
        <Navigate
          to="/login"
          state={{
            from:
              location.pathname +
              location.search,
          }}
        />
      </MobileChromeLayout>
    );
  }

  const isAdmin = isPlatformAdmin(
    sessionUser,
    userDoc
  );
  const isSuspended =
    userDoc &&
    isUserSuspended(userDoc);
  const onSuspendedPage =
    location.pathname ===
    "/suspended";
  const onAdminPage =
    location.pathname.startsWith(
      "/admin"
    );

  if (
    isSuspended &&
    !isAdmin &&
    !onSuspendedPage &&
    !onAdminPage
  ) {
    return (
      <MobileChromeLayout>
        <Navigate to="/suspended" />
      </MobileChromeLayout>
    );
  }

  if (
    userDoc?.requiresUsernameChange &&
    !isAdmin &&
    location.pathname !==
      "/profile" &&
    !onSuspendedPage
  ) {
    return (
      <MobileChromeLayout>
        <Navigate to="/profile" />
      </MobileChromeLayout>
    );
  }

  const hasFullAccess =
    hasOfficialLeagueAccess(
      userDoc,
      isAdmin,
      {
        picksConfirmed:
          flagshipStatus?.picksConfirmed,
        skipOnboarding: isBetaMode,
      }
    );

  if (
    hasFullAccess &&
    !isBetaMode &&
    !isAdmin &&
    location.pathname ===
      "/official/onboarding"
  ) {
    return (
      <MobileChromeLayout>
        <Navigate
          to="/dashboard"
          replace
        />
      </MobileChromeLayout>
    );
  }

  if (
    !isBetaMode &&
    !hasFullAccess &&
    !onSuspendedPage &&
    !onAdminPage
  ) {
    const onboardingLeagueId =
      resolveOnboardingLeagueId({
        flagshipLeagueId:
          flagshipStatus?.leagueId,
        officialLeagueId:
          userDoc?.officialLeagueId,
      });

    const allowed =
      isPathAllowedDuringOnboarding(
        location.pathname,
        onboardingLeagueId
      );

    if (!allowed) {
      trackOnboardingRedirect(
        `blocked path ${location.pathname}`
      );

      console.log(
        "[ONBOARDING] redirect reason",
        {
          pathname:
            location.pathname,
          onboardingLeagueId,
          hasFullAccess,
        }
      );

      return (
        <MobileChromeLayout>
          <AppLoading message="Returning to onboarding..." />
          <Navigate
            to="/official/onboarding"
            replace
            state={{
              flagshipMessage:
                flagshipStatus?.message ||
                FLAGSHIP_REQUIRED_MESSAGE,
            }}
          />
        </MobileChromeLayout>
      );
    }
  }

  const shouldResumePendingInvite =
    hasFullAccess &&
    !isAdmin &&
    hasPendingLeagueInvite() &&
    !pendingInviteHandled;

  if (shouldResumePendingInvite) {
    return (
      <MobileChromeLayout>
        <PendingLeagueInviteHandler
          user={sessionUser}
          enabled
          onComplete={() =>
            setPendingInviteHandled(
              true
            )
          }
        />
      </MobileChromeLayout>
    );
  }

  return (
    <MobileChromeLayout>
      <BetaModeNotice />
      {children}
    </MobileChromeLayout>
  );
}
