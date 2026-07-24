import { clampSeasonWeek } from "./seasonConfig";
import { APP_CONFIG } from "../config/appConfig";

export const DEFAULT_SYSTEM_SETTINGS =
  {
    mode: APP_CONFIG.BETA_MODE
      ? "beta"
      : "live",
    currentWeek: 1,
    armyNavyLocked: false,
    rosterPickOverride: "auto",
    lastImportWeek: null,
    lastProcessedWeek: null,
  };

let cachedSystemMode =
  DEFAULT_SYSTEM_SETTINGS.mode;

export function getCachedSystemMode() {
  return cachedSystemMode;
}

export function setCachedSystemMode(mode) {
  if (mode === "beta" || mode === "live") {
    cachedSystemMode = mode;
  }
}

export function isBetaMode(mode) {
  return mode === "beta";
}

export function isLiveMode(mode) {
  return !isBetaMode(mode);
}

export const BETA_MODE_NOTICE =
  "Beta mode is active. Official Full Season Pick 2026 onboarding is turned off. All platform features are available for testing.";

export const LIVE_MODE_ONBOARDING_NOTICE =
  "Live mode is active. Official Full Season Pick 2026 onboarding is required before users can access the platform.";

export function shouldEnforceOnboarding(
  mode = DEFAULT_SYSTEM_SETTINGS.mode
) {
  return isLiveMode(mode);
}

export function shouldSkipOnboarding(
  mode = DEFAULT_SYSTEM_SETTINGS.mode
) {
  return isBetaMode(mode);
}

export function parseCurrentWeek(
  value,
  fallback = 1,
  mode = null
) {
  const week = Number(value);

  if (!Number.isFinite(week)) {
    return fallback;
  }

  if (mode) {
    return clampSeasonWeek(
      week,
      mode
    );
  }

  if (
    Number.isInteger(week) &&
    week >= 0
  ) {
    return week;
  }

  return fallback;
}

export function parseArmyNavyLocked(
  value
) {
  return (
    value === true ||
    value === "true"
  );
}

export function parseRosterPickOverride(
  value,
  fallback = "auto"
) {
  if (
    value === "locked" ||
    value === "unlocked" ||
    value === "auto"
  ) {
    return value;
  }

  return fallback;
}

export function getRosterPickOverrideLabel(
  override = "auto"
) {
  if (override === "locked") {
    return "🔒 All Picks Locked (Admin)";
  }

  if (override === "unlocked") {
    return "🟢 All Picks Unlocked (Admin)";
  }

  return "⏱ On Schedule";
}
