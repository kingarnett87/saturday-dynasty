export const DEFAULT_SYSTEM_SETTINGS =
  {
    mode: "beta",
    currentWeek: 1,
    armyNavyLocked: false,
    lastImportWeek: null,
    lastProcessedWeek: null,
  };

export function isBetaMode(mode) {
  return mode === "beta";
}

export function isLiveMode(mode) {
  return !isBetaMode(mode);
}
