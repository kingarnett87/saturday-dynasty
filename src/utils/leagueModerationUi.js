import {
  LEAGUE_STATUS_ACTIVE,
  LEAGUE_STATUS_DELETED,
  LEAGUE_STATUS_SUSPENDED,
  getLeagueModerationStatus,
} from "./leagueModeration";

export function getLeagueStatusBadgeVariant(
  status
) {
  if (status === LEAGUE_STATUS_SUSPENDED) {
    return "orange";
  }

  if (status === LEAGUE_STATUS_DELETED) {
    return "red";
  }

  return "green";
}

export function getLeagueStatusBadgeLabel(
  status
) {
  if (status === LEAGUE_STATUS_SUSPENDED) {
    return "Suspended";
  }

  if (status === LEAGUE_STATUS_DELETED) {
    return "Deleted";
  }

  return "Active";
}

export function getLeagueStatusBadge(
  league
) {
  const status =
    getLeagueModerationStatus(
      league
    );

  return {
    status,
    variant: getLeagueStatusBadgeVariant(
      status
    ),
    label: getLeagueStatusBadgeLabel(
      status
    ),
  };
}
