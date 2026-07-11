export const LEAGUE_TYPE_STANDARD =
  "standard";

export const LEAGUE_TYPE_SEASON_LONG =
  "season-long";

export function isSeasonLongLeague(
  league
) {
  return (
    league?.leagueType ===
    LEAGUE_TYPE_SEASON_LONG
  );
}

export function isPaidEntryLeague(
  league
) {
  return (
    league?.entryType ===
      "Paid" ||
    league?.leagueType === "Paid"
  );
}

export function getLeagueFormat(
  league
) {
  if (
    league?.leagueType ===
    LEAGUE_TYPE_SEASON_LONG
  ) {
    return LEAGUE_TYPE_SEASON_LONG;
  }

  if (
    league?.leagueType ===
    LEAGUE_TYPE_STANDARD
  ) {
    return LEAGUE_TYPE_STANDARD;
  }

  return LEAGUE_TYPE_STANDARD;
}

export function hasCompleteTeamPicks(
  picks
) {
  return (
    picks?.secTeam &&
    picks?.bigTenTeam &&
    picks?.accTeam &&
    picks?.big12Team &&
    picks?.g5Team
  );
}
