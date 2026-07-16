import {
  getRosterPickOverrideLabel,
} from "../utils/systemMode";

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
  armyNavyLocked,
  rosterPickOverride = "auto",
  lastImportWeek,
  lastProcessedWeek,
  activityCount,
}) {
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
  );
}
