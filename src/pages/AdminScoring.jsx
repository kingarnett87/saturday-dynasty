import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";

import {
  collection,
  addDoc,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import AppShell from "../components/layout/AppShell";
import { Button, Card, PageHeader } from "../components/ui";
import { useSystemMode } from "../hooks/useSystemMode";
import { isAdminUser } from "../utils/admin";
import {
  importWeekResultsForWeek,
  processLeagueScores,
} from "../utils/adminWeekOperations";
import {
  recalculateLeagueMVPs,
} from "../utils/recalculateLeagueMVPs";
import {
  repairUsernamesInAllLeagues,
} from "../utils/usernameRepair";
import {
  resetBetaScoresData,
  RESET_BETA_WARNING_MESSAGE,
} from "../utils/resetBetaScores";
import {
  simulateBetaSeason,
  SIMULATE_BETA_SEASON_WARNING_MESSAGE,
} from "../utils/simulateBetaSeason";
import {
  getArmyNavyWeek,
  getSeasonWeekRangeLabel,
} from "../utils/seasonConfig";

function formatWeekLabel(week) {
  if (week == null || week === "") {
    return "—";
  }

  return `Week ${week}`;
}

function StatusItem({
  label,
  value,
  highlight = false,
}) {
  return (
    <div
      className={`sd-status-card ${
        highlight ? "sd-card--gold" : ""
      }`}
    >
      <p className="sd-status-card__label">
        {label}
      </p>
      <p className="sd-status-card__value">
        {value}
      </p>
    </div>
  );
}

function FormField({
  label,
  htmlFor,
  hint,
  children,
}) {
  return (
    <div className="sd-admin-scoring__field">
      <label
        className="sd-label"
        htmlFor={htmlFor}
      >
        {label}
      </label>
      {children}
      {hint ? (
        <p className="sd-admin-scoring__hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function ActionBlock({
  title,
  description,
  children,
}) {
  return (
    <div className="sd-admin-scoring__action-block">
      <div>
        <h4 className="sd-admin-scoring__action-title">
          {title}
        </h4>
        <p className="sd-text sd-text--muted sd-text--sm">
          {description}
        </p>
      </div>
      <div className="sd-admin-scoring__action-buttons">
        {children}
      </div>
    </div>
  );
}

function getMessageTone(message) {
  if (!message) {
    return "info";
  }

  const lower = message.toLowerCase();

  if (
    lower.includes("error") ||
    lower.includes("failed") ||
    lower.includes("cancelled") ||
    lower.includes("please")
  ) {
    return "warning";
  }

  if (
    lower.includes("complete") ||
    lower.includes("saved") ||
    lower.includes("success") ||
    lower.includes("imported") ||
    lower.includes("processed")
  ) {
    return "success";
  }

  if (lower.includes("...")) {
    return "info";
  }

  return "info";
}

export default function AdminScoring() {
  const [team, setTeam] = useState("");
  const [week, setWeek] = useState("");
  const [points, setPoints] = useState("");
  const [message, setMessage] =
    useState("");
  const [busyAction, setBusyAction] =
    useState("");

  const {
    currentWeek,
    mode: systemMode,
    isBetaMode,
    lastImportWeek,
    lastProcessedWeek,
  } = useSystemMode();

  useEffect(() => {
    if (currentWeek) {
      setWeek(
        String(currentWeek)
      );
    }
  }, [currentWeek]);

  if (
    !isAdminUser(
      auth.currentUser
    )
  ) {
    return <Navigate to="/dashboard" />;
  }

  const activeWeek =
    week ||
    (currentWeek
      ? String(currentWeek)
      : "—");

  const runAction = async (
    actionName,
    action
  ) => {
    setBusyAction(actionName);

    try {
      await action();
    } finally {
      setBusyAction("");
    }
  };

  const saveScore = async () => {
    if (!team || !week || !points) {
      setMessage(
        "Please fill out all fields."
      );
      return;
    }

    await runAction(
      "save",
      async () => {
        await addDoc(
          collection(
            db,
            "teamScores"
          ),
          {
            team: team.trim(),
            week: Number(week),
            points: Number(points),
          }
        );

        setMessage(
          "Score saved successfully."
        );
        setTeam("");
        setPoints("");
      }
    ).catch((error) => {
      console.error(error);
      setMessage(error.message);
    });
  };

  const importWeekResults =
    async () => {
      if (!week) {
        setMessage(
          "Enter a week number before importing."
        );
        return;
      }

      const weekNumber =
        Number(week);

      await runAction(
        "import",
        async () => {
          setMessage(
            "Importing week results..."
          );

          const result =
            await importWeekResultsForWeek(
              weekNumber,
              systemMode
            );

          setMessage(
            `Imported ${result.imported} teams. Skipped ${result.skipped} teams.${
              result.armyNavyResult
                ? " Army/Navy final score captured for tiebreaker."
                : ""
            }`
          );
        }
      ).catch((error) => {
        console.error(
          "importWeekResults error:",
          error
        );
        setMessage(error.message);
      });
    };

  const simulateFullSeason =
    async () => {
      if (!isBetaMode) {
        setMessage(
          "Full season simulation is only available in Beta mode."
        );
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
        setMessage(
          "Season simulation cancelled."
        );
        return;
      }

      await runAction(
        "simulate",
        async () => {
          setMessage(
            "Starting full beta season simulation..."
          );

          const result =
            await simulateBetaSeason({
              mode: systemMode,
              onProgress: (progress) => {
                setMessage(progress);
              },
            });

          setMessage(
            `Beta season simulation complete.\n\nSeason: ${result.seasonLabel} (${getSeasonWeekRangeLabel(systemMode)})\nWeeks processed: ${result.weeksProcessed}\nTeams imported: ${result.totalImported}\nArmy/Navy (Week ${getArmyNavyWeek(systemMode)}): ${
              result.armyNavyCaptured
                ? "captured for tiebreaker"
                : "not found in import data"
            }\nCurrent week set to Week ${result.maxWeek}.\n\nRefreshing to clear cached scores...`
          );

          window.setTimeout(() => {
            window.location.reload();
          }, 1200);
        }
      ).catch((error) => {
        console.error(
          "simulateBetaSeason error:",
          error
        );
        setMessage(
          `Season simulation failed: ${error.message}`
        );
      });
    };

  const resetBetaScores =
    async () => {
      window.alert(
        RESET_BETA_WARNING_MESSAGE.split(
          "\n\nType RESET"
        )[0]
      );

      const confirmation =
        window.prompt(
          "Type RESET to continue."
        );

      if (confirmation !== "RESET") {
        setMessage(
          "Beta reset cancelled."
        );
        return;
      }

      await runAction(
        "reset",
        async () => {
          setMessage(
            "Resetting beta scores and MVP data..."
          );

          const result =
            await resetBetaScoresData();

          setMessage(
            `Beta reset complete.\n\nTeam Scores Deleted: ${result.teamScoresDeleted}\nWeekly Scores Deleted: ${result.weeklyScoresDeleted}\nMembers Reset: ${result.membersReset}\nUsers Reset: ${result.usersReset}\nLeagues Reset: ${result.leaguesReset}\nMVP Documents Deleted: ${result.mvpDocsDeleted}\nActivity Items Deleted: ${result.activityItemsDeleted}\nLeague Records Reset: ${result.recordsReset}\nLast Import Week: cleared\nLast Processed Week: cleared\n\nRefreshing to clear cached scores...`
          );

          window.setTimeout(() => {
            window.location.reload();
          }, 1200);
        }
      ).catch((error) => {
        console.error(error);
        setMessage(error.message);
      });
    };

  const processScores = async () => {
    await runAction(
      "process",
      async () => {
        setMessage(
          "Processing scores..."
        );

        const weekNumber =
          Number(week) ||
          Number(currentWeek) ||
          1;

        const result =
          await processLeagueScores({
            processedWeek: weekNumber,
            mode: systemMode,
          });

        setMessage(
          `Scores processed successfully.\n\nProcessed Members: ${result.processedMembers}\nWeekly Scores Written: ${result.weeklyScoresCreated}\nLeagues Processed: ${result.leaguesProcessed}${
            result.warnings?.length
              ? `\n\nNon-critical warnings:\n${result.warnings
                  .map(
                    (warning) =>
                      `- ${warning.description}: ${warning.message} (${warning.collection})`
                  )
                  .join("\n")}`
              : ""
          }`
        );
      }
    ).catch((error) => {
      console.error(error);
      setMessage(error.message);
    });
  };

  const repairUsernames =
    async () => {
      await runAction(
        "repair",
        async () => {
          setMessage(
            "Repairing usernames across all leagues..."
          );

          const result =
            await repairUsernamesInAllLeagues();

          setMessage(
            `Username repair complete.\n\nLeagues scanned: ${result.leagues}\nDocuments repaired: ${result.repairedCount}`
          );
        }
      ).catch((error) => {
        console.error(error);
        setMessage(error.message);
      });
    };

  const backfillMvps = async () => {
    await runAction(
      "mvp",
      async () => {
        setMessage(
          "Recalculating weekly MVPs..."
        );

        const result =
          await recalculateLeagueMVPs();

        setMessage(
          `MVP backfill complete.\n\nLeagues Processed: ${result.leaguesProcessed}\nWeeks Rebuilt: ${result.weeksRebuilt}\nMVP Documents Written: ${result.mvpDocumentsWritten}\nMembers Updated: ${result.membersUpdated}`
        );
      }
    ).catch((error) => {
      console.error(
        "[MVP RECALC ERROR]",
        {
          code: error?.code ?? null,
          message:
            error?.message ??
            String(error),
        }
      );
      setMessage(error.message);
    });
  };

  const messageTone =
    getMessageTone(message);

  return (
    <AppShell className="sd-page--narrow">
      <PageNav />

      <div className="sd-admin-scoring">
        <PageHeader
          title="Admin Scoring Center"
          subtitle="Enter team scores, import weekly results, and run league processing tools."
        />

        <div className="sd-control-grid sd-admin-scoring__status">
          <StatusItem
            label="Active Week"
            value={
              activeWeek === "—"
                ? "—"
                : `Week ${activeWeek}`
            }
            highlight
          />
          <StatusItem
            label="Last Processed Week"
            value={formatWeekLabel(
              lastProcessedWeek
            )}
            highlight
          />
          <StatusItem
            label="Last Import Week"
            value={formatWeekLabel(
              lastImportWeek
            )}
          />
          <StatusItem
            label="System Mode"
            value={
              isBetaMode
                ? "Beta"
                : "Live"
            }
          />
          <StatusItem
            label="Manual Entry"
            value={
              team && points
                ? `${team} · ${points} pts`
                : "No draft score"
            }
          />
        </div>

        <div className="sd-admin-scoring__grid">
          <Card title="Manual Team Score">
            <div className="sd-admin-scoring__form">
              <FormField
                label="Team Name"
                htmlFor="admin-scoring-team"
              >
                <input
                  id="admin-scoring-team"
                  className="sd-input"
                  type="text"
                  placeholder="e.g. Alabama"
                  value={team}
                  onChange={(event) =>
                    setTeam(
                      event.target
                        .value
                    )
                  }
                />
              </FormField>

              <FormField
                label="Week Number"
                htmlFor="admin-scoring-week"
                hint="Used for manual saves, imports, and processing."
              >
                <input
                  id="admin-scoring-week"
                  className="sd-input"
                  type="number"
                  min="1"
                  max="20"
                  placeholder="Week"
                  value={week}
                  onChange={(event) =>
                    setWeek(
                      event.target
                        .value
                    )
                  }
                />
              </FormField>

              <FormField
                label="Points"
                htmlFor="admin-scoring-points"
              >
                <input
                  id="admin-scoring-points"
                  className="sd-input"
                  type="number"
                  min="0"
                  placeholder="Points scored"
                  value={points}
                  onChange={(event) =>
                    setPoints(
                      event.target
                        .value
                    )
                  }
                />
              </FormField>

              <Button
                variant="gold"
                onClick={saveScore}
                disabled={
                  busyAction ===
                  "save"
                }
              >
                {busyAction === "save"
                  ? "Saving..."
                  : "Save Score"}
              </Button>
            </div>
          </Card>

          <Card title="Week Operations">
            <ActionBlock
              title="Import Week Results"
              description="Pull team results into teamScores for the selected week."
            >
              <Button
                variant="secondary"
                onClick={
                  importWeekResults
                }
                disabled={
                  busyAction ===
                  "import"
                }
              >
                {busyAction ===
                "import"
                  ? "Importing..."
                  : "Import Week Results"}
              </Button>
            </ActionBlock>

            <hr className="sd-divider" />

            <ActionBlock
              title="Process Scores"
              description="Apply imported scores to league members and rebuild weekly standings."
            >
              <Button
                variant="gold"
                onClick={
                  processScores
                }
                disabled={
                  busyAction ===
                  "process"
                }
              >
                {busyAction ===
                "process"
                  ? "Processing..."
                  : "Process Scores"}
              </Button>
            </ActionBlock>
          </Card>

          <Card title="League Maintenance">
            <ActionBlock
              title="Recalculate MVPs"
              description="Rebuild weekly MVP documents and member MVP totals across all leagues."
            >
              <Button
                variant="secondary"
                onClick={backfillMvps}
                disabled={
                  busyAction === "mvp"
                }
              >
                {busyAction === "mvp"
                  ? "Recalculating..."
                  : "Recalculate MVPs"}
              </Button>
            </ActionBlock>

            <hr className="sd-divider" />

            <ActionBlock
              title="Repair Usernames"
              description="Fix missing or stale usernames in league member records."
            >
              <Button
                variant="secondary"
                onClick={
                  repairUsernames
                }
                disabled={
                  busyAction ===
                  "repair"
                }
              >
                {busyAction ===
                "repair"
                  ? "Repairing..."
                  : "Repair Usernames"}
              </Button>
            </ActionBlock>
          </Card>

          {isBetaMode ? (
            <Card title="Beta Season Simulation">
              <ActionBlock
                title="Simulate Full Season"
                description={`Import and process every week of the ${getSeasonWeekRangeLabel(systemMode)} beta season from CollegeFootballData, including the Army/Navy game on Week ${getArmyNavyWeek(systemMode)}. Resets existing scores first.`}
              >
                <Button
                  variant="gold"
                  onClick={
                    simulateFullSeason
                  }
                  disabled={
                    busyAction ===
                    "simulate"
                  }
                >
                  {busyAction ===
                  "simulate"
                    ? "Simulating..."
                    : "Simulate Full Season"}
                </Button>
              </ActionBlock>
            </Card>
          ) : null}

          <Card
            title="Danger Zone"
            className="sd-admin-scoring__danger-card"
          >
            <ActionBlock
              title="Reset Beta Scores"
              description="Deletes beta scoring data, MVPs, and related league records. This cannot be undone."
            >
              <Button
                variant="danger"
                onClick={
                  resetBetaScores
                }
                disabled={
                  busyAction ===
                  "reset"
                }
              >
                {busyAction === "reset"
                  ? "Resetting..."
                  : "Reset Beta Scores"}
              </Button>
            </ActionBlock>
          </Card>
        </div>

        {message ? (
          <div
            className={`sd-alert sd-alert--${messageTone}`}
            role="status"
          >
            <p className="sd-admin-scoring__message">
              {message}
            </p>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
