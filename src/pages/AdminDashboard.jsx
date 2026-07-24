import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { serverTimestamp } from "firebase/firestore";

import {
  auth,
} from "../firebase";

import PageNav from "../components/PageNav";
import AppShell from "../components/layout/AppShell";
import { Button, Card, PageHeader } from "../components/ui";
import AdminMissionControl from "../components/AdminMissionControl";
import AdminPlatformOverview from "../components/admin/AdminPlatformOverview";
import AdminSubscriptionSummary from "../components/admin/AdminSubscriptionSummary";
import AdminUsernameChangeRequests from "../components/admin/AdminUsernameChangeRequests";

import { useMissionControl } from "../hooks/useMissionControl";
import { applySystemSettingsPatch } from "../hooks/useSystemMode";
import { isAdminUser } from "../utils/admin";
import { backfillOfficialLeagueMembers } from "../utils/backfillOfficialLeagueMembers";
import { repairOfficialLeagueFlag } from "../utils/repairOfficialLeague";
import {
  syncOfficialLeagueDemoPopulation,
} from "../utils/demoLeaguePopulation";
import { DEFAULT_DEMO_TARGET } from "../utils/demoUserGenerator";
import { writeSystemSettings } from "../utils/systemSettingsWrite";
import {
  parseArmyNavyLocked,
  parseCurrentWeek,
  parseRosterPickOverride,
  getRosterPickOverrideLabel,
} from "../utils/systemMode";
import {
  getArmyNavyWeek,
  getMaxWeek,
  getMinWeek,
  getSeasonConfig,
  getSeasonWeekRangeLabel,
  getSeasonYear,
  UPCOMING_GAMES_SEASON,
} from "../utils/seasonConfig";

import {
  importWeekResultsForWeek,
  processLeagueScores,
} from "../utils/adminWeekOperations";
import { refreshUpcomingGamesForWeek } from "../utils/refreshUpcomingGames";
import {
  clearAllUserPicks,
  CLEAR_ALL_PICKS_WARNING_MESSAGE,
} from "../utils/clearAllUserPicks";
import {
  simulateBetaSeason,
  SIMULATE_BETA_SEASON_WARNING_MESSAGE,
} from "../utils/simulateBetaSeason";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [authReady, setAuthReady] =
    useState(false);

  const [isAdmin, setIsAdmin] =
    useState(false);

  const {
    mode: systemMode,
    currentWeek,
    armyNavyLocked,
    rosterPickOverride,
    rawFirestoreArmyNavyLocked,
    loading: systemLoading,
    userCount,
    leagueCount,
    memberCount,
    leagues,
    activityCount,
    lastImportWeek,
    lastProcessedWeek,
    statsLoading,
  } = useMissionControl();

  const [systemSaving,
    setSystemSaving] =
    useState(false);

  const [advanceWeekRunning,
    setAdvanceWeekRunning] =
    useState(false);

  const [advanceWeekProgress,
    setAdvanceWeekProgress] =
    useState("");

  const [advanceWeekResult,
    setAdvanceWeekResult] =
    useState("");

  const [simulateRunning,
    setSimulateRunning] =
    useState(false);

  const [simulateProgress,
    setSimulateProgress] =
    useState("");

  const [simulateResult,
    setSimulateResult] =
    useState("");

  const [
    backfillRunning,
    setBackfillRunning,
  ] = useState(false);

  const [
    backfillResult,
    setBackfillResult,
  ] = useState("");

  const [
    repairRunning,
    setRepairRunning,
  ] = useState(false);

  const [
    repairResult,
    setRepairResult,
  ] = useState("");

  const [
    refreshGamesRunning,
    setRefreshGamesRunning,
  ] = useState(false);

  const [
    refreshGamesResult,
    setRefreshGamesResult,
  ] = useState("");

  const [
    clearPicksRunning,
    setClearPicksRunning,
  ] = useState(false);

  const [
    clearPicksResult,
    setClearPicksResult,
  ] = useState("");

  const [
    demoPopulationRunning,
    setDemoPopulationRunning,
  ] = useState(false);

  const [
    demoPopulationResult,
    setDemoPopulationResult,
  ] = useState("");

  const missionControlLoading =
    systemLoading || statsLoading;

  useEffect(() => {
    console.log(
      "[AdminDashboard] armyNavyLocked value",
      armyNavyLocked
    );
  }, [armyNavyLocked]);

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        (user) => {
          const admin =
            isAdminUser(user);

          console.log(
            "AdminDashboard auth state",
            {
              userEmail:
                user?.email ?? null,
              isAdmin: admin,
              uid:
                user?.uid ?? null,
            }
          );

          setIsAdmin(admin);
          setAuthReady(true);
        }
      );

    return unsubscribe;
  }, []);

  if (!authReady) {
    return (
      <AppShell>
        <p className="sd-loading">
          Loading admin dashboard...
        </p>
      </AppShell>
    );
  }

  if (!isAdmin) {
    return (
      <AppShell>
        <h1 className="sd-heading sd-heading--lg">
          Access Denied
        </h1>
      </AppShell>
    );
  }

  const updateSystemSettings =
    async (
      updates,
      errorLabel
    ) => {
      try {
        setSystemSaving(true);

        return await writeSystemSettings(
          updates,
          errorLabel
        );
      } catch (error) {
        console.error(
          errorLabel,
          {
            code: error?.code,
            message:
              error?.message,
            userEmail:
              auth.currentUser
                ?.email ?? null,
            isAdmin: isAdminUser(
              auth.currentUser
            ),
            payload: updates,
          }
        );
        alert(
          "Failed to update system settings."
        );
        throw error;
      } finally {
        setSystemSaving(false);
      }
    };

  const setSystemMode = async (
    mode
  ) => {
    try {
      await updateSystemSettings(
        { mode },
        "MODE SWITCH"
      );
    } catch {
      // logged above
    }
  };

  const runClearAllPicks = async () => {
    window.alert(
      CLEAR_ALL_PICKS_WARNING_MESSAGE.split(
        "\n\nType CLEAR PICKS"
      )[0]
    );

    const confirmation =
      window.prompt(
        'Type "CLEAR PICKS" to continue.'
      );

    if (confirmation !== "CLEAR PICKS") {
      setClearPicksResult(
        "Clear picks cancelled."
      );
      return;
    }

    try {
      setClearPicksRunning(true);
      setClearPicksResult(
        "Clearing picks, league activity, and removing non-admin users from all leagues..."
      );

      const result =
        await clearAllUserPicks();

      setClearPicksResult(
        `All non-admin users cleared from leagues.\n\nLeagues processed: ${result.leaguesProcessed}\nLeague memberships removed: ${result.leagueMembershipsRemoved}\nMember records deleted: ${result.membersRemoved}\nActivity items deleted: ${result.activityItemsDeleted}\nMembers skipped (admin): ${result.membersSkipped}\nUser records reset: ${result.usersCleared}\nUsers skipped (admin): ${result.usersSkipped}`
      );
    } catch (error) {
      console.error(error);
      setClearPicksResult(
        error.message ||
          "Failed to clear picks."
      );
    } finally {
      setClearPicksRunning(false);
    }
  };

  const changeCurrentWeek = async (
    delta
  ) => {
    const minWeek = getMinWeek(
      systemMode
    );
    const maxWeek = getMaxWeek(
      systemMode
    );
    const nextWeek = Math.min(
      maxWeek,
      Math.max(
        minWeek,
        Number(currentWeek || minWeek) +
          delta
      )
    );

    try {
      await updateSystemSettings(
        {
          currentWeek: nextWeek,
        },
        "CURRENT WEEK"
      );
    } catch {
      // logged above
    }
  };

  const setArmyNavyLock = async (
    locked
  ) => {
    const currentValue =
      armyNavyLocked;
    const requestedValue =
      locked === true;
    const payload = {
      armyNavyLocked:
        requestedValue,
    };

    if (requestedValue) {
      payload.armyNavyLockedAt =
        serverTimestamp();
    }

    console.log(
      "[ARMY NAVY] current value",
      currentValue
    );
    console.log(
      "[ARMY NAVY] requested value",
      requestedValue
    );
    console.log(
      "[ARMY NAVY] write payload",
      payload
    );

    try {
      setSystemSaving(true);

      const firestoreResult =
        await writeSystemSettings(
          payload,
          "ARMY NAVY"
        );

      const persistedValue =
        parseArmyNavyLocked(
          firestoreResult?.armyNavyLocked
        );

      if (
        persistedValue !==
        requestedValue
      ) {
        throw new Error(
          `armyNavyLocked verify failed: expected ${requestedValue}, got ${firestoreResult?.armyNavyLocked}`
        );
      }

      applySystemSettingsPatch(
        {
          armyNavyLocked:
            requestedValue,
        }
      );

      console.log(
        "[ARMY NAVY] write success",
        {
          requestedValue,
          persistedValue,
          firestoreResult,
        }
      );
    } catch (error) {
      console.error(
        "[ARMY NAVY] write failed",
        {
          currentValue,
          requestedValue,
          payload,
          code: error?.code,
          message:
            error?.message,
        }
      );
    } finally {
      setSystemSaving(false);
    }
  };

  const setRosterPickOverride = async (
    override
  ) => {
    const currentValue =
      rosterPickOverride;
    const requestedValue =
      parseRosterPickOverride(
        override,
        "auto"
      );
    const payload = {
      rosterPickOverride:
        requestedValue,
    };

    try {
      setSystemSaving(true);

      const firestoreResult =
        await writeSystemSettings(
          payload,
          "ROSTER PICKS"
        );

      const persistedValue =
        parseRosterPickOverride(
          firestoreResult?.rosterPickOverride,
          "auto"
        );

      if (
        persistedValue !==
        requestedValue
      ) {
        throw new Error(
          `rosterPickOverride verify failed: expected ${requestedValue}, got ${firestoreResult?.rosterPickOverride}`
        );
      }

      applySystemSettingsPatch(
        {
          rosterPickOverride:
            requestedValue,
        }
      );
    } catch (error) {
      console.error(
        "[ROSTER PICKS] write failed",
        {
          currentValue,
          requestedValue,
          payload,
          code: error?.code,
          message:
            error?.message,
        }
      );
    } finally {
      setSystemSaving(false);
    }
  };

  const advanceWeek = async () => {
    if (
      advanceWeekRunning ||
      systemSaving ||
      systemLoading
    ) {
      return;
    }

    const week = Number(
      currentWeek || getMinWeek(systemMode)
    );
    const maxWeek = getMaxWeek(systemMode);

    if (week >= maxWeek) {
      setAdvanceWeekResult(
        `Already at the final week (Week ${maxWeek}).`
      );
      return;
    }

    setAdvanceWeekRunning(true);
    setAdvanceWeekProgress("");
    setAdvanceWeekResult("");

    try {
      setAdvanceWeekProgress(
        "Importing scores..."
      );

      await importWeekResultsForWeek(
        week,
        systemMode
      );

      setAdvanceWeekProgress(
        "Processing standings..."
      );

      await processLeagueScores({
        processedWeek: week,
        activityMessage: `Week ${week} processed successfully`,
        mode: systemMode,
      });

      setAdvanceWeekProgress(
        "Advancing week..."
      );

      const targetWeek = week + 1;

      console.log(
        "[ADVANCE WEEK] before increment",
        {
          processedWeek: week,
          hookCurrentWeek:
            currentWeek,
          targetWeek,
        }
      );

      console.log(
        "[ADVANCE WEEK] target week",
        targetWeek
      );

      let firestoreResult;

      try {
        setSystemSaving(true);

        firestoreResult =
          await writeSystemSettings(
            {
              currentWeek:
                targetWeek,
            },
            "ADVANCE WEEK"
          );

        const persistedWeek =
          parseCurrentWeek(
            firestoreResult?.currentWeek,
            null
          );

        if (
          persistedWeek !==
          targetWeek
        ) {
          throw new Error(
            `currentWeek verify failed: expected ${targetWeek}, got ${persistedWeek}`
          );
        }

        console.log(
          "[ADVANCE WEEK] write success",
          {
            processedWeek: week,
            targetWeek,
            persistedWeek,
            firestoreResult,
          }
        );
      } catch (incrementError) {
        console.error(
          "[ADVANCE WEEK] write failed",
          {
            processedWeek: week,
            targetWeek,
            code: incrementError?.code,
            message:
              incrementError?.message,
          }
        );
        throw incrementError;
      } finally {
        setSystemSaving(false);
      }

      setAdvanceWeekProgress(
        "Refreshing upcoming games..."
      );

      try {
        await refreshUpcomingGamesForWeek(
          targetWeek,
          systemMode
        );
      } catch (refreshError) {
        console.warn(
          "[ADVANCE WEEK] upcoming games refresh failed",
          refreshError
        );
      }

      setAdvanceWeekProgress(
        "Done."
      );

      setAdvanceWeekResult(
        `Week ${week} processed successfully.\nAdvanced to Week ${week + 1}.`
      );
    } catch (error) {
      console.error(
        "ADVANCE WEEK ERROR",
        {
          code: error?.code,
          message:
            error?.message,
        }
      );
      setAdvanceWeekProgress("");
      setAdvanceWeekResult(
        error.message ||
          "Advance week failed."
      );
    } finally {
      setAdvanceWeekRunning(false);
    }
  };

  const advanceFailed =
    advanceWeekResult?.includes("failed") ||
    advanceWeekResult?.includes("Already");

  const simulateFailed =
    simulateResult?.includes("failed") ||
    simulateResult?.includes("cancelled");

  const runSimulateFullSeason =
    async () => {
      if (systemMode !== "beta") {
        return;
      }

      if (
        simulateRunning ||
        advanceWeekRunning ||
        systemSaving ||
        systemLoading
      ) {
        return;
      }

      window.alert(
        SIMULATE_BETA_SEASON_WARNING_MESSAGE.split(
          "\n\nType SIMULATE"
        )[0]
      );

      const confirmation =
        window.prompt(
          "Type SIMULATE to continue."
        );

      if (
        confirmation !== "SIMULATE"
      ) {
        setSimulateResult(
          "Season simulation cancelled."
        );
        return;
      }

      setSimulateRunning(true);
      setSimulateProgress("");
      setSimulateResult("");

      try {
        const result =
          await simulateBetaSeason({
            mode: systemMode,
            onProgress: (progress) => {
              setSimulateProgress(
                progress
              );
            },
          });

        applySystemSettingsPatch({
          currentWeek:
            result.maxWeek,
          lastImportWeek:
            result.maxWeek,
          lastProcessedWeek:
            result.maxWeek,
        });

        setSimulateProgress("Done.");

        setSimulateResult(
          [
            `Beta season simulation complete.`,
            `Season: ${result.seasonLabel} (${getSeasonWeekRangeLabel(systemMode)})`,
            `Weeks processed: ${result.weeksProcessed}`,
            `Teams imported: ${result.totalImported}`,
            `Army/Navy (Week ${getArmyNavyWeek(systemMode)}): ${
              result.armyNavyCaptured
                ? "captured for tiebreaker"
                : "not found in import data"
            }`,
            `Current week set to Week ${result.maxWeek}.`,
            `Refreshing to clear cached scores...`,
          ].join("\n")
        );

        window.setTimeout(() => {
          window.location.reload();
        }, 1200);
      } catch (error) {
        console.error(
          "SIMULATE BETA SEASON ERROR",
          {
            code: error?.code,
            message:
              error?.message,
          }
        );
        setSimulateProgress("");
        setSimulateResult(
          error.message ||
            "Season simulation failed."
        );
      } finally {
        setSimulateRunning(false);
      }
    };

  const runRefreshUpcomingGames =
    async () => {
      setRefreshGamesRunning(true);
      setRefreshGamesResult("");

      try {
        const week = parseCurrentWeek(
          currentWeek,
          getMinWeek(systemMode),
          systemMode
        );
        const result =
          await refreshUpcomingGamesForWeek(
            week,
            systemMode
          );

        setRefreshGamesResult(
          [
            `${UPCOMING_GAMES_SEASON} Week ${result.week} schedule refreshed.`,
            `Games stored: ${result.gameCount}`,
            `Ranked teams: ${result.rankedTeamCount}`,
            result.linesAvailable
              ? "Vegas lines included."
              : "No Vegas lines available.",
          ].join("\n")
        );
      } catch (error) {
        console.error(error);
        setRefreshGamesResult(
          error?.message ||
            "Schedule refresh failed."
        );
      } finally {
        setRefreshGamesRunning(false);
      }
    };

  const runOfficialLeagueRepair =
    async () => {
      const confirmed =
        window.confirm(
          "Find the official league and set officialLeague: true?"
        );

      if (!confirmed) {
        return;
      }

      setRepairRunning(true);
      setRepairResult("");

      try {
        const result =
          await repairOfficialLeagueFlag();

        setRepairResult(
          [
            `League: ${result.leagueName}`,
            `League ID: ${result.leagueId}`,
            `Verified ID: ${result.verifiedId || "not verified"}`,
            `Patched: ${result.patchedFields.join(", ")}`,
          ].join("\n")
        );
      } catch (error) {
        console.error(error);
        setRepairResult(
          error?.message ||
            "Repair failed."
        );
      } finally {
        setRepairRunning(false);
      }
    };

  const runOfficialLeagueBackfill =
    async () => {
      const confirmed =
        window.confirm(
          "Backfill all users into the Official League?"
        );

      if (!confirmed) {
        return;
      }

      setBackfillRunning(true);
      setBackfillResult("");

      try {
        const result =
          await backfillOfficialLeagueMembers();

        setBackfillResult(
          [
            `Users Scanned: ${result.usersScanned}`,
            `Users Added: ${result.usersAdded}`,
            `Users Already Present: ${result.usersAlreadyPresent}`,
            `Errors: ${result.errors}`,
            result.leagueName
              ? `League: ${result.leagueName}`
              : null,
          ]
            .filter(Boolean)
            .join("\n")
        );
      } catch (error) {
        console.error(error);
        setBackfillResult(
          error?.message ||
            "Backfill failed."
        );
      } finally {
        setBackfillRunning(false);
      }
    };

  const runDemoPopulationSync =
    async () => {
      const confirmed =
        window.confirm(
          `Sync demo players for the Official Full Season Pick league?\n\nTarget population: ${DEFAULT_DEMO_TARGET}\nReal members are preserved. Demo players fill remaining spots and are removed when real users join.`
        );

      if (!confirmed) {
        return;
      }

      setDemoPopulationRunning(true);
      setDemoPopulationResult("");

      try {
        const result =
          await syncOfficialLeagueDemoPopulation();

        setDemoPopulationResult(
          [
            `League: ${result.leagueName}`,
            `Real Members: ${result.realMembers}`,
            `Desired Demo Count: ${result.desiredDemoCount}`,
            `Demo Added: ${result.added}`,
            `Demo Removed: ${result.removed}`,
            `Final Demo Count: ${result.finalDemoCount}`,
          ].join("\n")
        );
      } catch (error) {
        console.error(error);
        setDemoPopulationResult(
          error?.message ||
            "Demo population sync failed."
        );
      } finally {
        setDemoPopulationRunning(false);
      }
    };

  return (
    <AppShell>
      <PageNav showDashboard={false} />

      <PageHeader
        title="👑 Admin Dashboard"
        subtitle="Mission Control & System Controls"
      />

      <AdminMissionControl
        loading={missionControlLoading}
        mode={systemMode}
        currentWeek={currentWeek}
        userCount={userCount}
        leagueCount={leagueCount}
        memberCount={memberCount}
        leagues={leagues}
        armyNavyLocked={armyNavyLocked}
        rosterPickOverride={rosterPickOverride}
        lastImportWeek={lastImportWeek}
        lastProcessedWeek={lastProcessedWeek}
        activityCount={activityCount}
      />

      <AdminSubscriptionSummary />
      <AdminPlatformOverview />

      <Card title="Username Change Requests">
        <AdminUsernameChangeRequests />
      </Card>

      <div className="sd-action-bar">
        <Button
          variant="gold"
          onClick={() =>
            navigate("/admin/users")
          }
        >
          User Management Center
        </Button>
        <Button
          variant="secondary"
          onClick={() => navigate("/admin/manage")}
        >
          League Moderation Center
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            navigate("/admin/audit-log")
          }
        >
          Audit Log
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            navigate("/admin/reports")
          }
        >
          Reports Center
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            navigate("/admin/owner-applications")
          }
        >
          Owner Applications
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            navigate("/admin/feedback")
          }
        >
          Feedback Management
        </Button>
      </div>

      <Card title="⚙️ System Controls">
        <h3 className="sd-heading sd-heading--sm">
          System Mode
        </h3>
        <div className="sd-row" style={{ marginBottom: "var(--sd-space-sm)" }}>
          <Button
            variant={systemMode === "beta" ? "gold" : "secondary"}
            onClick={() => setSystemMode("beta")}
            disabled={systemSaving || systemLoading}
          >
            Beta
          </Button>
          <Button
            variant={systemMode === "live" ? "primary" : "secondary"}
            onClick={() => setSystemMode("live")}
            disabled={systemSaving || systemLoading}
          >
            Live
          </Button>
        </div>
        <p className="sd-text sd-text--muted sd-text--sm" style={{ marginBottom: "var(--sd-space-lg)" }}>
          {systemMode === "beta"
            ? "Beta mode: official onboarding is disabled. Users can access the full platform without completing Official Full Season Pick 2026."
            : "Live mode: official onboarding is required. Users without confirmed picks are redirected to complete Official Full Season Pick 2026."}
        </p>
        <p className="sd-text sd-text--muted sd-text--sm" style={{ marginBottom: "var(--sd-space-lg)" }}>
          {getSeasonConfig(systemMode).label}: {getSeasonWeekRangeLabel(systemMode)}.
          Army/Navy tiebreaker resolves on Week {getArmyNavyWeek(systemMode)} using winner picked, closest final score, then closest margin.
        </p>

        <h3 className="sd-heading sd-heading--sm">
          Advance Week
        </h3>
        <p className="sd-text sd-text--muted sd-text--sm">
          Import scores, process standings, and advance to the next week in one step.
        </p>
        <Button
          variant="gold"
          size="lg"
          onClick={advanceWeek}
          disabled={
            advanceWeekRunning ||
            systemSaving ||
            systemLoading ||
            Number(currentWeek || getMinWeek(systemMode)) >=
            getMaxWeek(systemMode)
          }
          style={{ margin: "var(--sd-space-md) 0" }}
        >
          🚀 Advance Week
        </Button>

        {advanceWeekProgress && (
          <p className="sd-text" style={{ fontWeight: 600 }}>
            {advanceWeekProgress}
          </p>
        )}

        {advanceWeekResult && (
          <div
            className={`sd-alert ${
              advanceFailed
                ? "sd-alert--warning"
                : "sd-alert--success"
            }`}
          >
            {advanceWeekResult}
          </div>
        )}

        {systemMode === "beta" && (
          <>
            <hr className="sd-divider" />

            <h3 className="sd-heading sd-heading--sm">
              Simulate Full Season
            </h3>
            <p className="sd-text sd-text--muted sd-text--sm">
              Import and process every week of
              the {getSeasonWeekRangeLabel(systemMode)}{" "}
              beta season from CollegeFootballData,
              including the Army/Navy game on Week{" "}
              {getArmyNavyWeek(systemMode)}. Resets
              existing scores first.
            </p>
            <Button
              variant="gold"
              size="lg"
              onClick={
                runSimulateFullSeason
              }
              disabled={
                simulateRunning ||
                advanceWeekRunning ||
                systemSaving ||
                systemLoading
              }
              style={{
                margin:
                  "var(--sd-space-md) 0",
              }}
            >
              {simulateRunning
                ? "Simulating Season..."
                : "🏁 Simulate Full Season"}
            </Button>

            {simulateProgress && (
              <p
                className="sd-text"
                style={{
                  fontWeight: 600,
                }}
              >
                {simulateProgress}
              </p>
            )}

            {simulateResult && (
              <div
                className={`sd-alert ${
                  simulateFailed
                    ? "sd-alert--warning"
                    : "sd-alert--success"
                }`}
                style={{
                  whiteSpace: "pre-line",
                }}
              >
                {simulateResult}
              </div>
            )}
          </>
        )}

        <hr className="sd-divider" />

        <h3 className="sd-heading sd-heading--sm">
          Upcoming Games Schedule
        </h3>
        <p className="sd-text sd-text--muted sd-text--sm">
          Pull AP Top 25 matchups, logos, and
          spreads for the current week from
          CollegeFootballData.
        </p>
        <Button
          variant="secondary"
          onClick={runRefreshUpcomingGames}
          disabled={
            refreshGamesRunning ||
            systemSaving ||
            systemLoading
          }
          style={{
            margin: "var(--sd-space-md) 0",
          }}
        >
          {refreshGamesRunning
            ? "Refreshing..."
            : "Refresh Upcoming Games"}
        </Button>

        {refreshGamesResult && (
          <div
            className="sd-alert sd-alert--info"
            style={{
              whiteSpace: "pre-line",
            }}
          >
            {refreshGamesResult}
          </div>
        )}

        <hr className="sd-divider" />

        <h3 className="sd-heading sd-heading--sm">
          Repair Official League Flag
        </h3>
        <p className="sd-text sd-text--muted sd-text--sm">
          Finds OFFICIAL FULL SEASON PICK
          2026 and sets officialLeague:
          true on the league document.
        </p>
        <Button
          variant="secondary"
          onClick={
            runOfficialLeagueRepair
          }
          disabled={repairRunning}
          style={{
            margin: "var(--sd-space-md) 0",
          }}
        >
          {repairRunning
            ? "Repairing..."
            : "Repair Official League Flag"}
        </Button>

        {repairResult && (
          <div
            className="sd-alert sd-alert--info"
            style={{
              whiteSpace: "pre-line",
            }}
          >
            {repairResult}
          </div>
        )}

        <hr className="sd-divider" />

        <h3 className="sd-heading sd-heading--sm">
          Official League Backfill
        </h3>
        <p className="sd-text sd-text--muted sd-text--sm">
          Adds every user account to the
          official league if missing.
        </p>
        <Button
          variant="secondary"
          onClick={
            runOfficialLeagueBackfill
          }
          disabled={backfillRunning}
          style={{
            margin: "var(--sd-space-md) 0",
          }}
        >
          {backfillRunning
            ? "Backfilling..."
            : "Backfill Official League Members"}
        </Button>

        {backfillResult && (
          <div
            className="sd-alert sd-alert--info"
            style={{
              whiteSpace: "pre-line",
            }}
          >
            {backfillResult}
          </div>
        )}

        <hr className="sd-divider" />

        <h3 className="sd-heading sd-heading--sm">
          Official League Demo Population
        </h3>
        <p className="sd-text sd-text--muted sd-text--sm">
          Maintains {DEFAULT_DEMO_TARGET} total
          members in the official league by
          filling unused spots with demo players.
          Demo users never authenticate and are
          excluded from platform member counts.
        </p>
        <Button
          variant="secondary"
          onClick={
            runDemoPopulationSync
          }
          disabled={
            demoPopulationRunning
          }
          style={{
            margin: "var(--sd-space-md) 0",
          }}
        >
          {demoPopulationRunning
            ? "Syncing Demo Population..."
            : "Sync Official League Demo Players"}
        </Button>

        {demoPopulationResult && (
          <div
            className="sd-alert sd-alert--info"
            style={{
              whiteSpace: "pre-line",
            }}
          >
            {demoPopulationResult}
          </div>
        )}

        <hr className="sd-divider" />

        <h3 className="sd-heading sd-heading--sm">
          Current Week
        </h3>
        <p className="sd-text sd-text--muted sd-text--sm">
          {getSeasonYear(systemMode)} season • {getSeasonWeekRangeLabel(systemMode)}
        </p>
        <div className="sd-row">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => changeCurrentWeek(-1)}
            disabled={
              systemSaving ||
              systemLoading ||
              Number(currentWeek) <=
                getMinWeek(systemMode)
            }
          >
            −
          </Button>
          <span className="sd-heading sd-heading--sm">
            Week {currentWeek ?? getMinWeek(systemMode)}
            {Number(currentWeek) ===
            getArmyNavyWeek(systemMode)
              ? " (Army/Navy)"
              : ""}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => changeCurrentWeek(1)}
            disabled={
              systemSaving ||
              systemLoading ||
              Number(currentWeek) >=
                getMaxWeek(systemMode)
            }
          >
            +
          </Button>
        </div>

        <hr className="sd-divider" />

        <h3 className="sd-heading sd-heading--sm">
          Team Lock (All Users)
        </h3>
        <p className="sd-text" style={{ fontWeight: 600 }}>
          {getRosterPickOverrideLabel(
            rosterPickOverride
          )}
        </p>
        <p className="sd-text sd-text--sm sd-text--muted">
          Lock or unlock team picks for every user on
          the platform. Use &quot;On Schedule&quot; to
          follow normal open/close times.
        </p>
        <div className="sd-row">
          <Button
            variant="secondary"
            onClick={() =>
              setRosterPickOverride("locked")
            }
            disabled={
              systemSaving ||
              systemLoading ||
              rosterPickOverride === "locked"
            }
          >
            Lock All Picks
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              setRosterPickOverride("unlocked")
            }
            disabled={
              systemSaving ||
              systemLoading ||
              rosterPickOverride === "unlocked"
            }
          >
            Unlock All Picks
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              setRosterPickOverride("auto")
            }
            disabled={
              systemSaving ||
              systemLoading ||
              rosterPickOverride === "auto"
            }
          >
            On Schedule
          </Button>
        </div>

        <hr className="sd-divider" />

        <h3 className="sd-heading sd-heading--sm">
          Army/Navy Status
        </h3>
        <p className="sd-text" style={{ fontWeight: 600 }}>
          {armyNavyLocked ? "🔒 Locked" : "🟢 Editable"}
        </p>
        <p className="sd-text sd-text--sm sd-text--muted">
          Current Firestore Value:{" "}
          {parseArmyNavyLocked(
            rawFirestoreArmyNavyLocked
          )
            ? "true"
            : "false"}
        </p>
        <div className="sd-row">
          <Button
            variant="secondary"
            onClick={() => setArmyNavyLock(true)}
            disabled={
              systemSaving ||
              systemLoading ||
              armyNavyLocked
            }
          >
            Lock Army/Navy
          </Button>
          <Button
            variant="secondary"
            onClick={() => setArmyNavyLock(false)}
            disabled={
              systemSaving ||
              systemLoading ||
              !armyNavyLocked
            }
          >
            Unlock Army/Navy
          </Button>
        </div>

        <p className="sd-text sd-text--muted sd-text--sm">
          {systemMode === "beta"
            ? "Beta mode: team lock disabled, admin controls current week."
            : "Live mode: Week 1 pick changes run Monday, September 7 at 11:59 PM ET through Thursday, September 10 at 5:00 PM ET. All other weeks use Sunday 3:00 AM ET through Tuesday 9:00 PM ET. Live scores auto-run every 5 minutes from Tuesday 9:00 PM ET through Sunday 3:00 AM ET (Week 1 starts Monday, September 7 at 11:59 PM ET)."}
        </p>

        <hr className="sd-divider" />

        <h3 className="sd-heading sd-heading--sm">
          Clear All User Picks
        </h3>
        <p className="sd-text sd-text--muted sd-text--sm">
          Removes every non-admin user from all
          leagues, deletes their member records,
          clears all league activity feeds, and
          resets official pick completion
          flags. Admin accounts are preserved.
        </p>
        <Button
          variant="danger"
          onClick={runClearAllPicks}
          disabled={
            clearPicksRunning ||
            systemSaving ||
            systemLoading
          }
          style={{
            margin: "var(--sd-space-md) 0",
          }}
        >
          {clearPicksRunning
            ? "Clearing Picks..."
            : "Clear All User Picks"}
        </Button>

        {clearPicksResult && (
          <div
            className={`sd-alert ${
              clearPicksResult.includes(
                "cancelled"
              ) ||
              clearPicksResult.includes(
                "Failed"
              )
                ? "sd-alert--warning"
                : "sd-alert--success"
            }`}
            style={{
              whiteSpace: "pre-line",
            }}
          >
            {clearPicksResult}
          </div>
        )}
      </Card>
    </AppShell>
  );
}
