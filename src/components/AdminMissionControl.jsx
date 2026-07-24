import {
  useEffect,
  useState,
} from "react";

import {
  getRosterPickOverrideLabel,
} from "../utils/systemMode";
import {
  formatETDateTime,
  getWeeklyPickLockStatus,
} from "../utils/weeklyPickLock";
import {
  loadLateJoinMemberReport,
} from "../utils/adminLateJoinReport";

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

export default function AdminMissionControl({
  loading,
  mode,
  currentWeek,
  userCount,
  leagueCount,
  memberCount,
  leagues = [],
  armyNavyLocked,
  rosterPickOverride = "auto",
  lastImportWeek,
  lastProcessedWeek,
  activityCount,
}) {
  const pickLockStatus = loading
    ? null
    : getWeeklyPickLockStatus({
        mode,
        currentWeek,
        rosterPickOverride,
      });

  const [
    lateJoinReport,
    setLateJoinReport,
  ] = useState({
    rows: [],
    waitingCount: 0,
    lateJoinCount: 0,
  });

  const [
    lateJoinLoading,
    setLateJoinLoading,
  ] = useState(true);

  useEffect(() => {
    if (loading || !leagues.length) {
      setLateJoinLoading(false);
      return undefined;
    }

    let cancelled = false;

    loadLateJoinMemberReport({
      leagues,
      currentWeek,
      mode,
      rosterPickOverride,
    })
      .then((report) => {
        if (!cancelled) {
          setLateJoinReport(report);
        }
      })
      .catch((error) => {
        console.error(error);
      })
      .finally(() => {
        if (!cancelled) {
          setLateJoinLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    loading,
    leagues,
    currentWeek,
    mode,
    rosterPickOverride,
  ]);

  if (loading) {
    return (
      <div className="sd-card">
        <h2 className="sd-heading sd-heading--md">
          🛰️ Mission Control
        </h2>
        <p className="sd-text sd-text--muted">
          Loading mission control...
        </p>
      </div>
    );
  }

  return (
    <div className="sd-stack sd-stack--lg">
      <div className="sd-card sd-card--gold">
        <div className="sd-row sd-row--between">
          <h2 className="sd-heading sd-heading--md">
            🛰️ Mission Control
          </h2>
          <span
            className={`sd-badge ${
              mode === "beta"
                ? "sd-badge--warning"
                : "sd-badge--live"
            }`}
          >
            {mode === "beta" ? "BETA" : "LIVE"}
          </span>
        </div>

        <div className="sd-control-grid">
          <StatusItem
            label="Current Mode"
            value={mode === "beta" ? "Beta" : "Live"}
            highlight
          />
          <StatusItem
            label="Current Week"
            value={formatWeekLabel(currentWeek)}
            highlight
          />
          <StatusItem
            label="Current Lock Time"
            value={
              pickLockStatus?.lockTime
                ? formatETDateTime(
                    pickLockStatus.lockTime
                  )
                : "—"
            }
          />
          <StatusItem
            label="Launch Rule Active"
            value={
              pickLockStatus?.launchRuleActive
                ? "Yes"
                : "No"
            }
          />
          <StatusItem
            label="Current Pick Window"
            value={
              pickLockStatus?.windowText ||
              "—"
            }
          />
          <StatusItem
            label="Roster Window Status"
            value={
              pickLockStatus?.isLocked
                ? "🔒 Locked"
                : "🟢 Editable"
            }
          />
          <StatusItem
            label="Members Waiting For Eligibility"
            value={
              lateJoinLoading
                ? "Loading..."
                : lateJoinReport.waitingCount
            }
          />
          <StatusItem
            label="Late Join Members"
            value={
              lateJoinLoading
                ? "Loading..."
                : lateJoinReport.lateJoinCount
            }
          />
          <StatusItem
            label="Army/Navy Status"
            value={
              armyNavyLocked
                ? "🔒 Locked"
                : "🟢 Editable"
            }
          />
          <StatusItem
            label="Team Lock (All Users)"
            value={getRosterPickOverrideLabel(
              rosterPickOverride
            )}
          />
          <StatusItem
            label="Total Users"
            value={userCount}
          />
          <StatusItem
            label="Total Leagues"
            value={leagueCount}
          />
          <StatusItem
            label="Total Members"
            value={memberCount}
          />
          <StatusItem
            label="Last Import Week"
            value={formatWeekLabel(lastImportWeek)}
          />
          <StatusItem
            label="Last Processed Week"
            value={formatWeekLabel(lastProcessedWeek)}
          />
          <StatusItem
            label="Live Activity Events"
            value={activityCount}
          />
        </div>
      </div>

      <div className="sd-card">
        <h3 className="sd-heading sd-heading--sm">
          Late Join Eligibility
        </h3>

        {lateJoinLoading && (
          <p className="sd-text sd-text--muted">
            Loading late join members...
          </p>
        )}

        {!lateJoinLoading &&
          lateJoinReport.rows.length ===
            0 && (
            <p className="sd-text sd-text--muted">
              No late join members found
              in Weekly Pick leagues.
            </p>
          )}

        {!lateJoinLoading &&
          lateJoinReport.rows.length >
            0 && (
            <div className="sd-table-wrap">
              <table className="sd-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>League</th>
                    <th>Joined Week</th>
                    <th>Eligible</th>
                    <th>Current Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lateJoinReport.rows.map(
                    (row) => (
                      <tr
                        key={`${row.leagueId}-${row.memberId}`}
                      >
                        <td>
                          {row.memberName}
                        </td>
                        <td>
                          {row.leagueName ||
                            row.leagueId}
                        </td>
                        <td>
                          Week{" "}
                          {row.joinedWeek}
                        </td>
                        <td>
                          {row.eligible
                            ? "Yes"
                            : "No"}
                        </td>
                        <td>
                          {row.currentStatus}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </div>
  );
}
