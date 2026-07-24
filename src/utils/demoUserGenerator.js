import {
  SEC,
  BIGTEN,
  ACC,
  BIG12,
  G5,
} from "../data/teams";

export const USERNAME_BASES = [
  "GridironGuru",
  "SaturdaySniper",
  "FourthDownKing",
  "PigskinPro",
  "FieldGeneral",
  "TouchdownTony",
  "PlaybookPro",
  "FilmRoomGuy",
  "SECSlayer",
  "PocketPasser",
  "RedZoneHunter",
  "GameDayGuru",
  "BlitzMaster",
  "DynastyBuilder",
  "CollegeKing",
  "VictoryLane",
  "RunTheBall",
  "DefenseFirst",
  "TailgateLegend",
  "ChampionshipMind",
  "ChainMover",
  "SidelineSavant",
  "HashMarkHero",
  "EndZoneElite",
  "CoverTwoKing",
  "RivalryReady",
  "KickoffKing",
  "TwoMinuteDrill",
  "GoalLineGuru",
  "FirstDownFan",
];

export const PERSONALITIES = [
  "favorite_picker",
  "analytics",
  "underdog",
  "balanced",
  "chaos",
];

export const DEMO_POPULATION_EMAIL_DOMAIN =
  "@demo.population.saturdaydynasty.internal";

export const DEFAULT_DEMO_TARGET = 200;

const ALL_FBS_TEAMS = [
  ...SEC,
  ...BIGTEN,
  ...ACC,
  ...BIG12,
  ...G5,
];

const TEAM_TO_CONFERENCE =
  ALL_FBS_TEAMS.reduce(
    (map, team) => {
      if (SEC.includes(team)) {
        map[team] = "SEC";
      } else if (
        BIGTEN.includes(team)
      ) {
        map[team] = "BigTen";
      } else if (
        ACC.includes(team)
      ) {
        map[team] = "ACC";
      } else if (
        BIG12.includes(team)
      ) {
        map[team] = "Big12";
      } else {
        map[team] = "G5";
      }

      return map;
    },
    {}
  );

const DEFAULT_RANKINGS = {
  Georgia: 1,
  "Ohio State": 2,
  Oregon: 3,
  Texas: 4,
  "Penn State": 5,
  Alabama: 6,
  "Notre Dame": 7,
  Clemson: 8,
  Miami: 9,
  LSU: 10,
  Oklahoma: 12,
  USC: 14,
  Auburn: 18,
  Florida: 21,
  Tennessee: 15,
  Michigan: 11,
  "Florida State": 13,
  "Texas Tech": 16,
  "Boise State": 22,
};

const DIGIT_PATTERNS = [
  (base, d1, d2) => `${base}${d1}${d2}`,
  (base, d1, d2) => `${base}${d1}_${d2}`,
  (base, d1, d2) => `${base}_${d1}${d2}`,
  (base, d1, d2) => `${d1}${d2}${base}`,
  (base, d1, d2) =>
    `${base.slice(
      0,
      Math.ceil(base.length / 2)
    )}${d1}${d2}${base.slice(
      Math.ceil(base.length / 2)
    )}`,
  (base, d1, d2) =>
    `${base}${d1}${d2}${Math.floor(
      Math.random() * 10
    )}`,
  (base, d1, d2) => `${d1}${base}${d2}`,
];

function createSeededRandom(seed) {
  let value = seed % 2147483647;

  if (value <= 0) {
    value += 2147483646;
  }

  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function pickFrom(array, random) {
  return array[
    Math.floor(random() * array.length)
  ];
}

export function buildAvatarSeed(displayName) {
  return String(displayName || "")
    .trim()
    .toLowerCase();
}

export function buildDemoMemberId(
  season,
  displayName
) {
  const slug = String(displayName || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `demo_${season}_${slug}`;
}

export function buildDemoEmail(memberId) {
  return `${memberId}${DEMO_POPULATION_EMAIL_DOMAIN}`;
}

export function isDemoPopulationEmail(
  email
) {
  return String(email || "").endsWith(
    DEMO_POPULATION_EMAIL_DOMAIN
  );
}

export function isDemoMember(
  memberData = {}
) {
  return (
    memberData?.isDemo === true ||
    memberData?.memberType === "demo" ||
    isDemoPopulationEmail(
      memberData?.email
    )
  );
}

export function computeDesiredDemoCount(
  realMemberCount,
  targetPopulation = DEFAULT_DEMO_TARGET
) {
  return Math.max(
    0,
    Number(targetPopulation) -
      Number(realMemberCount)
  );
}

export function generateFootballUsername(
  random,
  usedNames
) {
  for (
    let attempt = 0;
    attempt < 200;
    attempt += 1
  ) {
    const base = pickFrom(
      USERNAME_BASES,
      random
    );
    const d1 = Math.floor(random() * 10);
    const d2 = Math.floor(random() * 10);
    const pattern = pickFrom(
      DIGIT_PATTERNS,
      random
    );
    const username = pattern(
      base,
      d1,
      d2
    );

    if (!usedNames.has(username)) {
      usedNames.add(username);
      return username;
    }
  }

  throw new Error(
    "Unable to generate unique demo username."
  );
}

function assignFavoriteTeam(
  index,
  total
) {
  const teamIndex =
    Math.floor(
      (index * ALL_FBS_TEAMS.length) /
        total
    ) % ALL_FBS_TEAMS.length;

  return ALL_FBS_TEAMS[teamIndex];
}

function rankTeams(
  teams,
  rankings = DEFAULT_RANKINGS
) {
  return [...teams]
    .map((team) => ({
      team,
      rank:
        Number(rankings[team]) || 99,
    }))
    .sort(
      (left, right) =>
        left.rank - right.rank
    );
}

function weightedTeamPick(
  rankedTeams,
  skill,
  random,
  bias = "favorite"
) {
  const weights = rankedTeams.map(
    (entry, index) => {
      const rankWeight =
        rankedTeams.length - index;
      let personalityWeight = 1;

      if (bias === "favorite") {
        personalityWeight =
          rankWeight * 1.8;
      } else if (
        bias === "underdog"
      ) {
        personalityWeight =
          index + 1;
      } else if (
        bias === "balanced"
      ) {
        personalityWeight =
          index < 2
            ? rankWeight * 1.2
            : rankWeight;
      } else if (bias === "chaos") {
        personalityWeight =
          1 + random() * 10;
      } else {
        personalityWeight =
          rankWeight /
          Math.max(
            1,
            Math.abs(entry.rank - 15)
          );
      }

      const skillBoost =
        1 +
        (Number(skill) - 55) /
          80;

      return (
        personalityWeight *
        skillBoost
      );
    }
  );

  const totalWeight = weights.reduce(
    (sum, weight) => sum + weight,
    0
  );
  let cursor =
    random() * totalWeight;

  for (
    let index = 0;
    index < rankedTeams.length;
    index += 1
  ) {
    cursor -= weights[index];

    if (cursor <= 0) {
      return rankedTeams[index].team;
    }
  }

  return rankedTeams[0].team;
}

export function generateDemoSeasonPicks({
  player,
  rankings = DEFAULT_RANKINGS,
  random = Math.random,
}) {
  const personality =
    player.personality || "balanced";
  const skill =
    Number(player.skill) || 75;
  const biasMap = {
    favorite_picker: "favorite",
    analytics: "analytics",
    underdog: "underdog",
    balanced: "balanced",
    chaos: "chaos",
  };
  const bias =
    biasMap[personality] || "balanced";
  const favoriteTeam =
    player.favoriteTeam;
  const favoriteConference =
    TEAM_TO_CONFERENCE[favoriteTeam];

  const pickConference = (
    teams,
    conferenceKey
  ) => {
    const ranked = rankTeams(
      teams,
      rankings
    );

    if (
      favoriteConference ===
        conferenceKey &&
      random() < 0.35
    ) {
      return favoriteTeam;
    }

    return weightedTeamPick(
      ranked,
      skill,
      random,
      bias
    );
  };

  return {
    secTeam: pickConference(
      SEC,
      "SEC"
    ),
    bigTenTeam: pickConference(
      BIGTEN,
      "BigTen"
    ),
    accTeam: pickConference(
      ACC,
      "ACC"
    ),
    big12Team: pickConference(
      BIG12,
      "Big12"
    ),
    g5Team: pickConference(
      G5,
      "G5"
    ),
    armyScore:
      17 +
      Math.floor(random() * 25),
    navyScore:
      17 +
      Math.floor(random() * 25),
  };
}

export function generateDemoWeeklyPicks({
  player,
  week,
  games = [],
  rankings = DEFAULT_RANKINGS,
  random = Math.random,
}) {
  const personality =
    player.personality || "balanced";
  const weekGames = games.filter(
    (game) =>
      Number(game.week) ===
      Number(week)
  );

  const chooseSide = (game) => {
    const spread = Number(
      game.spread
    ) || 0;
    const favoriteIsHome =
      spread <= 0;
    const favoriteTeam = favoriteIsHome
      ? game.homeTeam
      : game.awayTeam;
    const underdogTeam = favoriteIsHome
      ? game.awayTeam
      : game.homeTeam;
    const roll = random();

    switch (personality) {
      case "favorite_picker":
        return roll < 0.9
          ? favoriteTeam
          : underdogTeam;
      case "analytics": {
        const homeRank =
          Number(
            rankings[game.homeTeam]
          ) || 99;
        const awayRank =
          Number(
            rankings[game.awayTeam]
          ) || 99;
        const homeScore =
          (100 - homeRank) / 10 -
          spread / 3;
        const awayScore =
          (100 - awayRank) / 10 +
          spread / 3;
        return homeScore >= awayScore
          ? game.homeTeam
          : game.awayTeam;
      }
      case "underdog":
        return roll < 0.75
          ? underdogTeam
          : favoriteTeam;
      case "balanced":
        return roll < 0.7
          ? favoriteTeam
          : underdogTeam;
      case "chaos":
      default:
        return roll < 0.5
          ? game.homeTeam
          : game.awayTeam;
    }
  };

  return weekGames.map((game) => ({
    week: Number(week),
    gameId: game.id,
    pick: chooseSide(game),
    personality,
    skill: player.skill,
  }));
}

export function generateDemoPlayer({
  index,
  season = 2026,
  random = Math.random,
  usedNames = new Set(),
}) {
  const displayName =
    generateFootballUsername(
      random,
      usedNames
    );
  const favoriteTeam =
    assignFavoriteTeam(index, 200);
  const favoriteConference =
    TEAM_TO_CONFERENCE[favoriteTeam] ||
    "SEC";
  const personality = pickFrom(
    PERSONALITIES,
    random
  );
  const skill =
    55 +
    Math.floor(random() * 41);
  const memberId = buildDemoMemberId(
    season,
    displayName
  );

  const player = {
    memberId,
    displayName,
    username: displayName,
    email: buildDemoEmail(memberId),
    memberType: "demo",
    isDemo: true,
    joinedWeek: 1,
    createdBy: "system",
    avatarSeed:
      buildAvatarSeed(displayName),
    favoriteConference,
    favoriteTeam,
    personality,
    skill,
    season: Number(season),
    totalPoints: 0,
  };

  return {
    ...player,
    ...generateDemoSeasonPicks({
      player,
      random,
    }),
  };
}

export function generateDemoPlayers({
  season = 2026,
  count = 200,
  seed = season * 1000 + count,
} = {}) {
  const random =
    createSeededRandom(seed);
  const usedNames = new Set();
  const players = [];

  for (
    let index = 0;
    index < count;
    index += 1
  ) {
    players.push(
      generateDemoPlayer({
        index,
        season,
        random,
        usedNames,
      })
    );
  }

  return players;
}

export function getDemoAvatarUrl(
  avatarSeed,
  size = 96
) {
  const seed = encodeURIComponent(
    String(avatarSeed || "demo")
  );

  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}&size=${size}`;
}
