import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  doc,
  onSnapshot
} from "firebase/firestore";

import { db } from "../firebase";
import {
  devLog,
} from "../utils/logger";
import {
  DEFAULT_SYSTEM_SETTINGS,
  isBetaMode,
  parseArmyNavyLocked,
  parseCurrentWeek,
  parseRosterPickOverride,
  setCachedSystemMode,
} from "../utils/systemMode";

export {
  DEFAULT_SYSTEM_SETTINGS,
  isBetaMode,
};

const systemSettingsSubscribers =
  new Set();

export function applySystemSettingsPatch(
  patch
) {
  systemSettingsSubscribers.forEach(
    (notify) => notify(patch)
  );
}

function mergeSystemSettings(
  snapshotData
) {
  const armyNavyLocked =
    parseArmyNavyLocked(
      snapshotData.armyNavyLocked
    );

  const rosterPickOverride =
    parseRosterPickOverride(
      snapshotData.rosterPickOverride,
      DEFAULT_SYSTEM_SETTINGS.rosterPickOverride
    );

  const currentWeek =
    parseCurrentWeek(
      snapshotData.currentWeek,
      DEFAULT_SYSTEM_SETTINGS.currentWeek
    );

  return {
    ...DEFAULT_SYSTEM_SETTINGS,
    ...snapshotData,
    currentWeek,
    armyNavyLocked,
    rosterPickOverride,
  };
}

function applyMergedSettings(
  merged
) {
  setCachedSystemMode(
    merged.mode ||
      DEFAULT_SYSTEM_SETTINGS.mode
  );

  return merged;
}

export function useSystemMode() {
  const [settings, setSettings] =
    useState(
      DEFAULT_SYSTEM_SETTINGS
    );

  const [
    rawFirestoreArmyNavyLocked,
    setRawFirestoreArmyNavyLocked,
  ] = useState(undefined);

  const [loading, setLoading] =
    useState(true);

  const prevArmyNavyLockedRef =
    useRef(null);

  const prevCurrentWeekRef =
    useRef(null);

  useEffect(() => {
    const notify = (patch) => {
      setSettings((prev) => {
        const merged =
          applyMergedSettings(
            mergeSystemSettings({
              ...prev,
              ...patch,
            })
          );

        return merged;
      });

      if (
        patch.armyNavyLocked !==
        undefined
      ) {
        setRawFirestoreArmyNavyLocked(
          patch.armyNavyLocked
        );
      }
    };

    systemSettingsSubscribers.add(
      notify
    );

    return () => {
      systemSettingsSubscribers.delete(
        notify
      );
    };
  }, []);

  useEffect(() => {
    const systemRef = doc(
      db,
      "settings",
      "system"
    );

    const unsubscribe =
      onSnapshot(
        systemRef,
        (snapshot) => {
          const snapshotData =
            snapshot.exists()
              ? snapshot.data()
              : {};

          const merged =
            applyMergedSettings(
              mergeSystemSettings(
                snapshotData
              )
            );

          const rawValue =
            snapshotData.armyNavyLocked;

          devLog(
            "[useSystemMode] snapshot received",
            {
              exists:
                snapshot.exists(),
              fromCache:
                snapshot.metadata
                  .fromCache,
              hasPendingWrites:
                snapshot.metadata
                  .hasPendingWrites,
              rawFirestoreData:
                snapshotData,
            }
          );

          devLog(
            "[useSystemMode] armyNavyLocked value",
            {
              raw: rawValue,
              parsed:
                merged.armyNavyLocked,
            }
          );

          setRawFirestoreArmyNavyLocked(
            rawValue
          );

          const previousValue =
            prevArmyNavyLockedRef.current;

          const newValue =
            merged.armyNavyLocked;

          if (
            previousValue !==
            newValue
          ) {
            prevArmyNavyLockedRef.current =
              newValue;
          }

          const previousWeek =
            prevCurrentWeekRef.current;

          const newWeek =
            merged.currentWeek;

          if (
            previousWeek !== newWeek
          ) {
            devLog(
              "[useSystemMode] currentWeek listener update",
              {
                previousWeek,
                newWeek,
                rawFirestoreValue:
                  snapshotData.currentWeek,
              }
            );

            prevCurrentWeekRef.current =
              newWeek;
          }

          setSettings(merged);
          setLoading(false);
        },
        (error) => {
          console.error(
            "[useSystemMode] settings/system listener error",
            {
              code: error?.code,
              message:
                error?.message,
            }
          );
          setLoading(false);
        }
      );

    return unsubscribe;
  }, []);

  const mode =
    settings.mode ||
    DEFAULT_SYSTEM_SETTINGS.mode;

  return {
    mode,
    currentWeek:
      settings.currentWeek,
    armyNavyLocked:
      settings.armyNavyLocked,
    rosterPickOverride:
      settings.rosterPickOverride,
    rawFirestoreArmyNavyLocked,
    lastImportWeek:
      settings.lastImportWeek ??
      DEFAULT_SYSTEM_SETTINGS.lastImportWeek,
    lastProcessedWeek:
      settings.lastProcessedWeek ??
      DEFAULT_SYSTEM_SETTINGS.lastProcessedWeek,
    isBetaMode:
      isBetaMode(mode),
    isLiveMode:
      !isBetaMode(mode),
    loading,
  };
}
