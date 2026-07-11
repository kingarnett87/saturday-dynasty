import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

import {
  auth,
} from "../firebase";

import PageNav from "../components/PageNav";
import AdminMissionControl from "../components/AdminMissionControl";

import { useMissionControl } from "../hooks/useMissionControl";
import { isAdminUser } from "../utils/planPermissions";
import { writeSystemSettings } from "../utils/systemSettingsWrite";

import {
  importWeekResultsForWeek,
  processLeagueScores,
} from "../utils/adminWeekOperations";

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
    loading: systemLoading,
    userCount,
    leagueCount,
    memberCount,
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

  const missionControlLoading =
    systemLoading || statsLoading;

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
      <div
        style={{
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        Loading admin dashboard...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        <h1>
          Access Denied
        </h1>
      </div>
    );
  }

  const updateSystemSettings =
    async (
      updates,
      errorLabel
    ) => {
      try {
        setSystemSaving(true);

        await writeSystemSettings(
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

  const changeCurrentWeek = async (
    delta
  ) => {
    const nextWeek = Math.min(
      20,
      Math.max(
        1,
        Number(currentWeek || 1) +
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
    try {
      await updateSystemSettings(
        {
          armyNavyLocked: locked,
        },
        "ARMY NAVY LOCK"
      );
    } catch {
      // logged above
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
      currentWeek || 1
    );

    if (week >= 20) {
      setAdvanceWeekResult(
        "Already at the final week."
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
        week
      );

      setAdvanceWeekProgress(
        "Processing standings..."
      );

      await processLeagueScores({
        processedWeek: week,
        activityMessage: `Week ${week} processed successfully`,
      });

      setAdvanceWeekProgress(
        "Advancing week..."
      );

      await updateSystemSettings(
        {
          currentWeek: week + 1,
        },
        "ADVANCE WEEK"
      );

      setAdvanceWeekProgress(
        "Done."
      );

      setAdvanceWeekResult(
        `Week ${week} processed successfully.\nAdvanced to Week ${week + 1}.`
      );
    } catch (error) {
      console.error(
        "ADVANCE WEEK ERROR",
        error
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

  return (
    <div
      style={{
        maxWidth: "1200px",
        margin: "40px auto",
      }}
    >
      <PageNav />

      <h1>
        👑 Saturday Dynasty
        Admin Dashboard
      </h1>

      <AdminMissionControl
        loading={
          missionControlLoading
        }
        mode={systemMode}
        currentWeek={currentWeek}
        userCount={userCount}
        leagueCount={leagueCount}
        memberCount={memberCount}
        armyNavyLocked={
          armyNavyLocked
        }
        lastImportWeek={
          lastImportWeek
        }
        lastProcessedWeek={
          lastProcessedWeek
        }
        activityCount={
          activityCount
        }
      />

      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "24px",
        }}
      >
        <button
          onClick={() =>
            navigate(
              "/admin/manage"
            )
          }
          style={{
            padding:
              "12px 24px",
            cursor: "pointer",
          }}
        >
          Manage Leagues
        </button>

        <button
          onClick={() =>
            navigate(
              "/admin/owner-applications"
            )
          }
          style={{
            padding:
              "12px 24px",
            cursor: "pointer",
          }}
        >
          Owner Applications
        </button>

        <button
          onClick={() =>
            navigate(
              "/admin/feedback"
            )
          }
          style={{
            padding:
              "12px 24px",
            cursor: "pointer",
          }}
        >
          Feedback Management
        </button>
      </div>

      <h2>
        ⚙️ System Controls
      </h2>

      <div
        style={{
          border:
            "1px solid #ccc",
          borderRadius:
            "12px",
          padding: "20px",
          marginBottom:
            "20px",
        }}
      >
        <h3
          style={{
            marginTop: 0,
          }}
        >
          System Mode
        </h3>

        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginBottom:
              "20px",
          }}
        >
          <button
            onClick={() =>
              setSystemMode(
                "beta"
              )
            }
            disabled={
              systemSaving ||
              systemLoading
            }
            style={{
              padding:
                "10px 20px",
              cursor: "pointer",
              fontWeight:
                systemMode ===
                "beta"
                  ? "bold"
                  : "normal",
              background:
                systemMode ===
                "beta"
                  ? "#fff8e1"
                  : "#fff",
            }}
          >
            Beta
          </button>

          <button
            onClick={() =>
              setSystemMode(
                "live"
              )
            }
            disabled={
              systemSaving ||
              systemLoading
            }
            style={{
              padding:
                "10px 20px",
              cursor: "pointer",
              fontWeight:
                systemMode ===
                "live"
                  ? "bold"
                  : "normal",
              background:
                systemMode ===
                "live"
                  ? "#e8f5e9"
                  : "#fff",
            }}
          >
            Live
          </button>
        </div>

        <h3>
          Advance Week
        </h3>

        <p
          style={{
            margin: "0 0 12px",
            color: "#444",
          }}
        >
          Import scores, process
          standings, and advance
          to the next week in
          one step.
        </p>

        <button
          onClick={advanceWeek}
          disabled={
            advanceWeekRunning ||
            systemSaving ||
            systemLoading ||
            Number(
              currentWeek || 1
            ) >= 20
          }
          style={{
            padding:
              "12px 24px",
            cursor:
              advanceWeekRunning
                ? "not-allowed"
                : "pointer",
            fontWeight: "bold",
            marginBottom:
              "12px",
          }}
        >
          🚀 Advance Week
        </button>

        {advanceWeekProgress && (
          <p
            style={{
              margin: "8px 0",
              fontWeight: "bold",
            }}
          >
            {advanceWeekProgress}
          </p>
        )}

        {advanceWeekResult && (
          <p
            style={{
              margin: "8px 0",
              whiteSpace: "pre-line",
              color:
                advanceWeekResult.includes(
                  "failed"
                ) ||
                advanceWeekResult.includes(
                  "Already"
                )
                  ? "#c62828"
                  : "#2e7d32",
            }}
          >
            {advanceWeekResult}
          </p>
        )}

        <h3>
          Current Week
        </h3>

        <div
          style={{
            display: "flex",
            alignItems:
              "center",
            gap: "12px",
          }}
        >
          <button
            onClick={() =>
              changeCurrentWeek(
                -1
              )
            }
            disabled={
              systemSaving ||
              systemLoading ||
              Number(
                currentWeek
              ) <= 1
            }
            style={{
              padding:
                "8px 16px",
              cursor: "pointer",
            }}
          >
            -
          </button>

          <span
            style={{
              fontSize:
                "1.1rem",
              fontWeight:
                "bold",
              minWidth:
                "90px",
              textAlign:
                "center",
            }}
          >
            Week{" "}
            {currentWeek || 1}
          </span>

          <button
            onClick={() =>
              changeCurrentWeek(
                1
              )
            }
            disabled={
              systemSaving ||
              systemLoading ||
              Number(
                currentWeek
              ) >= 20
            }
            style={{
              padding:
                "8px 16px",
              cursor: "pointer",
            }}
          >
            +
          </button>
        </div>

        <h3>
          Army/Navy Status
        </h3>

        <p
          style={{
            margin: "0 0 12px",
            fontWeight: "bold",
          }}
        >
          {armyNavyLocked
            ? "🔒 Locked"
            : "🟢 Editable"}
        </p>

        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginBottom:
              "16px",
          }}
        >
          <button
            onClick={() =>
              setArmyNavyLock(
                true
              )
            }
            disabled={
              systemSaving ||
              systemLoading ||
              armyNavyLocked ===
                true
            }
            style={{
              padding:
                "10px 20px",
              cursor: "pointer",
            }}
          >
            Lock Army/Navy
          </button>

          <button
            onClick={() =>
              setArmyNavyLock(
                false
              )
            }
            disabled={
              systemSaving ||
              systemLoading ||
              armyNavyLocked ===
                false
            }
            style={{
              padding:
                "10px 20px",
              cursor: "pointer",
            }}
          >
            Unlock Army/Navy
          </button>
        </div>

        <p
          style={{
            margin:
              "16px 0 0",
            color: "#555",
          }}
        >
          {systemMode === "beta"
            ? "Beta mode: roster locks disabled, admin controls current week."
            : "Live mode: roster windows and Army/Navy season lock are active."}
        </p>
      </div>
    </div>
  );
}
