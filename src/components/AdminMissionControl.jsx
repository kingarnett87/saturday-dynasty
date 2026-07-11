function formatWeekLabel(week) {
  if (
    week == null ||
    week === ""
  ) {
    return "—";
  }

  return `Week ${week}`;
}

function StatusItem({
  label,
  value,
}) {
  return (
    <div
      style={{
        padding: "12px",
        background: "#fafafa",
        borderRadius: "8px",
        border:
          "1px solid #eee",
      }}
    >
      <p
        style={{
          margin: "0 0 6px",
          fontSize: "0.8rem",
          color: "#666",
          textTransform:
            "uppercase",
          letterSpacing:
            "0.04em",
        }}
      >
        {label}
      </p>

      <p
        style={{
          margin: 0,
          fontWeight: "bold",
          fontSize: "1rem",
        }}
      >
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
  lastImportWeek,
  lastProcessedWeek,
  activityCount,
}) {
  if (loading) {
    return (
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
        <h2
          style={{
            marginTop: 0,
          }}
        >
          🛰️ System Status
        </h2>

        <p
          style={{
            margin: 0,
            color: "#666",
          }}
        >
          Loading mission
          control...
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        border:
          "1px solid #ccc",
        borderRadius:
          "12px",
        padding: "20px",
        marginBottom:
          "20px",
        background:
          "#f8fbff",
      }}
    >
      <h2
        style={{
          marginTop: 0,
          marginBottom:
            "16px",
        }}
      >
        🛰️ System Status
      </h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(180px,1fr))",
          gap: "12px",
        }}
      >
        <StatusItem
          label="Current Mode"
          value={
            mode === "beta"
              ? "Beta"
              : "Live"
          }
        />

        <StatusItem
          label="Current Week"
          value={formatWeekLabel(
            currentWeek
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
          label="Army/Navy Status"
          value={
            armyNavyLocked
              ? "🔒 Locked"
              : "🟢 Editable"
          }
        />

        <StatusItem
          label="Last Import Week"
          value={formatWeekLabel(
            lastImportWeek
          )}
        />

        <StatusItem
          label="Last Processed Week"
          value={formatWeekLabel(
            lastProcessedWeek
          )}
        />

        <StatusItem
          label="Total League Activities"
          value={activityCount}
        />
      </div>
    </div>
  );
}
