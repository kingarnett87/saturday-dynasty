const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");

initializeApp();

const cfbdApiKey = defineSecret("CFBD_API_KEY");

const ADMIN_EMAIL = "kingarnett87@gmail.com";

const CFBD_BASE_URL =
  "https://api.collegefootballdata.com";

const MAX_TEAM_SCORE = 4;

const LINE_PROVIDER_PRIORITY = [
  "consensus",
  "Bovada",
  "DraftKings",
  "ESPN Bet",
];

const RANKING_POLL_PRIORITY = [
  "AP Top 25",
  "AP Poll",
  "Coaches Poll",
  "CFP",
];

const APP_TEAM_NAMES = new Set([
  "Alabama",
  "Arkansas",
  "Auburn",
  "Florida",
  "Georgia",
  "Kentucky",
  "LSU",
  "Mississippi State",
  "Missouri",
  "Oklahoma",
  "Ole Miss",
  "South Carolina",
  "Tennessee",
  "Texas",
  "Texas A&M",
  "Vanderbilt",
  "Illinois",
  "Indiana",
  "Iowa",
  "Maryland",
  "Michigan",
  "Michigan State",
  "Minnesota",
  "Nebraska",
  "Northwestern",
  "Ohio State",
  "Oregon",
  "Penn State",
  "Purdue",
  "Rutgers",
  "UCLA",
  "USC",
  "Washington",
  "Wisconsin",
  "Boston College",
  "California",
  "Clemson",
  "Duke",
  "Florida State",
  "Georgia Tech",
  "Louisville",
  "Miami",
  "NC State",
  "North Carolina",
  "Pittsburgh",
  "SMU",
  "Stanford",
  "Syracuse",
  "Virginia",
  "Virginia Tech",
  "Wake Forest",
  "Arizona",
  "Arizona State",
  "Baylor",
  "BYU",
  "Cincinnati",
  "Colorado",
  "Houston",
  "Iowa State",
  "Kansas",
  "Kansas State",
  "Oklahoma State",
  "TCU",
  "Texas Tech",
  "UCF",
  "Utah",
  "West Virginia",
  "Air Force",
  "Akron",
  "App State",
  "Arkansas State",
  "Ball State",
  "Boise State",
  "Bowling Green",
  "Buffalo",
  "Charlotte",
  "Coastal Carolina",
  "Colorado State",
  "East Carolina",
  "Eastern Michigan",
  "FAU",
  "Fresno State",
  "Georgia Southern",
  "Georgia State",
  "Hawaii",
  "James Madison",
  "Jacksonville State",
  "Kent State",
  "Liberty",
  "Louisiana",
  "Louisiana Tech",
  "Marshall",
  "Memphis",
  "Miami (OH)",
  "Middle Tennessee",
  "Navy",
  "New Mexico",
  "New Mexico State",
  "North Texas",
  "Northern Illinois",
  "Ohio",
  "Old Dominion",
  "Rice",
  "Sam Houston",
  "San Diego State",
  "San Jose State",
  "South Alabama",
  "Southern Miss",
  "Temple",
  "Texas State",
  "Toledo",
  "Troy",
  "Tulane",
  "Tulsa",
  "UAB",
  "ULM",
  "UNLV",
  "UTEP",
  "UTSA",
  "Western Kentucky",
  "Western Michigan",
  "Wyoming",
  "Army",
  "UConn",
  "UMass",
]);

const CFBD_TEAM_ALIASES = {
  "Appalachian State": "App State",
  "Florida Atlantic": "FAU",
  "Louisiana Monroe": "ULM",
  "UL Monroe": "ULM",
  "Massachusetts": "UMass",
  "Connecticut": "UConn",
  "Southern Mississippi": "Southern Miss",
  "Hawai'i": "Hawaii",
  "Sam Houston State": "Sam Houston",
  "San José State": "San Jose State",
  "Louisiana-Lafayette": "Louisiana",
  "Middle Tennessee State": "Middle Tennessee",
};

function normalizeTeamName(sourceTeam) {
  if (!sourceTeam) {
    return null;
  }

  if (APP_TEAM_NAMES.has(sourceTeam)) {
    return sourceTeam;
  }

  const alias = CFBD_TEAM_ALIASES[sourceTeam];
  if (alias && APP_TEAM_NAMES.has(alias)) {
    return alias;
  }

  return null;
}

function parseYearWeek(data) {
  const year = Number(data?.year);
  const week = Number(data?.week);

  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new HttpsError(
      "invalid-argument",
      "A valid year is required."
    );
  }

  if (!Number.isInteger(week) || week < 1 || week > 20) {
    throw new HttpsError(
      "invalid-argument",
      "A valid week between 1 and 20 is required."
    );
  }

  return { year, week };
}

function requireAdmin(request) {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Authentication is required."
    );
  }

  if (request.auth.token.email !== ADMIN_EMAIL) {
    throw new HttpsError(
      "permission-denied",
      "Admin access is required."
    );
  }
}

async function fetchCfbd(path, params, apiKey) {
  const url = new URL(`${CFBD_BASE_URL}${path}`);

  for (const [key, value] of Object.entries(params)) {
    if (value != null) {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    throw new HttpsError(
      "internal",
      `CollegeFootballData API error (${path}): ${response.status} ${response.statusText}`
    );
  }

  return response.json();
}

function fetchGames(year, week, apiKey) {
  return fetchCfbd(
    "/games",
    {
      year,
      week,
      seasonType: "regular",
    },
    apiKey
  );
}

function fetchRankings(year, week, apiKey) {
  return fetchCfbd(
    "/rankings",
    {
      year,
      week,
      seasonType: "regular",
    },
    apiKey
  );
}

function fetchLines(year, week, apiKey) {
  return fetchCfbd(
    "/lines",
    {
      year,
      week,
      seasonType: "regular",
    },
    apiKey
  );
}

async function fetchLinesByGameIdOptional(
  year,
  week,
  apiKey
) {
  try {
    const lineGames =
      await fetchLines(
        year,
        week,
        apiKey
      );

    return buildLinesByGameId(
      lineGames
    );
  } catch (error) {
    console.warn(
      "fetchLines failed, continuing without Vegas lines:",
      error.message
    );

    return new Map();
  }
}

function pickHomeSpread(lines) {
  if (!Array.isArray(lines) || lines.length === 0) {
    return null;
  }

  for (const provider of LINE_PROVIDER_PRIORITY) {
    const line = lines.find(
      (entry) =>
        entry.provider?.toLowerCase() ===
        provider.toLowerCase()
    );

    if (line?.spread != null) {
      return Number(line.spread);
    }
  }

  const fallback = lines.find(
    (entry) => entry.spread != null
  );

  return fallback ? Number(fallback.spread) : null;
}

function buildLinesByGameId(lineGames) {
  const linesByGameId = new Map();

  for (const lineGame of lineGames) {
    const homeSpread = pickHomeSpread(
      lineGame.lines
    );

    if (homeSpread != null) {
      linesByGameId.set(
        lineGame.id,
        homeSpread
      );
    }
  }

  return linesByGameId;
}

function buildRankedSchools(pollWeeks, week) {
  const rankedSchools = new Set();

  const weekEntry =
    pollWeeks.find(
      (entry) => entry.week === week
    ) ?? pollWeeks[0];

  if (!weekEntry?.polls?.length) {
    return rankedSchools;
  }

  let selectedPoll = null;

  for (const pollName of RANKING_POLL_PRIORITY) {
    selectedPoll = weekEntry.polls.find(
      (poll) => poll.poll === pollName
    );

    if (selectedPoll) {
      break;
    }
  }

  selectedPoll =
    selectedPoll ?? weekEntry.polls[0];

  for (const rank of selectedPoll.ranks ?? []) {
    if (rank.school) {
      rankedSchools.add(rank.school);
    }
  }

  return rankedSchools;
}

function calculateDynastyScore({
  won,
  opponentRanked,
  coveredSpread,
  upsetLoss,
}) {
  const breakdown = {
    win: won,
    rankedWin:
      won && opponentRanked,
    coveredSpread,
    upsetLoss,
  };

  let points = 0;

  if (breakdown.win) {
    points += 1;
  }

  if (breakdown.rankedWin) {
    points += 2;
  }

  if (breakdown.coveredSpread) {
    points += 1;
  }

  if (breakdown.upsetLoss) {
    points -= 3;
  }

  points = Math.min(
    points,
    MAX_TEAM_SCORE
  );

  return { points, breakdown };
}

function scoreTeamInGame({
  cfbdTeam,
  teamPoints,
  opponentPoints,
  opponentCfbdTeam,
  teamSpread,
  rankedSchools,
  week,
}) {
  const team = normalizeTeamName(
    cfbdTeam
  );

  if (!team) {
    return {
      skipped: {
        sourceTeam: cfbdTeam,
        reason:
          "No matching Saturday Dynasty team name",
      },
    };
  }

  const margin =
    Number(teamPoints) -
    Number(opponentPoints);
  const won = margin > 0;

  const opponentRanked =
    rankedSchools.has(
      opponentCfbdTeam
    );

  const coveredSpread =
    teamSpread != null &&
    margin + teamSpread > 0;

  const upsetLoss =
    margin < 0 &&
    teamSpread != null &&
    teamSpread <= -10;

  const { points, breakdown } =
    calculateDynastyScore({
      won,
      opponentRanked,
      coveredSpread,
      upsetLoss,
    });

  const opponent =
    normalizeTeamName(
      opponentCfbdTeam
    ) || opponentCfbdTeam;

  return {
    result: {
      team,
      week,
      points,
      breakdown,
      opponent,
      teamScore:
        Number(teamPoints),
      opponentScore:
        Number(opponentPoints),
    },
  };
}

function buildDynastyResults(
  games,
  linesByGameId,
  rankedSchools,
  week
) {
  const results = [];
  const skipped = [];

  for (const game of games) {
    if (!game.completed) {
      continue;
    }

    if (
      game.homePoints == null ||
      game.awayPoints == null
    ) {
      continue;
    }

    const homeSpread =
      linesByGameId.get(game.id) ??
      null;

    const homeOutcome = scoreTeamInGame({
      cfbdTeam: game.homeTeam,
      teamPoints: game.homePoints,
      opponentPoints:
        game.awayPoints,
      opponentCfbdTeam:
        game.awayTeam,
      teamSpread: homeSpread,
      rankedSchools,
      week,
    });

    if (homeOutcome.result) {
      results.push(
        homeOutcome.result
      );
    } else if (homeOutcome.skipped) {
      skipped.push(
        homeOutcome.skipped
      );
    }

    const awayOutcome = scoreTeamInGame({
      cfbdTeam: game.awayTeam,
      teamPoints: game.awayPoints,
      opponentPoints:
        game.homePoints,
      opponentCfbdTeam:
        game.homeTeam,
      teamSpread:
        homeSpread == null
          ? null
          : -homeSpread,
      rankedSchools,
      week,
    });

    if (awayOutcome.result) {
      results.push(
        awayOutcome.result
      );
    } else if (awayOutcome.skipped) {
      skipped.push(
        awayOutcome.skipped
      );
    }
  }

  results.sort((a, b) =>
    a.team.localeCompare(b.team)
  );

  return { results, skipped };
}

exports.importWeekResults = onCall(
  {
    secrets: [cfbdApiKey],
  },
  async (request) => {
    requireAdmin(request);

    const { year, week } = parseYearWeek(
      request.data
    );

    const apiKey =
      cfbdApiKey.value() ||
      process.env.CFBD_API_KEY;

    if (!apiKey) {
      throw new HttpsError(
        "failed-precondition",
        "CFBD_API_KEY is not configured."
      );
    }

    const [games, pollWeeks, linesByGameId] =
      await Promise.all([
        fetchGames(year, week, apiKey),
        fetchRankings(
          year,
          week,
          apiKey
        ),
        fetchLinesByGameIdOptional(
          year,
          week,
          apiKey
        ),
      ]);

    const rankedSchools =
      buildRankedSchools(
        pollWeeks,
        week
      );

    const { results, skipped } =
      buildDynastyResults(
        games,
        linesByGameId,
        rankedSchools,
        week
      );

    console.log(
      "importWeekResults:",
      {
        year,
        week,
        importedTeams:
          results.length,
        skippedTeams:
          skipped.length,
        rankedTeamCount:
          rankedSchools.size,
        linesAvailable:
          linesByGameId.size > 0,
        linesGameCount:
          linesByGameId.size,
      }
    );

    return {
      year,
      week,
      seasonType: "regular",
      resultCount: results.length,
      rankedTeamCount:
        rankedSchools.size,
      linesAvailable:
        linesByGameId.size > 0,
      results,
      skipped,
    };
  }
);
