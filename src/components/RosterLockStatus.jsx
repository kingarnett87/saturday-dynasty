import {
  useEffect,
  useState
} from "react";

import { useSystemMode } from "../hooks/useSystemMode";
import {
  formatCountdown,
  formatETDateTime,
  getRosterCountdown,
  isArmyNavyLocked,
  getSeasonKickoffDate,
} from "../utils/rosterWindows";

export default function RosterLockStatus() {
  const {
    isBetaMode,
    loading,
    mode,
    armyNavyLocked:
      armyNavyLockedSetting,
  } = useSystemMode();

  const [rosterCountdown,
    setRosterCountdown] =
    useState(() =>
      getRosterCountdown()
    );

  const [armyNavyLocked,
    setArmyNavyLocked] =
    useState(false);

  useEffect(() => {
    if (loading || isBetaMode) {
      return undefined;
    }

    const update = () => {
      setRosterCountdown(
        getRosterCountdown()
      );
      setArmyNavyLocked(
        isArmyNavyLocked(
          new Date(),
          mode,
          armyNavyLockedSetting
        )
      );
    };

    update();

    const timer = setInterval(
      update,
      1000
    );

    return () =>
      clearInterval(timer);
  }, [
    loading,
    isBetaMode,
    mode,
    armyNavyLockedSetting,
  ]);

  if (loading || isBetaMode) {
    return null;
  }

  return (
    <div
      style={{
        border:
          "1px solid #ccc",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "20px",
        textAlign: "left",
      }}
    >
      <h3
        style={{
          marginTop: 0,
          textAlign: "center",
        }}
      >
        🔒 Roster Lock Status
      </h3>

      <p
        style={{
          margin: "0 0 8px",
        }}
      >
        <strong>
          Weekly Teams:
        </strong>{" "}
        <span
          style={{
            color: rosterCountdown.isOpen
              ? "green"
              : "crimson",
            fontWeight: "bold",
          }}
        >
          {rosterCountdown.statusText}
        </span>
      </p>

      <p
        style={{
          margin: "0 0 8px",
        }}
      >
        {
          rosterCountdown.windowText
        }
      </p>

      <p
        style={{
          margin: "0 0 8px",
        }}
      >
        <strong>
          {rosterCountdown.label}:
        </strong>{" "}
        {formatCountdown(
          rosterCountdown.remainingMs
        )}
      </p>

      <p
        style={{
          margin: "0 0 16px",
          fontSize: "0.9rem",
          color: "#555",
        }}
      >
        {rosterCountdown.isOpen
          ? "Lock"
          : "Unlock"}{" "}
        at{" "}
        {formatETDateTime(
          rosterCountdown.targetDate
        )}
      </p>

      <p
        style={{
          margin: "0 0 8px",
        }}
      >
        <strong>
          Army/Navy Tiebreaker:
        </strong>{" "}
        <span
          style={{
            color: armyNavyLocked
              ? "crimson"
              : "green",
            fontWeight: "bold",
          }}
        >
          {armyNavyLocked
            ? "Locked for season"
            : "Editable until season kickoff"}
        </span>
      </p>

      <p
        style={{
          margin: 0,
          fontSize: "0.9rem",
          color: "#555",
        }}
      >
        Season kickoff:{" "}
        {formatETDateTime(
          getSeasonKickoffDate()
        )}
      </p>
    </div>
  );
}
