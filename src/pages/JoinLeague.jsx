import { useEffect, useState } from "react";
import {
  useNavigate,
  Navigate,
  useSearchParams,
} from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";
import PageNav from "../components/PageNav";
import AppShell from "../components/layout/AppShell";
import Logo from "../components/common/Logo";
import { Button, Badge, Card } from "../components/ui";
import OfficialLeagueBadge from "../components/OfficialLeagueBadge";
import OfficialLeagueLabel from "../components/OfficialLeagueLabel";
import { isPaidEntryLeague, isSeasonLongLeague } from "../utils/leagueTypes";
import { isOfficialLeague } from "../utils/officialLeague";
import { isAdminUser } from "../utils/admin";
import {
  isUserLeagueMember,
  getLeagueHomePath,
  resolveLeagueMemberAction,
} from "../utils/leagueMembership";
import {
  hasOfficialLeagueAccess,
} from "../utils/officialLeagueGatekeeper";
import { useSystemMode } from "../hooks/useSystemMode";
import {
  findLeagueByCode,
  joinLeagueForUser,
  savePendingLeagueInvite,
} from "../utils/pendingLeagueInvite";
import {
  getUserFacingError,
} from "../utils/userFacingError";

function formatMemberLimit(limit) {
  if (limit === 999999) {
    return "Unlimited";
  }

  return String(limit ?? 75);
}

function getMessageTone(message) {
  if (!message) {
    return "info";
  }

  const lower = message.toLowerCase();

  if (
    lower.includes("not found") ||
    lower.includes("full") ||
    lower.includes("suspended") ||
    lower.includes("already") ||
    lower.includes("error") ||
    lower.includes("failed")
  ) {
    return "warning";
  }

  if (
    lower.includes("success") ||
    lower.includes("joined")
  ) {
    return "success";
  }

  return "info";
}

function LeagueMetaItem({
  label,
  value,
}) {
  return (
    <div className="sd-join-meta__item">
      <span className="sd-join-meta__label">
        {label}
      </span>
      <span className="sd-join-meta__value">
        {value}
      </span>
    </div>
  );
}

export default function JoinLeague() {
  const [searchParams] =
    useSearchParams();
  const [leagueCode, setLeagueCode] =
    useState(
      () =>
        searchParams.get("code") ||
        ""
    );

  const [message, setMessage] =
    useState("");

  const [league, setLeague] =
    useState(null);

  const [finding, setFinding] =
    useState(false);

  const [joining, setJoining] =
    useState(false);

  const navigate = useNavigate();
  const { user, userDoc } = useAuth();
  const { isBetaMode, currentWeek, mode } = useSystemMode();
  const currentUser =
    user ?? auth.currentUser;
  const isAdmin = isAdminUser(
    auth.currentUser
  );
  const hasFullAccess =
    hasOfficialLeagueAccess(
      userDoc,
      isAdmin,
      { skipOnboarding: isBetaMode }
    );

  useEffect(() => {
    const codeFromUrl =
      searchParams.get("code");

    if (codeFromUrl) {
      const normalized = codeFromUrl
        .trim()
        .toUpperCase();

      setLeagueCode(normalized);
      savePendingLeagueInvite({
        code: normalized,
        source: "join_league",
      });
    }
  }, [searchParams]);

  if (isAdmin) {
    return (
      <Navigate
        to="/admin-dashboard"
        replace
      />
    );
  }

  const findLeague = async (event) => {
    event.preventDefault();

    setFinding(true);
    setMessage("");
    setLeague(null);

    try {
      const result =
        await findLeagueByCode(
          leagueCode
        );

      if (!result.league) {
        setMessage(
          result.message ||
            "No league found with that code. Double-check and try again."
        );
        return;
      }

      setLeague(result.league);
    } catch (error) {
      console.error(error);
      setMessage(
        getUserFacingError(
          error,
          "Unable to look up that league code. Please try again."
        )
      );
    } finally {
      setFinding(false);
    }
  };

  const joinLeague = async () => {
    if (!league || !currentUser) {
      return;
    }

    if (
      isUserLeagueMember(
        league,
        {
          email: currentUser.email,
          uid: currentUser.uid,
        }
      )
    ) {
      navigate(
        getLeagueHomePath(league.id)
      );
      return;
    }

    setJoining(true);
    setMessage("");

    try {
      await joinLeagueForUser({
        league,
        user: currentUser,
        currentWeek,
        mode,
      });

      setMessage(
        `Successfully joined ${league.leagueName}!`
      );

      setTimeout(() => {
        navigate(
          getLeagueHomePath(league.id)
        );
      }, 1000);
    } catch (error) {
      console.error(error);
      setMessage(
        getUserFacingError(
          error,
          "Unable to look up that league code. Please try again."
        )
      );
    } finally {
      setJoining(false);
    }
  };

  const messageTone =
    getMessageTone(message);

  const memberCount =
    league?.members?.length || 0;
  const memberLimit =
    formatMemberLimit(
      league?.memberLimit
    );

  const leagueAction =
    league && currentUser
      ? resolveLeagueMemberAction(
          league,
          {
            email: currentUser.email,
            uid: currentUser.uid,
          }
        )
      : {
          isMember: false,
          buttonLabel: "Join League",
          previewButtonLabel:
            "Join This League",
        };

  const openLeague = () => {
    if (!league) {
      return;
    }

    navigate(
      getLeagueHomePath(league.id)
    );
  };

  if (
    currentUser &&
    !hasFullAccess &&
    !isBetaMode &&
    leagueCode
  ) {
    return (
      <AppShell className="sd-page--narrow sd-join-page">
        <PageNav />

        <motion.div
          className="sd-page-brand"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Logo
            size="page"
            glow
          />
          <div>
            <span className="sd-gameday-strip">
              League Invitation Saved
            </span>
            <h1 className="sd-page-brand__title">
              Finish Onboarding First
            </h1>
            <p className="sd-page-brand__subtitle">
              Your invite to league code{" "}
              <strong>{leagueCode}</strong>{" "}
              is saved. Complete Official Full
              Season Pick onboarding and we&apos;ll
              join you automatically.
            </p>
          </div>
        </motion.div>

        <Card title="Next Step">
          <p className="sd-text">
            You don&apos;t need to click the
            invitation link again after onboarding.
          </p>
          <Button
            variant="gold"
            size="lg"
            style={{ width: "100%" }}
            onClick={() =>
              navigate(
                "/official/onboarding"
              )
            }
          >
            Continue Onboarding
          </Button>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell className="sd-page--narrow sd-join-page">
      <PageNav />

      <motion.div
        className="sd-page-brand"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Logo
          size="page"
          glow
        />
        <div>
          <span className="sd-gameday-strip">
            League Access
          </span>
          <h1 className="sd-page-brand__title">
            Join a League
          </h1>
          <p className="sd-page-brand__subtitle">
            Enter a private league code from your
            commissioner, or browse open public
            leagues.
          </p>
        </div>
      </motion.div>

      <div className="sd-join-layout">
        <Card
          title="Enter League Code"
          className="sd-join-code-card"
        >
          <form
            className="sd-join-form"
            onSubmit={findLeague}
          >
            <label
              className="sd-label"
              htmlFor="join-league-code"
            >
              League Code
            </label>
            <input
              id="join-league-code"
              className="sd-input sd-join-code-input"
              type="text"
              placeholder="ABCD12"
              value={leagueCode}
              onChange={(event) =>
                setLeagueCode(
                  event.target.value
                    .toUpperCase()
                )
              }
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={12}
              required
            />
            <p className="sd-join-form__hint">
              Codes are not case-sensitive.
            </p>

            <Button
              type="submit"
              variant="gold"
              size="lg"
              disabled={finding}
              style={{
                width: "100%",
                marginTop:
                  "var(--sd-space-md)",
              }}
            >
              {finding
                ? "Finding League..."
                : "Find League"}
            </Button>
          </form>

          <div className="sd-join-divider">
            <span>or</span>
          </div>

          <Button
            variant="secondary"
            onClick={() =>
              navigate(
                "/public-leagues"
              )
            }
            style={{ width: "100%" }}
          >
            Browse Public Leagues
          </Button>
        </Card>

        <AnimatePresence mode="wait">
          {league ? (
            <motion.div
              key={league.id}
              className="sd-join-preview"
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                y: -12,
              }}
              transition={{
                duration: 0.3,
              }}
            >
              <Card
                className="sd-join-preview-card sd-card--gold"
                badge={
                  <>
                    {leagueAction.isMember && (
                      <Badge variant="green">
                        ✓ Member
                      </Badge>
                    )}
                    <Badge variant="navy">
                      {memberCount}/
                      {memberLimit}
                    </Badge>
                  </>
                }
              >
                <div className="sd-join-preview__header">
                  <h2 className="sd-join-preview__title">
                    {league.leagueName}
                  </h2>
                  {isOfficialLeague(
                    league
                  ) && (
                    <OfficialLeagueBadge />
                  )}
                </div>

                <p className="sd-join-preview__owner">
                  {isOfficialLeague(
                    league
                  ) ? (
                    <OfficialLeagueLabel />
                  ) : (
                    <>
                      <span className="sd-join-preview__owner-label">
                        Commissioner
                      </span>
                      {league.ownerUsername ||
                        league.owner ||
                        "League Owner"}
                    </>
                  )}
                </p>

                <div className="sd-join-meta">
                  <LeagueMetaItem
                    label="Format"
                    value={
                      isSeasonLongLeague(
                        league
                      )
                        ? "Big Challenge"
                        : "Standard"
                    }
                  />
                  <LeagueMetaItem
                    label="Visibility"
                    value={
                      league.isPublic
                        ? "Public"
                        : "Private"
                    }
                  />
                  <LeagueMetaItem
                    label="Members"
                    value={`${memberCount} / ${memberLimit}`}
                  />
                  <LeagueMetaItem
                    label="Code"
                    value={
                      league.leagueCode ||
                      "—"
                    }
                  />
                </div>

                {isPaidEntryLeague(
                  league
                ) && (
                  <div className="sd-alert sd-alert--warning sd-join-paid-alert">
                    <strong>
                      Paid League
                    </strong>
                    <p>
                      Entry fee: $
                      {league.entryFee}.
                      Prize pool distribution
                      is determined by the
                      league owner.
                    </p>
                  </div>
                )}

                <Button
                  variant={
                    leagueAction.isMember
                      ? "secondary"
                      : "gold"
                  }
                  size="lg"
                  onClick={
                    leagueAction.isMember
                      ? openLeague
                      : joinLeague
                  }
                  disabled={
                    joining &&
                    !leagueAction.isMember
                  }
                  style={{
                    width: "100%",
                    marginTop:
                      "var(--sd-space-lg)",
                  }}
                >
                  {joining &&
                  !leagueAction.isMember
                    ? "Joining..."
                    : leagueAction.previewButtonLabel}
                </Button>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="placeholder"
              className="sd-join-placeholder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="sd-join-placeholder__icon">
                🏟
              </div>
              <h3 className="sd-join-placeholder__title">
                League Preview
              </h3>
              <p className="sd-text sd-text--muted sd-text--sm">
                Enter a code to preview league
                details before joining.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {message ? (
          <motion.div
            className={`sd-alert sd-alert--${messageTone}`}
            style={{
              marginTop:
                "var(--sd-space-lg)",
            }}
            initial={{
              opacity: 0,
              y: 8,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
            }}
            role="status"
          >
            {message}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </AppShell>
  );
}
