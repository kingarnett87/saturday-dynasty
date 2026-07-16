import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

import AppLoading from "../components/common/AppLoading";
import AppShell from "../components/layout/AppShell";
import { Button, Card } from "../components/ui";
import { auth } from "../firebase";
import {
  loadOfficialLeagueForUser,
  hasExceededOnboardingRedirects,
  resetOnboardingRedirectCount,
  trackOnboardingRedirect,
} from "../utils/flagshipLeague";
import {
  OFFICIAL_LEAGUE_LOOKUP_TIMEOUT_MS,
  withTimeout,
} from "../utils/withTimeout";

export default function OfficialTeamSelectionRedirect() {
  const navigate = useNavigate();
  const [loading, setLoading] =
    useState(true);
  const [error, setError] =
    useState("");

  useEffect(() => {
    let cancelled = false;

    const unsubscribe =
      onAuthStateChanged(
        auth,
        async (currentUser) => {
          if (!currentUser) {
            navigate("/login", {
              replace: true,
            });
            return;
          }

          if (
            hasExceededOnboardingRedirects()
          ) {
            if (!cancelled) {
              setError(
                "Unable to load official league. Please contact support or try again later."
              );
              setLoading(false);
            }
            return;
          }

          try {
            const result =
              await withTimeout(
                loadOfficialLeagueForUser(
                  {
                    uid: currentUser.uid,
                    email:
                      currentUser.email,
                  }
                ),
                OFFICIAL_LEAGUE_LOOKUP_TIMEOUT_MS,
                "Official team selection redirect"
              );

            if (cancelled) {
              return;
            }

            console.log(
              "[ONBOARDING] official team-selection redirect",
              result
            );

            if (result.leagueId) {
              resetOnboardingRedirectCount();

              navigate(
                `/league/${result.leagueId}/team-selection`,
                { replace: true }
              );
              return;
            }

            trackOnboardingRedirect(
              "official league missing after team-selection redirect"
            );

            if (!cancelled) {
              setError(
                "Unable to load official league."
              );
              setLoading(false);
            }
          } catch (redirectError) {
            console.error(
              "[ONBOARDING] official team-selection redirect failed",
              redirectError
            );

            trackOnboardingRedirect(
              redirectError?.message ||
                "team-selection redirect failed"
            );

            if (!cancelled) {
              setError(
                "Unable to load official league."
              );
              setLoading(false);
            }
          }
        }
      );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [navigate]);

  if (loading) {
    return (
      <AppLoading message="Loading official picks..." />
    );
  }

  return (
    <AppShell>
      <div className="sd-stadium-panel sd-page--narrow">
        <Card title="Official Picks Unavailable">
          <p className="sd-text">
            {error ||
              "Unable to load official league."}
          </p>
          <p className="sd-text sd-text--muted">
            The official league could
            not be resolved. An admin
            should verify the league
            has{" "}
            <strong>
              officialLeague: true
            </strong>
            .
          </p>
          <div className="sd-action-bar">
            <Button
              variant="gold"
              onClick={() =>
                navigate(
                  "/official/onboarding",
                  {
                    replace: true,
                  }
                )
              }
            >
              Back to Onboarding
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                navigate("/profile")
              }
            >
              Profile
            </Button>
          </div>
          <p className="sd-text sd-text--sm sd-text--muted">
            <Link to="/official/faq">
              FAQ
            </Link>
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
