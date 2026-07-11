import {
  useEffect,
  useState
} from "react";

import {
  doc,
  onSnapshot
} from "firebase/firestore";

import { db } from "../firebase";
import {
  DEFAULT_SYSTEM_SETTINGS,
  isBetaMode,
} from "../utils/systemMode";

export {
  DEFAULT_SYSTEM_SETTINGS,
  isBetaMode,
};

export function useSystemMode() {
  const [settings, setSettings] =
    useState(
      DEFAULT_SYSTEM_SETTINGS
    );

  const [loading, setLoading] =
    useState(true);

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
          if (snapshot.exists()) {
            setSettings({
              ...DEFAULT_SYSTEM_SETTINGS,
              ...snapshot.data(),
            });
          } else {
            setSettings(
              DEFAULT_SYSTEM_SETTINGS
            );
          }

          setLoading(false);
        },
        (error) => {
          console.error(error);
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
      settings.currentWeek ??
      DEFAULT_SYSTEM_SETTINGS.currentWeek,
    armyNavyLocked:
      settings.armyNavyLocked ??
      DEFAULT_SYSTEM_SETTINGS.armyNavyLocked,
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
