import {
  getSeasonYear as getModeSeasonYear,
} from "./seasonConfig";

const DEFAULT_SEASON_YEAR = 2025;

export function getCurrentSeason(
  mode = "beta"
) {
  const envValue =
    import.meta.env
      .VITE_CURRENT_SEASON;

  if (
    envValue !== undefined &&
    envValue !== null &&
    envValue !== ""
  ) {
    const parsed = Number(
      envValue
    );

    if (
      !Number.isNaN(parsed)
    ) {
      return parsed;
    }
  }

  return (
    getModeSeasonYear(mode) ||
    DEFAULT_SEASON_YEAR ||
    new Date().getFullYear()
  );
}

export const CURRENT_SEASON =
  getCurrentSeason();
