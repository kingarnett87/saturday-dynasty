// Mirrors CFBD → app aliases in functions/index.js
const CFBD_TEAM_ALIASES = {
  "Appalachian State": "App State",
  "Florida Atlantic": "FAU",
  "Louisiana Monroe": "ULM",
  "UL Monroe": "ULM",
  Massachusetts: "UMass",
  Connecticut: "UConn",
  "Southern Mississippi": "Southern Miss",
  "Hawai'i": "Hawaii",
  "Sam Houston State": "Sam Houston",
  "San José State": "San Jose State",
  "Louisiana-Lafayette": "Louisiana",
  "Middle Tennessee State": "Middle Tennessee",
};

export function canonicalTeamName(
  name
) {
  if (
    name === null ||
    name === undefined
  ) {
    return null;
  }

  const trimmed = String(name).trim();

  if (!trimmed) {
    return null;
  }

  return (
    CFBD_TEAM_ALIASES[trimmed] ??
    trimmed
  );
}

export function teamNamesMatch(
  pick,
  scoreTeam
) {
  const pickName =
    canonicalTeamName(pick);
  const scoreName =
    canonicalTeamName(
      scoreTeam
    );

  return (
    pickName !== null &&
    scoreName !== null &&
    pickName === scoreName
  );
}
