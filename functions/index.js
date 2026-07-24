const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { defineSecret } = require("firebase-functions/params");
const { logger } = require("firebase-functions");
const TWILIO_ACCOUNT_SID = defineSecret("TWILIO_ACCOUNT_SID");
const TWILIO_AUTH_TOKEN = defineSecret("TWILIO_AUTH_TOKEN");
const TWILIO_PHONE_NUMBER = defineSecret("TWILIO_PHONE_NUMBER");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const {
  getFirestore,
  FieldValue,
} = require("firebase-admin/firestore");
const cors = require("cors");

initializeApp();

const firestore = getFirestore();
const {
  runLiveScoreAutomation,
} = require("./weekAutomation");
const {
  createSubscriptionCore,
  cancelSubscriptionCore,
  reactivateSubscriptionCore,
  updatePaymentMethodCore,
} = require("./squareBilling");
const {
  enforcePickLocksCore,
} = require("./pickLockAutomation");
const {
  sendLeagueInvitesCore,
} = require("./leagueInvites");
const {
  sendLeagueInviteSMSCore,
} = require("./twilioSms");
const {
  submitPaidOwnerApplicationCore,
  approveOwnerApplicationCore,
  rejectOwnerApplicationCore,
  submitPaidOwnerUpgradeCore,
  approveOwnerUpgradeCore,
  rejectOwnerUpgradeCore,
  requireAdminEmail,
} = require("./ownerApplicationBilling");

const cfbdApiKey = defineSecret("CFBD_API_KEY");
const squareAccessToken = defineSecret("SQUARE_ACCESS_TOKEN");
const squareLocationId = defineSecret("SQUARE_LOCATION_ID");
const squareWebhookSignatureKey = defineSecret("SQUARE_WEBHOOK_SIGNATURE_KEY");
const resendApiKey = defineSecret("RESEND_API_KEY");
const squarePlanBasic = defineSecret("SQUARE_PLAN_BASIC");
const squarePlanPremium = defineSecret("SQUARE_PLAN_PREMIUM");
const squarePlanPro = defineSecret("SQUARE_PLAN_PRO");
const squarePlanElite = defineSecret("SQUARE_PLAN_ELITE");
const squareEnvironment = defineSecret("SQUARE_ENVIRONMENT");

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

  if (!Number.isInteger(week) || week < 0 || week > 20) {
    throw new HttpsError(
      "invalid-argument",
      "A valid week between 0 and 20 is required."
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

  if (
    request.auth.token.email?.toLowerCase() !==
    ADMIN_EMAIL.toLowerCase()
  ) {
    throw new HttpsError(
      "permission-denied",
      "Admin access is required."
    );
  }
}

function requireSignedIn(request) {
  if (!request.auth?.uid) {
    throw new HttpsError(
      "unauthenticated",
      "Authentication is required."
    );
  }

  return request.auth.uid;
}

function withSquareSecrets(handler) {
  return async (request) => {
    process.env.SQUARE_ENVIRONMENT =
      squareEnvironment.value();
    process.env.SQUARE_ACCESS_TOKEN =
      squareAccessToken.value();
    process.env.SQUARE_LOCATION_ID =
      squareLocationId.value();
    process.env.RESEND_API_KEY =
      resendApiKey.value();
    process.env.SQUARE_PLAN_BASIC =
      squarePlanBasic.value();
    process.env.SQUARE_PLAN_PREMIUM =
      squarePlanPremium.value();
    process.env.SQUARE_PLAN_PRO =
      squarePlanPro.value();
    process.env.SQUARE_PLAN_ELITE =
      squarePlanElite.value();

    return handler(request);
  };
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

function selectPollWeekEntry(pollWeeks, week) {
  return (
    pollWeeks.find(
      (entry) => entry.week === week
    ) ?? pollWeeks[0]
  );
}

function selectPollFromWeekEntry(weekEntry) {
  if (!weekEntry?.polls?.length) {
    return null;
  }

  for (const pollName of RANKING_POLL_PRIORITY) {
    const selectedPoll = weekEntry.polls.find(
      (poll) => poll.poll === pollName
    );

    if (selectedPoll) {
      return selectedPoll;
    }
  }

  return weekEntry.polls[0];
}

function buildRankedSchools(pollWeeks, week) {
  const rankedSchools = new Set();
  const weekEntry = selectPollWeekEntry(
    pollWeeks,
    week
  );
  const selectedPoll =
    selectPollFromWeekEntry(weekEntry);

  for (const rank of selectedPoll?.ranks ?? []) {
    if (rank.school) {
      rankedSchools.add(rank.school);
    }
  }

  return rankedSchools;
}

function buildRankingsMap(pollWeeks, week) {
  const rankings = {};
  const weekEntry = selectPollWeekEntry(
    pollWeeks,
    week
  );
  const selectedPoll =
    selectPollFromWeekEntry(weekEntry);

  for (const rank of selectedPoll?.ranks ?? []) {
    if (!rank.school || rank.rank == null) {
      continue;
    }

    rankings[rank.school] = rank.rank;

    const appName = normalizeTeamName(
      rank.school
    );

    if (appName) {
      rankings[appName] = rank.rank;
    }
  }

  return rankings;
}

function fetchTeams(year, apiKey) {
  return fetchCfbd(
    "/teams",
    { year },
    apiKey
  );
}

function buildLogoMap(teams) {
  const logos = {};

  for (const team of teams ?? []) {
    const logo =
      team.logos?.[0] ?? null;

    if (!team.school || !logo) {
      continue;
    }

    logos[team.school] = logo;

    const appName = normalizeTeamName(
      team.school
    );

    if (appName) {
      logos[appName] = logo;
    }
  }

  return logos;
}

function shouldStoreUpcomingGame(
  game,
  rankedSchools
) {
  if (game.completed) {
    return false;
  }

  const homeRanked = rankedSchools.has(
    game.homeTeam
  );
  const awayRanked = rankedSchools.has(
    game.awayTeam
  );

  if (homeRanked || awayRanked) {
    return true;
  }

  const homeApp = normalizeTeamName(
    game.homeTeam
  );
  const awayApp = normalizeTeamName(
    game.awayTeam
  );

  return Boolean(homeApp || awayApp);
}

function buildUpcomingGamesPayload({
  games,
  linesByGameId,
  rankings,
  rankedSchools,
  logos,
  year,
  week,
}) {
  const upcomingGames = [];

  for (const game of games) {
    if (
      !shouldStoreUpcomingGame(
        game,
        rankedSchools
      )
    ) {
      continue;
    }

    const homeTeam =
      normalizeTeamName(
        game.homeTeam
      ) || game.homeTeam;
    const awayTeam =
      normalizeTeamName(
        game.awayTeam
      ) || game.awayTeam;

    const homeRank =
      rankings[game.homeTeam] ??
      rankings[homeTeam] ??
      null;
    const awayRank =
      rankings[game.awayTeam] ??
      rankings[awayTeam] ??
      null;

    const hasRankedTeam =
      homeRank != null ||
      awayRank != null;
    const hasDynastyTeam =
      normalizeTeamName(
        game.homeTeam
      ) ||
      normalizeTeamName(
        game.awayTeam
      );

    if (!hasRankedTeam && !hasDynastyTeam) {
      continue;
    }

    upcomingGames.push({
      id: game.id,
      homeTeam,
      awayTeam,
      homeCfbd: game.homeTeam,
      awayCfbd: game.awayTeam,
      homeRank,
      awayRank,
      kickoff: game.startDate ?? null,
      spread:
        linesByGameId.get(game.id) ??
        null,
      homeLogo:
        logos[game.homeTeam] ??
        logos[homeTeam] ??
        null,
      awayLogo:
        logos[game.awayTeam] ??
        logos[awayTeam] ??
        null,
    });
  }

  upcomingGames.sort((a, b) => {
    const aBest = Math.min(
      a.homeRank ?? 99,
      a.awayRank ?? 99
    );
    const bBest = Math.min(
      b.homeRank ?? 99,
      b.awayRank ?? 99
    );

    if (aBest !== bBest) {
      return aBest - bBest;
    }

    return String(a.kickoff).localeCompare(
      String(b.kickoff)
    );
  });

  return {
    year,
    week,
    seasonType: "regular",
    updatedAt:
      FieldValue.serverTimestamp(),
    rankings,
    games: upcomingGames,
  };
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

function extractArmyNavyResult(games) {
  for (const game of games) {
    if (
      !game?.completed ||
      game.homePoints == null ||
      game.awayPoints == null
    ) {
      continue;
    }

    const homeTeam =
      normalizeTeamName(
        game.homeTeam
      );
    const awayTeam =
      normalizeTeamName(
        game.awayTeam
      );

    if (
      homeTeam === "Army" &&
      awayTeam === "Navy"
    ) {
      return {
        armyScore:
          Number(
            game.homePoints
          ),
        navyScore:
          Number(
            game.awayPoints
          ),
      };
    }

    if (
      homeTeam === "Navy" &&
      awayTeam === "Army"
    ) {
      return {
        armyScore:
          Number(
            game.awayPoints
          ),
        navyScore:
          Number(
            game.homePoints
          ),
      };
    }
  }

  return null;
}

async function importWeekResultsCore(
  year,
  week,
  apiKey
) {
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

  const armyNavyResult =
    extractArmyNavyResult(games);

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
    armyNavyResult,
  };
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

    const payload =
      await importWeekResultsCore(
        year,
        week,
        apiKey
      );

    console.log(
      "importWeekResults:",
      {
        year,
        week,
        importedTeams:
          payload.resultCount,
        skippedTeams:
          payload.skipped.length,
        rankedTeamCount:
          payload.rankedTeamCount,
        linesAvailable:
          payload.linesAvailable,
        armyNavyCaptured:
          payload.armyNavyResult !=
          null,
      }
    );

    return payload;
  }
);

async function refreshUpcomingGamesCore({
  year,
  week,
  apiKey,
}) {
  const [
    games,
    pollWeeks,
    linesByGameId,
    teams,
  ] = await Promise.all([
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
    fetchTeams(year, apiKey),
  ]);

  const rankedSchools =
    buildRankedSchools(
      pollWeeks,
      week
    );
  const rankings = buildRankingsMap(
    pollWeeks,
    week
  );
  const logos = buildLogoMap(teams);

  const payload = buildUpcomingGamesPayload({
    games,
    linesByGameId,
    rankings,
    rankedSchools,
    logos,
    year,
    week,
  });

  await firestore
    .doc("settings/upcomingGames")
    .set(payload, { merge: false });

  const result = {
    year,
    week,
    gameCount: payload.games.length,
    rankedTeamCount:
      rankedSchools.size,
    linesAvailable:
      linesByGameId.size > 0,
  };

  console.log(
    "refreshUpcomingGames:",
    result
  );

  return result;
}

exports.refreshUpcomingGames = onCall(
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

    return refreshUpcomingGamesCore({
      year,
      week,
      apiKey,
    });
  }
);

const PAID_OWNER_PLANS = new Set([
  "Basic",
  "Premium",
  "Pro",
  "Elite",
]);

const USERNAME_MIN_LENGTH = 4;
const USERNAME_MAX_LENGTH = 20;
const USERNAME_PATTERN = /^[A-Za-z0-9_]{4,20}$/;
const RESERVED_USERNAME_PREFIXES = [
  "admin",
  "official",
  "support",
  "commissioner",
];
const ADMIN_IMPERSONATION_TERMS = [
  "kingarnett87",
  "saturdaydynasty",
];

const PROFANITY_TERMS = [
  "fuck",
  "shit",
  "bitch",
  "bastard",
  "asshole",
  "cunt",
  "nigger",
  "nigga",
  "faggot",
  "retard",
];

function normalizeUsername(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function containsProfanity(value) {
  const normalized = normalizeUsername(
    value
  ).replace(/[^a-z0-9]/g, "");

  return PROFANITY_TERMS.some((term) =>
    normalized.includes(term)
  );
}

function getReservedUsernameError(username) {
  const normalized =
    normalizeUsername(username);

  for (const prefix of RESERVED_USERNAME_PREFIXES) {
    if (
      normalized === prefix ||
      normalized.startsWith(prefix)
    ) {
      return `Usernames cannot start with "${prefix}".`;
    }
  }

  for (const term of ADMIN_IMPERSONATION_TERMS) {
    if (normalized.includes(term)) {
      return "This username is reserved and cannot be used.";
    }
  }

  return null;
}

function validateRequestedUsername(
  requestedUsername
) {
  const trimmed = String(
    requestedUsername || ""
  ).trim();

  if (trimmed.length < USERNAME_MIN_LENGTH) {
    throw new HttpsError(
      "invalid-argument",
      "Username must be at least 4 characters."
    );
  }

  if (trimmed.length > USERNAME_MAX_LENGTH) {
    throw new HttpsError(
      "invalid-argument",
      "Username must be 20 characters or less."
    );
  }

  if (!USERNAME_PATTERN.test(trimmed)) {
    throw new HttpsError(
      "invalid-argument",
      "Username may only contain letters, numbers, and underscores."
    );
  }

  if (containsProfanity(trimmed)) {
    throw new HttpsError(
      "invalid-argument",
      "Offensive language is not allowed."
    );
  }

  const reservedError =
    getReservedUsernameError(trimmed);

  if (reservedError) {
    throw new HttpsError(
      "invalid-argument",
      reservedError
    );
  }

  return trimmed;
}

function canRequestUsernameChange(ownerPlan) {
  return PAID_OWNER_PLANS.has(
    ownerPlan
  );
}

async function usernameIsAvailable(
  requestedUsername,
  userId
) {
  const normalized =
    requestedUsername.toLowerCase();

  const snapshot = await firestore
    .collection("users")
    .where(
      "usernameLower",
      "==",
      normalized
    )
    .limit(1)
    .get();

  if (snapshot.empty) {
    const legacySnapshot =
      await firestore
        .collection("users")
        .where(
          "username",
          "==",
          requestedUsername
        )
        .limit(1)
        .get();

    if (legacySnapshot.empty) {
      return true;
    }

    return (
      legacySnapshot.docs[0].id ===
      userId
    );
  }

  return (
    snapshot.docs[0].id === userId
  );
}

async function userHasPendingRequest(
  userId
) {
  const snapshot = await firestore
    .collection(
      "usernameChangeRequests"
    )
    .where("userId", "==", userId)
    .where("status", "==", "pending")
    .limit(1)
    .get();

  return !snapshot.empty;
}

async function propagateUsernameChange(
  userId,
  newUsername
) {
  const userRef = firestore.doc(
    `users/${userId}`
  );

  await userRef.update({
    username: newUsername,
    usernameLower:
      newUsername.toLowerCase(),
    requiresUsernameChange: false,
    usernameChangeReason:
      FieldValue.delete(),
    usernameChangeNotification:
      "✅ Username Updated Successfully",
    lastUsernameChangeAt:
      FieldValue.serverTimestamp(),
  });

  const leaguesSnapshot =
    await firestore
      .collection("leagues")
      .get();

  let batch = firestore.batch();
  let batchCount = 0;

  for (const leagueDoc of leaguesSnapshot.docs) {
    const memberRef = firestore.doc(
      `leagues/${leagueDoc.id}/members/${userId}`
    );
    const memberSnap =
      await memberRef.get();

    if (memberSnap.exists) {
      batch.update(memberRef, {
        username: newUsername,
      });
      batchCount += 1;
    }

    if (batchCount >= 400) {
      await batch.commit();
      batch = firestore.batch();
      batchCount = 0;
    }
  }

  if (batchCount > 0) {
    await batch.commit();
  }
}

const {
  APP_ALLOWED_ORIGINS,
} = require("./appUrls");

const USERNAME_CHANGE_ALLOWED_ORIGINS =
  APP_ALLOWED_ORIGINS;

const usernameChangeCors = cors({
  origin(origin, callback) {
    if (
      !origin ||
      USERNAME_CHANGE_ALLOWED_ORIGINS.includes(
        origin
      )
    ) {
      callback(null, true);
      return;
    }

    callback(
      new Error(
        "Origin not allowed by CORS."
      )
    );
  },
  credentials: true,
});

function sendJsonResponse(
  res,
  status,
  body
) {
  res.status(status).json(body);
}

function sendHttpError(
  res,
  status,
  message
) {
  sendJsonResponse(res, status, {
    error: message,
  });
}

function mapHttpsError(error) {
  if (!(error instanceof HttpsError)) {
    return {
      status: error.status || 500,
      message:
        error.message ||
        "Request failed.",
    };
  }

  const statusByCode = {
    unauthenticated: 401,
    "permission-denied": 403,
    "not-found": 404,
    "already-exists": 409,
    "failed-precondition": 412,
    "invalid-argument": 400,
  };

  return {
    status:
      statusByCode[error.code] || 400,
    message: error.message,
  };
}

async function verifyHttpAuth(req) {
  const authHeader =
    req.headers.authorization || "";
  const match = authHeader.match(
    /^Bearer\s+(.+)$/i
  );

  if (!match) {
    const error = new HttpsError(
      "unauthenticated",
      "Authentication is required."
    );
    throw error;
  }

  try {
    return await getAuth().verifyIdToken(
      match[1]
    );
  } catch (verifyError) {
    console.error(verifyError);
    throw new HttpsError(
      "unauthenticated",
      "Invalid authentication token."
    );
  }
}

function requireAdminDecodedToken(
  decodedToken
) {
  if (
    decodedToken.email?.toLowerCase() !==
    ADMIN_EMAIL.toLowerCase()
  ) {
    throw new HttpsError(
      "permission-denied",
      "Admin access is required."
    );
  }
}

function runUsernameChangeHttpHandler(
  handler
) {
  return onRequest(
    {
      region: "us-central1",
      cors: USERNAME_CHANGE_ALLOWED_ORIGINS,
    },
    (req, res) => {
      usernameChangeCors(
        req,
        res,
        async () => {
          if (req.method === "OPTIONS") {
            res.status(204).send("");
            return;
          }

          if (req.method !== "POST") {
            sendHttpError(
              res,
              405,
              "Method not allowed."
            );
            return;
          }

          try {
            await handler(req, res);
          } catch (error) {
            console.error(error);
            const mapped =
              mapHttpsError(error);
            sendHttpError(
              res,
              mapped.status,
              mapped.message
            );
          }
        }
      );
    }
  );
}

async function submitUsernameChangeRequestCore({
  userId,
  email,
  requestedUsername,
}) {
  const validatedUsername =
    validateRequestedUsername(
      requestedUsername
    );

  const userRef = firestore.doc(
    `users/${userId}`
  );
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    throw new HttpsError(
      "not-found",
      "User profile not found."
    );
  }

  const userData = userSnap.data();
  const currentUsername =
    userData.username || "";

  if (
    !canRequestUsernameChange(
      userData.ownerPlan
    )
  ) {
    throw new HttpsError(
      "permission-denied",
      "Username changes require a Basic subscription or higher."
    );
  }

  if (
    normalizeUsername(
      validatedUsername
    ) ===
    normalizeUsername(
      currentUsername
    )
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Requested username must be different from your current username."
    );
  }

  if (
    await userHasPendingRequest(
      userId
    )
  ) {
    throw new HttpsError(
      "failed-precondition",
      "You already have a pending username change request."
    );
  }

  const available =
    await usernameIsAvailable(
      validatedUsername,
      userId
    );

  if (!available) {
    throw new HttpsError(
      "already-exists",
      "Username already taken."
    );
  }

  const requestRef = await firestore
    .collection(
      "usernameChangeRequests"
    )
    .add({
      userId,
      email:
        email ||
        userData.email ||
        "",
      currentUsername,
      requestedUsername:
        validatedUsername,
      status: "pending",
      submittedAt:
        FieldValue.serverTimestamp(),
      reviewedAt: null,
      reviewedBy: null,
      rejectionReason: null,
    });

  await userRef.update({
    usernameChangeNotification:
      "⏳ Awaiting Admin Approval",
  });

  return {
    requestId: requestRef.id,
    status: "pending",
    message:
      "Username change request submitted for admin review.",
  };
}

async function reviewUsernameChangeRequestCore({
  requestId,
  action,
  rejectionReason,
  reviewerEmail,
}) {
  if (!requestId) {
    throw new HttpsError(
      "invalid-argument",
      "A request ID is required."
    );
  }

  if (
    action !== "approve" &&
    action !== "reject"
  ) {
    throw new HttpsError(
      "invalid-argument",
      "Action must be approve or reject."
    );
  }

  const requestRef = firestore.doc(
    `usernameChangeRequests/${requestId}`
  );
  const requestSnap =
    await requestRef.get();

  if (!requestSnap.exists) {
    throw new HttpsError(
      "not-found",
      "Username change request not found."
    );
  }

  const requestData =
    requestSnap.data();

  if (
    requestData.status !== "pending"
  ) {
    throw new HttpsError(
      "failed-precondition",
      "This request has already been reviewed."
    );
  }

  if (action === "reject") {
    await requestRef.update({
      status: "rejected",
      reviewedAt:
        FieldValue.serverTimestamp(),
      reviewedBy: reviewerEmail,
      rejectionReason:
        rejectionReason ||
        "Request denied by admin.",
    });

    await firestore
      .doc(
        `users/${requestData.userId}`
      )
      .update({
        usernameChangeNotification:
          "❌ Username Request Denied",
      });

    return {
      requestId,
      status: "rejected",
    };
  }

  const requestedUsername =
    validateRequestedUsername(
      requestData.requestedUsername
    );

  const available =
    await usernameIsAvailable(
      requestedUsername,
      requestData.userId
    );

  if (!available) {
    throw new HttpsError(
      "already-exists",
      "Requested username is no longer available."
    );
  }

  await propagateUsernameChange(
    requestData.userId,
    requestedUsername
  );

  await requestRef.update({
    status: "approved",
    reviewedAt:
      FieldValue.serverTimestamp(),
    reviewedBy: reviewerEmail,
    rejectionReason: null,
  });

  return {
    requestId,
    status: "approved",
    username: requestedUsername,
  };
}

exports.submitUsernameChangeRequest =
  runUsernameChangeHttpHandler(
    async (req, res) => {
      const decodedToken =
        await verifyHttpAuth(req);
      const body =
        req.body?.data || req.body || {};

      const result =
        await submitUsernameChangeRequestCore(
          {
            userId: decodedToken.uid,
            email:
              decodedToken.email,
            requestedUsername:
              body.requestedUsername,
          }
        );

      sendJsonResponse(res, 200, result);
    }
  );

exports.reviewUsernameChangeRequest =
  runUsernameChangeHttpHandler(
    async (req, res) => {
      const decodedToken =
        await verifyHttpAuth(req);
      requireAdminDecodedToken(
        decodedToken
      );

      const body =
        req.body?.data || req.body || {};

      const result =
        await reviewUsernameChangeRequestCore(
          {
            requestId:
              body.requestId,
            action: body.action,
            rejectionReason: String(
              body.rejectionReason ||
                ""
            ).trim(),
            reviewerEmail:
              decodedToken.email ||
              ADMIN_EMAIL,
          }
        );

      sendJsonResponse(res, 200, result);
    }
  );

exports.createSubscription = onCall(
  {
    secrets: [
      squareEnvironment,
      squareAccessToken,
      squareLocationId,
      resendApiKey,
      squarePlanBasic,
      squarePlanPremium,
      squarePlanPro,
      squarePlanElite,
    ],
  },
  withSquareSecrets(
    async (request) => {
      const userId =
        requireSignedIn(request);
      const tier = request.data?.tier;
      const sourceId =
        request.data?.sourceId;

      return createSubscriptionCore(
        firestore,
        userId,
        { tier, sourceId }
      );
    }
  )
);

exports.cancelSubscription = onCall(
  {
    secrets: [
      squareEnvironment,
      squareAccessToken,
      squareLocationId,
      resendApiKey,
    ],
  },
  withSquareSecrets(
    async (request) => {
      const userId =
        requireSignedIn(request);

      return cancelSubscriptionCore(
        firestore,
        userId
      );
    }
  )
);

exports.reactivateSubscription = onCall(
  {
    secrets: [
      squareEnvironment,
      squareAccessToken,
      squareLocationId,
      resendApiKey,
    ],
  },
  withSquareSecrets(
    async (request) => {
      const userId =
        requireSignedIn(request);

      return reactivateSubscriptionCore(
        firestore,
        userId
      );
    }
  )
);

exports.updatePaymentMethod = onCall(
  {
    secrets: [
      squareEnvironment,
      squareAccessToken,
      squareLocationId,
    ],
  },
  withSquareSecrets(
    async (request) => {
      const userId =
        requireSignedIn(request);
      const sourceId =
        request.data?.sourceId;

      return updatePaymentMethodCore(
        firestore,
        userId,
        { sourceId }
      );
    }
  )
);

exports.submitPaidOwnerApplication = onCall(
  {
    secrets: [
      squareEnvironment,
      squareAccessToken,
      squareLocationId,
      resendApiKey,
    ],
  },
  withSquareSecrets(
    async (request) => {
      const userId =
        requireSignedIn(request);

      return submitPaidOwnerApplicationCore(
        firestore,
        userId,
        {
          sourceId:
            request.data?.sourceId,
          applicationData:
            request.data
              ?.applicationData ||
            {},
        }
      );
    }
  )
);

exports.approveOwnerApplication = onCall(
  {
    secrets: [resendApiKey],
  },
  async (request) => {
    requireAdminEmail(request);
    process.env.RESEND_API_KEY =
      resendApiKey.value();

    return approveOwnerApplicationCore(
      firestore,
      request.data?.applicationId,
      request.auth.token.email ||
        ADMIN_EMAIL
    );
  }
);

exports.rejectOwnerApplication = onCall(
  {
    secrets: [
      squareEnvironment,
      squareAccessToken,
      squareLocationId,
      resendApiKey,
    ],
  },
  withSquareSecrets(
    async (request) => {
      requireAdminEmail(request);

      return rejectOwnerApplicationCore(
        firestore,
        request.data?.applicationId,
        request.auth.token.email ||
          ADMIN_EMAIL
      );
    }
  )
);

exports.submitPaidOwnerUpgrade = onCall(
  {
    secrets: [
      squareEnvironment,
      squareAccessToken,
      squareLocationId,
    ],
  },
  withSquareSecrets(
    async (request) => {
      const userId =
        requireSignedIn(request);

      return submitPaidOwnerUpgradeCore(
        firestore,
        userId,
        {
          sourceId:
            request.data?.sourceId,
          requestedPlan:
            request.data
              ?.requestedPlan,
        }
      );
    }
  )
);

exports.approveOwnerUpgrade = onCall(
  {
    secrets: [resendApiKey],
  },
  async (request) => {
    requireAdminEmail(request);

    return approveOwnerUpgradeCore(
      firestore,
      request.data?.requestId,
      request.auth.token.email ||
        ADMIN_EMAIL
    );
  }
);

exports.rejectOwnerUpgrade = onCall(
  {
    secrets: [
      squareEnvironment,
      squareAccessToken,
      squareLocationId,
    ],
  },
  withSquareSecrets(
    async (request) => {
      requireAdminEmail(request);

      return rejectOwnerUpgradeCore(
        firestore,
        request.data?.requestId,
        request.auth.token.email ||
          ADMIN_EMAIL
      );
    }
  )
);

exports.squareWebhook = onRequest(
  {
    secrets: [
      squareEnvironment,
      squareWebhookSignatureKey,
      squareAccessToken,
      resendApiKey,
    ],
    cors: false,
  },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).send(
        "Method Not Allowed"
      );
      return;
    }

    try {
      process.env.SQUARE_ENVIRONMENT =
        squareEnvironment.value();
      process.env.SQUARE_WEBHOOK_SIGNATURE_KEY =
        squareWebhookSignatureKey.value();
      process.env.RESEND_API_KEY =
        resendApiKey.value();

      const result =
        await handleSquareWebhook(
          firestore,
          req
        );

      res.status(200).json(result);
    } catch (error) {
      console.error(
        "squareWebhook",
        error
      );
      res
        .status(
          error.statusCode || 500
        )
        .send(error.message);
    }
  }
);

exports.sendLeagueInvites = onRequest(
  {
    region: "us-central1",
    cors: APP_ALLOWED_ORIGINS,
    secrets: [resendApiKey],
  },
  (req, res) => {
    usernameChangeCors(
      req,
      res,
      async () => {
        if (req.method === "OPTIONS") {
          res.status(204).send("");
          return;
        }

        if (req.method !== "POST") {
          sendHttpError(
            res,
            405,
            "Method not allowed."
          );
          return;
        }

        try {
          const decodedToken =
            await verifyHttpAuth(req);
          const body =
            req.body?.data ||
            req.body ||
            {};

          process.env.RESEND_API_KEY =
            resendApiKey.value();

          const result =
            await sendLeagueInvitesCore(
              firestore,
              decodedToken.uid,
              decodedToken.email ||
                "",
              {
                leagueId:
                  body.leagueId,
                emails:
                  body.emails ||
                  [],
                phoneNumbers:
                  body.phoneNumbers ||
                  [],
                personalMessage:
                  body.personalMessage ||
                  "",
                joinLink:
                  body.joinLink ||
                  "",
              }
            );

          sendJsonResponse(
            res,
            200,
            result
          );
        } catch (error) {
          console.error(error);
          const mapped =
            mapHttpsError(error);
          sendHttpError(
            res,
            mapped.status,
            mapped.message
          );
        }
      }
    );
  }
);

exports.sendLeagueInviteSMS = onRequest(
  {
    region: "us-central1",
    cors: APP_ALLOWED_ORIGINS,
    secrets: [
      TWILIO_ACCOUNT_SID,
      TWILIO_AUTH_TOKEN,
      TWILIO_PHONE_NUMBER,
    ],
  },
  (req, res) => {
    usernameChangeCors(
      req,
      res,
      async () => {
        if (req.method === "OPTIONS") {
          res.status(204).send("");
          return;
        }

        if (req.method !== "POST") {
          sendHttpError(
            res,
            405,
            "Method not allowed."
          );
          return;
        }

        try {
          const {
            logSmsInviteStep,
            maskPhoneNumber,
            maskAccountSid,
            maskFromNumber,
          } = require("./smsInviteLogging");

          logSmsInviteStep(
            "function_invoked",
            {
              method: req.method,
              origin:
                req.headers.origin ||
                null,
              hasAuthorizationHeader:
                Boolean(
                  req.headers.authorization
                ),
            }
          );

          const decodedToken =
            await verifyHttpAuth(req);
          const body =
            req.body?.data ||
            req.body ||
            {};

          logSmsInviteStep(
            "auth_verified",
            {
              uid:
                decodedToken?.uid ||
                null,
              email:
                decodedToken?.email ||
                null,
            }
          );

          logSmsInviteStep(
            "payload_received",
            {
              uid:
                decodedToken?.uid ||
                null,
              leagueId:
                body.leagueId ||
                null,
              phoneMasked: maskPhoneNumber(
                body.phoneNumber
              ),
              customMessageLength: String(
                body.customMessage || ""
              ).trim().length,
            }
          );

          let twilioConfig;

          try {
            twilioConfig = {
              accountSid:
                TWILIO_ACCOUNT_SID.value(),
              authToken:
                TWILIO_AUTH_TOKEN.value(),
              fromNumber:
                TWILIO_PHONE_NUMBER.value(),
            };

            logSmsInviteStep(
              "secrets_loaded",
              {
                uid:
                  decodedToken?.uid ||
                  null,
                accountSidMasked:
                  maskAccountSid(
                    twilioConfig.accountSid
                  ),
                fromNumberMasked:
                  maskFromNumber(
                    twilioConfig.fromNumber
                  ),
                authTokenConfigured:
                  Boolean(
                    twilioConfig.authToken
                  ),
              }
            );
          } catch (secretError) {
            logSmsInviteStep(
              "secrets_load_failed",
              {
                uid:
                  decodedToken?.uid ||
                  null,
                message:
                  secretError?.message ||
                  null,
              }
            );

            logger.error(
              "sendLeagueInviteSMS secret read failed",
              {
                message:
                  secretError?.message,
                stack: secretError?.stack,
              }
            );

            throw new HttpsError(
              "failed-precondition",
              "SMS invitations are not configured yet. Contact support."
            );
          }

          const result =
            await sendLeagueInviteSMSCore(
              firestore,
              {
                userId:
                  decodedToken.uid,
                userEmail:
                  decodedToken.email ||
                  "",
                leagueId:
                  body.leagueId,
                phoneNumber:
                  body.phoneNumber,
                customMessage:
                  body.customMessage ||
                  "",
                twilioConfig,
              }
            );

          logSmsInviteStep(
            "function_completed",
            {
              uid:
                decodedToken?.uid ||
                null,
              leagueId:
                body.leagueId ||
                null,
              messageSid:
                result?.sid || null,
              deliveryStatus:
                result?.status || null,
            }
          );

          sendJsonResponse(
            res,
            200,
            result
          );
        } catch (error) {
          console.error(error);

          const {
            logSmsInviteStep,
          } = require("./smsInviteLogging");

          if (error instanceof HttpsError) {
            logSmsInviteStep(
              "function_error",
              {
                code: error.code,
                message: error.message,
              }
            );

            logger.error(
              "sendLeagueInviteSMS http error",
              {
                code: error.code,
                message:
                  error.message,
                stack: error.stack,
              }
            );
          } else {
            logSmsInviteStep(
              "function_error",
              {
                code: error?.code || null,
                message:
                  error?.message ||
                  null,
              }
            );

            logger.error(
              "sendLeagueInviteSMS unexpected http error",
              {
                message: error?.message,
                stack: error?.stack,
                code: error?.code,
              }
            );
          }

          const mapped =
            mapHttpsError(error);
          sendHttpError(
            res,
            mapped.status,
            mapped.message
          );
        }
      }
    );
  }
);

exports.scheduledPickLockEnforcement = onSchedule(
  {
    schedule: "*/15 * * * *",
    timeZone: "America/New_York",
  },
  async () => {
    return enforcePickLocksCore(
      firestore,
      new Date()
    );
  }
);

exports.scheduledLiveScorePolling = onSchedule(
  {
    schedule: "*/5 * * * *",
    timeZone: "America/New_York",
    secrets: [cfbdApiKey],
  },
  async () => {
    const systemSnap =
      await firestore
        .doc("settings/system")
        .get();
    const systemData =
      systemSnap.data() || {};

    if (systemData.mode !== "live") {
      return {
        skipped: "not-live-mode",
      };
    }

    const apiKey =
      cfbdApiKey.value() ||
      process.env.CFBD_API_KEY;

    if (!apiKey) {
      throw new Error(
        "CFBD_API_KEY is not configured."
      );
    }

    return runLiveScoreAutomation({
      firestore,
      importWeekResultsCore,
      apiKey,
      now: new Date(),
    });
  }
);

exports.scheduledUpcomingGamesRefresh = onSchedule(
  {
    schedule: "0 */3 * * *",
    timeZone: "America/New_York",
    secrets: [cfbdApiKey],
  },
  async () => {
    const systemSnap =
      await firestore
        .doc("settings/system")
        .get();
    const systemData =
      systemSnap.data() || {};
    const week = Number.isFinite(
      Number(systemData.currentWeek)
    )
      ? Number(systemData.currentWeek)
      : 0;
    const year = 2026;

    const apiKey =
      cfbdApiKey.value() ||
      process.env.CFBD_API_KEY;

    if (!apiKey) {
      logger.warn(
        "scheduledUpcomingGamesRefresh: CFBD_API_KEY missing"
      );
      return {
        skipped: "no-api-key",
      };
    }

    try {
      return await refreshUpcomingGamesCore(
        {
          year,
          week,
          apiKey,
        }
      );
    } catch (error) {
      logger.error(
        "scheduledUpcomingGamesRefresh failed",
        error
      );
      throw error;
    }
  }
);
