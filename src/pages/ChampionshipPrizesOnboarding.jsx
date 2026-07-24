import {
  useEffect,
  useState,
} from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import AppLoading from "../components/common/AppLoading";
import { Button, Card } from "../components/ui";
import ChampionshipPrizesContent from "../components/championship/ChampionshipPrizesContent";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { CHAMPIONSHIP_PRIZES_ACKNOWLEDGMENT } from "../data/championshipPrizes";
import {
  clearPendingChampionshipSubmission,
  loadPendingChampionshipSubmission,
  savePendingChampionshipSubmission,
} from "../utils/championshipPrizesPending";
import {
  buildFlagshipCacheKey,
  invalidateFlagshipStatusCache,
  setCachedFlagshipStatus,
} from "../utils/flagshipStatusCache";
import {
  getFlagshipOnboardingStatus,
} from "../utils/flagshipLeague";
import { hasConfirmedOfficialPicks } from "../utils/officialLeagueGatekeeper";
import { resolvePendingChampionshipSubmission } from "../utils/resolvePendingChampionshipSubmission";
import { submitFlagshipOnboardingPicks } from "../utils/submitFlagshipOnboardingPicks";
import { useSystemMode } from "../hooks/useSystemMode";
import { isRosterEditable } from "../utils/rosterWindows";
import {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
} from "../utils/subscriptionAnalytics";
import {
  getUserFacingError,
} from "../utils/userFacingError";

function readInitialPendingSubmission(
  locationState
) {
  return (
    locationState?.pendingSubmission ||
    loadPendingChampionshipSubmission()
  );
}

export default function ChampionshipPrizesOnboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    userDoc,
    refreshUserDoc,
  } = useAuth();
  const {
    mode,
    isBetaMode,
    currentWeek,
    rosterPickOverride,
  } = useSystemMode();

  const picksEditable =
    isBetaMode ||
    isRosterEditable(
      mode,
      new Date(),
      currentWeek,
      rosterPickOverride
    );

  const [
    pendingSubmission,
    setPendingSubmission,
  ] = useState(() =>
    readInitialPendingSubmission(
      location.state
    )
  );
  const [
    pageStatus,
    setPageStatus,
  ] = useState(() =>
    readInitialPendingSubmission(
      location.state
    )?.leagueId
      ? "ready"
      : "loading"
  );
  const [
    acknowledged,
    setAcknowledged,
  ] = useState(false);
  const [submitting, setSubmitting] =
    useState(false);
  const [error, setError] =
    useState("");

  useEffect(() => {
    if (
      location.state
        ?.pendingSubmission
    ) {
      savePendingChampionshipSubmission(
        location.state
          .pendingSubmission
      );
      setPendingSubmission(
        location.state
          .pendingSubmission
      );
      setPageStatus("ready");
    }
  }, [location.state]);

  useEffect(() => {
    if (
      hasConfirmedOfficialPicks(
        userDoc
      )
    ) {
      clearPendingChampionshipSubmission();
      navigate("/dashboard", {
        replace: true,
      });
    }
  }, [userDoc, navigate]);

  useEffect(() => {
    if (
      pendingSubmission?.leagueId ||
      pageStatus !== "loading"
    ) {
      return;
    }

    let cancelled = false;

    const loadPending = async () => {
      try {
        const currentUser =
          auth.currentUser;

        if (!currentUser) {
          if (!cancelled) {
            setPageStatus("missing");
          }
          return;
        }

        const resolved =
          await resolvePendingChampionshipSubmission(
            {
              uid: currentUser.uid,
              email:
                currentUser.email,
            },
            mode
          );

        if (cancelled) {
          return;
        }

        if (resolved?.leagueId) {
          savePendingChampionshipSubmission(
            resolved
          );
          setPendingSubmission(
            resolved
          );
          setPageStatus("ready");
          return;
        }

        setPageStatus("missing");
      } catch (loadError) {
        console.error(loadError);

        if (!cancelled) {
          setPageStatus("missing");
        }
      }
    };

    loadPending();

    return () => {
      cancelled = true;
    };
  }, [
    pendingSubmission?.leagueId,
    pageStatus,
    mode,
  ]);

  const handlePrevious = () => {
    if (!pendingSubmission?.leagueId) {
      navigate(
        "/official/team-selection"
      );
      return;
    }

    navigate(
      `/league/${pendingSubmission.leagueId}/team-selection`
    );
  };

  const handleContinue = async () => {
    if (
      !acknowledged ||
      submitting ||
      !pendingSubmission?.leagueId
    ) {
      return;
    }

    if (
      !picksEditable &&
      !pendingSubmission?.picks
    ) {
      setError(
        "Team picks are locked for all users. Try again when the lock window opens or an admin unlocks picks."
      );
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const currentUser =
        auth.currentUser;

      if (!currentUser) {
        throw new Error(
          "You must be signed in to continue."
        );
      }

      await submitFlagshipOnboardingPicks(
        {
          leagueId:
            pendingSubmission.leagueId,
          uid: currentUser.uid,
          email:
            currentUser.email,
          picks:
            pendingSubmission.picks,
          tiebreakerLocked:
            pendingSubmission.tiebreakerLocked ===
            true,
          mode,
        }
      );

      clearPendingChampionshipSubmission();
      invalidateFlagshipStatusCache();

      const refreshedUserDoc =
        await refreshUserDoc();

      const refreshedStatus =
        await getFlagshipOnboardingStatus(
          {
            uid: currentUser.uid,
            email:
              currentUser.email,
          }
        );

      setCachedFlagshipStatus(
        buildFlagshipCacheKey({
          uid: currentUser.uid,
          isBetaMode,
          userDoc:
            refreshedUserDoc || {
              hasCompletedOfficialPicks:
                refreshedStatus.picksConfirmed,
              officialLeaguePicksConfirmed:
                refreshedStatus.picksConfirmed,
            },
        }),
        refreshedStatus
      );

      await trackSubscriptionEvent(
        SUBSCRIPTION_ANALYTICS_EVENTS.SEASON_PICKS_SUBMITTED,
        currentUser
      );

      await trackSubscriptionEvent(
        SUBSCRIPTION_ANALYTICS_EVENTS.ONBOARDING_COMPLETED,
        currentUser
      );

      navigate("/dashboard", {
        replace: true,
      });
    } catch (submitError) {
      console.error(submitError);
      setError(
        getUserFacingError(
          submitError,
          "Unable to complete onboarding. Please try again."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (
    hasConfirmedOfficialPicks(
      userDoc
    )
  ) {
    return (
      <AppLoading message="Opening dashboard..." />
    );
  }

  if (pageStatus === "loading") {
    return (
      <AppLoading message="Loading championship prizes..." />
    );
  }

  if (
    pageStatus === "missing" ||
    !pendingSubmission?.leagueId
  ) {
    return (
      <div className="sd-stadium-panel sd-page--narrow">
        <Card title="🏆 Championship Prizes">
          <p className="sd-text">
            We could not find your pending
            pick submission. Return to team
            selection to review your picks
            and continue onboarding.
          </p>
          <div className="sd-action-bar">
            <Button
              variant="secondary"
              onClick={() =>
                navigate(
                  "/official/onboarding"
                )
              }
            >
              Back to Onboarding
            </Button>
            <Button
              variant="gold"
              onClick={() =>
                navigate(
                  "/official/team-selection"
                )
              }
            >
              Open Team Selection
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="sd-stadium-panel sd-stack sd-stack--lg sd-page--narrow sd-championship-onboarding">
      <ChampionshipPrizesContent />

      <label className="sd-championship-acknowledgment">
        <input
          type="checkbox"
          checked={acknowledged}
          onChange={(event) =>
            setAcknowledged(
              event.target.checked
            )
          }
        />
        <span>
          {CHAMPIONSHIP_PRIZES_ACKNOWLEDGMENT}
        </span>
      </label>

      {error && (
        <div className="sd-alert sd-alert--warning">
          {error}
        </div>
      )}

      {!picksEditable && (
        <div className="sd-alert sd-alert--warning">
          Team picks are locked for all users right now.
        </div>
      )}

      <div className="sd-action-bar">
        <Button
          variant="secondary"
          size="lg"
          onClick={handlePrevious}
          disabled={submitting}
        >
          Previous
        </Button>
        <Button
          variant="gold"
          size="lg"
          onClick={handleContinue}
          disabled={
            !acknowledged ||
            submitting ||
            !picksEditable
          }
        >
          {submitting
            ? "Completing..."
            : "Continue"}
        </Button>
      </div>

      <p className="sd-text sd-text--sm sd-text--muted">
        Need to change picks?{" "}
        <Link
          to={`/league/${pendingSubmission.leagueId}/team-selection`}
        >
          Return to team selection
        </Link>
      </p>
    </div>
  );
}
