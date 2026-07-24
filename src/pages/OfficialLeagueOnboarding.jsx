import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

import AppShell from "../components/layout/AppShell";
import { Button, Card } from "../components/ui";
import { auth } from "../firebase";
import { useSystemMode } from "../hooks/useSystemMode";
import {
  getFlagshipOnboardingStatus,
  loadOfficialLeagueForUser,
  resetOnboardingRedirectCount,
  FLAGSHIP_LEAGUE_NAME,
} from "../utils/flagshipLeague";
import {
  OFFICIAL_LEAGUE_LOOKUP_TIMEOUT_MS,
  withTimeout,
} from "../utils/withTimeout";

export default function OfficialLeagueOnboarding() {
  const navigate = useNavigate();
  const {
    isBetaMode,
    loading: systemModeLoading,
  } = useSystemMode();
  const [loading, setLoading] =
    useState(true);
  const [leagueId, setLeagueId] =
    useState(null);
  const [loadError, setLoadError] =
    useState("");

  useEffect(() => {
    resetOnboardingRedirectCount();

    if (systemModeLoading) {
      return undefined;
    }

    if (isBetaMode) {
      navigate("/dashboard", {
        replace: true,
      });
      return undefined;
    }

    let cancelled = false;

    const unsubscribe =
      onAuthStateChanged(
        auth,
        async (currentUser) => {
          if (!currentUser) {
            if (!cancelled) {
              setLoading(false);
            }
            return;
          }

          if (!cancelled) {
            setLoading(true);
            setLoadError("");
            setLeagueId(null);
          }

          try {
            const onboardingStatus =
              await withTimeout(
                getFlagshipOnboardingStatus(
                  {
                    uid: currentUser.uid,
                    email:
                      currentUser.email,
                  }
                ),
                OFFICIAL_LEAGUE_LOOKUP_TIMEOUT_MS,
                "Official picks status"
              );

            if (cancelled) {
              return;
            }

            if (
              onboardingStatus.picksConfirmed &&
              !isBetaMode
            ) {
              console.log(
                "[ONBOARDING] picks already complete, redirecting to dashboard"
              );

              navigate("/dashboard", {
                replace: true,
              });
              return;
            }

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
                "Official league onboarding"
              );

            if (cancelled) {
              return;
            }

            console.log(
              "[ONBOARDING] league loaded",
              result
            );

            if (result.leagueId) {
              setLeagueId(
                result.leagueId
              );
            } else {
              setLoadError(
                "Unable to load official league."
              );
            }
          } catch (error) {
            console.error(
              "[ONBOARDING] league load failed",
              error
            );

            if (!cancelled) {
              setLoadError(
                "Unable to load official league."
              );
            }
          } finally {
            if (!cancelled) {
              setLoading(false);
            }
          }
        }
      );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [
    navigate,
    isBetaMode,
    systemModeLoading,
  ]);

  const handleCompletePicks =
    () => {
      if (!leagueId) {
        return;
      }

      console.log(
        "[ONBOARDING] button clicked",
        leagueId
      );

      navigate(
        `/league/${leagueId}/team-selection`
      );
    };

  if (systemModeLoading || loading) {
    return (
      <AppShell>
        <div className="sd-stadium-panel sd-page--narrow">
          <Card title="🏈 Welcome to Saturday Dynasty">
            <p className="sd-text">
              Loading official league...
            </p>
          </Card>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="sd-stadium-panel sd-stack sd-stack--lg sd-page--narrow">
        <Card title="🏈 Welcome to Saturday Dynasty">
          {isBetaMode ? (
            <>
              <p className="sd-text">
                Official Full Season Pick
                2026 is{" "}
                <strong>optional</strong>{" "}
                during beta testing.
              </p>
              <p className="sd-text">
                You can explore the full
                platform now, or
                voluntarily complete your{" "}
                <strong>
                  {FLAGSHIP_LEAGUE_NAME}
                </strong>{" "}
                selections when you are
                ready.
              </p>
            </>
          ) : (
            <>
              <p className="sd-text">
                Before accessing the
                platform, you must complete
                your Official Full Season
                Picks for the 2026 college
                football season.
              </p>

              <p className="sd-text">
                Choose one team from each
                conference and lock in your
                season-long selections.
              </p>

              <div className="sd-alert sd-alert--warning sd-official-onboarding-notice">
                <p className="sd-official-onboarding-notice__title">
                  🔒 Full Season Commitment
                </p>
                <p className="sd-text">
                  This is an Official Full
                  Season League. Once you
                  submit your official picks
                  for this public league,
                  they cannot be changed for
                  the remainder of the
                  season.
                </p>
                <p className="sd-text">
                  The only exception is your
                  Army vs. Navy Game
                  Prediction, which may be
                  updated until the official
                  kickoff of the college
                  football season. After
                  kickoff, all picks are
                  permanently locked for the
                  remainder of the season.
                </p>
              </div>
            </>
          )}

          {loadError && (
            <div className="sd-alert sd-alert--warning">
              {loadError}
              {" "}
              Refresh this page. If the
              problem continues, contact
              support.
            </div>
          )}

          <div className="sd-action-bar">
            {isBetaMode && (
              <Button
                variant="secondary"
                size="lg"
                onClick={() =>
                  navigate(
                    "/dashboard"
                  )
                }
              >
                Go to Dashboard
              </Button>
            )}
            <Button
              variant="gold"
              size="lg"
              disabled={!leagueId}
              onClick={
                handleCompletePicks
              }
            >
              {isBetaMode
                ? "Join Official League (Optional)"
                : "Complete Picks"}
            </Button>
          </div>

          {leagueId && (
            <p className="sd-text sd-text--sm sd-text--muted">
              Or{" "}
              <Link
                to={`/league/${leagueId}/team-selection`}
              >
                open team selection
              </Link>
            </p>
          )}
        </Card>

        <Card
          title={
            isBetaMode
              ? "Available During Beta"
              : "While You Complete Onboarding"
          }
        >
          <ul
            className="sd-text"
            style={{
              margin: 0,
              paddingLeft: "1.25rem",
            }}
          >
            <li>
              <Link to="/profile">
                Profile
              </Link>
            </li>
            <li>
              <Link to="/terms">
                Rules
              </Link>
            </li>
            <li>
              <Link to="/official/scoring">
                Scoring System
              </Link>
            </li>
            <li>
              <Link to="/official/faq">
                FAQ
              </Link>
            </li>
          </ul>
        </Card>
      </div>
    </AppShell>
  );
}
