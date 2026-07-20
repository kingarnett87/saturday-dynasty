import {
  useEffect,
  useState
} from "react";

import { useSystemMode } from "../hooks/useSystemMode";
import { auth } from "../firebase";
import { isAdminUser } from "../utils/admin";
import {
  formatCountdown,
  formatETDateTime,
  getRosterCountdown,
  isArmyNavyLocked,
  getSeasonKickoffDate,
  getAutoScoreScheduleLabel,
} from "../utils/rosterWindows";

export default function RosterLockStatus() {
  const {
    isBetaMode,
    loading,
    mode,
    currentWeek,
    armyNavyLocked:
      armyNavyLockedSetting,
    rosterPickOverride:
      rosterPickOverrideSetting,
  } = useSystemMode();

  const rosterOptions = {
    mode,
    currentWeek,
    rosterPickOverride:
      rosterPickOverrideSetting,
  };

  const [rosterCountdown,
    setRosterCountdown] =
    useState(() =>
      getRosterCountdown(
        new Date(),
        rosterOptions
      )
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
        getRosterCountdown(
          new Date(),
          rosterOptions
        )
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
    currentWeek,
    armyNavyLockedSetting,
    rosterPickOverrideSetting,
  ]);

  if (loading || isBetaMode) {
    return null;
  }

  if (isAdminUser(auth.currentUser)) {
    return null;
  }

  return (
    <div className="sd-card">
      <h3 className="sd-heading sd-heading--sm">
        🔒 Team Lock Status
      </h3>

      <p className="sd-text">
        <strong>All Users&apos; Picks:</strong>{" "}
        <span
          className={
            rosterCountdown.isOpen
              ? "sd-movement sd-movement--up"
              : "sd-movement sd-movement--down"
          }
        >
          {rosterCountdown.statusText}
        </span>
      </p>

      <p className="sd-text sd-text--muted sd-text--sm">
        {rosterCountdown.windowText}
      </p>

      <p className="sd-text">
        <strong>{rosterCountdown.label}:</strong>{" "}
        {formatCountdown(rosterCountdown.remainingMs)}
      </p>

      {rosterCountdown.targetDate ? (
        <p className="sd-text sd-text--muted sd-text--sm">
          {rosterCountdown.isOpen ? "Lock" : "Unlock"} at{" "}
          {formatETDateTime(rosterCountdown.targetDate)}
        </p>
      ) : null}

      <p className="sd-text sd-text--muted sd-text--sm">
        Live scores auto-run every 5
        minutes during the live scoring
        window (
        {getAutoScoreScheduleLabel(
          mode,
          currentWeek
        )}
        ).
      </p>

      <p className="sd-text">
        <strong>Army/Navy Tiebreaker:</strong>{" "}
        <span
          className={
            armyNavyLocked
              ? "sd-movement sd-movement--down"
              : "sd-movement sd-movement--up"
          }
        >
          {armyNavyLocked
            ? "Locked for season"
            : "Editable until season kickoff"}
        </span>
      </p>

      <p className="sd-text sd-text--muted sd-text--sm">
        Army–Navy tiebreaker editable until{" "}
        {formatETDateTime(getSeasonKickoffDate())}
      </p>
    </div>
  );
}
