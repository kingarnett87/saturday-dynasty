import { isBetaMode } from "./systemMode";

export const SEASON_CONFIG = {
  beta: {
    season: 2025,
    minWeek: 0,
    maxWeek: 14,
    armyNavyWeek: 14,
    label: "2025 Beta",
  },
  live: {
    season: 2026,
    minWeek: 0,
    maxWeek: 13,
    armyNavyWeek: 13,
    label: "2026 Live",
  },
};

/** CFBD schedule year for dashboard upcoming games (always 2026). */
export const UPCOMING_GAMES_SEASON =
  SEASON_CONFIG.live.season;

export function getSeasonConfig(
  mode = "beta"
) {
  return isBetaMode(mode)
    ? SEASON_CONFIG.beta
    : SEASON_CONFIG.live;
}

export function getSeasonYear(
  mode = "beta"
) {
  return getSeasonConfig(mode).season;
}

export function getMinWeek(
  mode = "beta"
) {
  return getSeasonConfig(mode).minWeek;
}

export function getMaxWeek(
  mode = "beta"
) {
  return getSeasonConfig(mode).maxWeek;
}

export function getArmyNavyWeek(
  mode = "beta"
) {
  return getSeasonConfig(mode)
    .armyNavyWeek;
}

export function isArmyNavyWeek(
  week,
  mode = "beta"
) {
  return (
    Number(week) ===
    getArmyNavyWeek(mode)
  );
}

export function isValidSeasonWeek(
  week,
  mode = "beta"
) {
  const numericWeek =
    Number(week);

  if (
    !Number.isFinite(numericWeek)
  ) {
    return false;
  }

  const { minWeek, maxWeek } =
    getSeasonConfig(mode);

  return (
    Number.isInteger(
      numericWeek
    ) &&
    numericWeek >= minWeek &&
    numericWeek <= maxWeek
  );
}

export function clampSeasonWeek(
  week,
  mode = "beta"
) {
  const { minWeek, maxWeek } =
    getSeasonConfig(mode);
  const numericWeek = Number(
    week
  );

  if (
    !Number.isFinite(numericWeek)
  ) {
    return minWeek;
  }

  return Math.min(
    maxWeek,
    Math.max(
      minWeek,
      Math.trunc(numericWeek)
    )
  );
}

export function getSeasonWeekRangeLabel(
  mode = "beta"
) {
  const config =
    getSeasonConfig(mode);

  return `Weeks ${config.minWeek}-${config.maxWeek}`;
}
