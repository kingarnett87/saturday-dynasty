import { canonicalTeamName } from "./teamNameMatching";

export const MAX_TOP25_GAMES = 10;

export const FALLBACK_UPCOMING_GAMES = {
  year: 2026,
  week: 1,
  rankings: {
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
    Auburn: 18,
    Florida: 21,
    Oklahoma: 12,
    USC: 14,
  },
  games: [
    {
      id: "fallback-1",
      homeTeam: "Georgia",
      awayTeam: "Clemson",
      homeRank: 1,
      awayRank: 8,
      kickoff: "2026-08-30T19:30:00.000Z",
      spread: -7.5,
      homeLogo: null,
      awayLogo: null,
    },
    {
      id: "fallback-2",
      homeTeam: "Ohio State",
      awayTeam: "Texas",
      homeRank: 2,
      awayRank: 4,
      kickoff: "2026-08-30T16:00:00.000Z",
      spread: -3,
      homeLogo: null,
      awayLogo: null,
    },
    {
      id: "fallback-3",
      homeTeam: "LSU",
      awayTeam: "Auburn",
      homeRank: 10,
      awayRank: 18,
      kickoff: "2026-09-06T23:30:00.000Z",
      spread: -2.5,
      homeLogo: null,
      awayLogo: null,
    },
    {
      id: "fallback-4",
      homeTeam: "Miami",
      awayTeam: "Florida",
      homeRank: 9,
      awayRank: 21,
      kickoff: "2026-09-06T19:00:00.000Z",
      spread: -6,
      homeLogo: null,
      awayLogo: null,
    },
    {
      id: "fallback-5",
      homeTeam: "Penn State",
      awayTeam: "Oregon",
      homeRank: 5,
      awayRank: 3,
      kickoff: "2026-09-13T19:30:00.000Z",
      spread: 2.5,
      homeLogo: null,
      awayLogo: null,
    },
    {
      id: "fallback-6",
      homeTeam: "Alabama",
      awayTeam: "Oklahoma",
      homeRank: 6,
      awayRank: 12,
      kickoff: "2026-09-13T16:00:00.000Z",
      spread: -4,
      homeLogo: null,
      awayLogo: null,
    },
    {
      id: "fallback-7",
      homeTeam: "USC",
      awayTeam: "Notre Dame",
      homeRank: 14,
      awayRank: 7,
      kickoff: "2026-10-18T19:30:00.000Z",
      spread: 3,
      homeLogo: null,
      awayLogo: null,
    },
  ],
};

export function extractUserPickTeams(
  officialPicks
) {
  if (!officialPicks) {
    return new Set();
  }

  const picks = [
    officialPicks.secTeam,
    officialPicks.bigTenTeam,
    officialPicks.accTeam,
    officialPicks.big12Team,
    officialPicks.g5Team,
  ]
    .filter(Boolean)
    .map((team) =>
      canonicalTeamName(team)
    );

  return new Set(picks);
}

export function gameInvolvesUserPick(
  game,
  userPicks
) {
  const home = canonicalTeamName(
    game.homeTeam
  );
  const away = canonicalTeamName(
    game.awayTeam
  );

  return (
    userPicks.has(home) ||
    userPicks.has(away)
  );
}

export function gameHasRankedTeam(
  game
) {
  return (
    game.homeRank != null ||
    game.awayRank != null
  );
}

export function rankingImportance(
  game,
  userPicks
) {
  const ranks = [
    game.homeRank,
    game.awayRank,
  ].filter((rank) => rank != null);

  const bestRank =
    ranks.length > 0
      ? Math.min(...ranks)
      : 99;
  const rankSum =
    ranks.length > 0
      ? ranks.reduce(
          (sum, rank) => sum + rank,
          0
        )
      : 198;
  const userBoost =
    gameInvolvesUserPick(
      game,
      userPicks
    )
      ? -1000
      : 0;

  return (
    userBoost + bestRank * 100 + rankSum
  );
}

function sortByImportance(
  games,
  userPicks
) {
  return [...games].sort(
    (a, b) =>
      rankingImportance(a, userPicks) -
      rankingImportance(b, userPicks)
  );
}

export function buildGameSections(
  games,
  userPicks
) {
  const eligible = (games ?? []).filter(
    (game) => {
      const hasRank =
        gameHasRankedTeam(game);
      const hasUserTeam =
        gameInvolvesUserPick(
          game,
          userPicks
        );

      return hasRank || hasUserTeam;
    }
  );

  const yourTeams = sortByImportance(
    eligible.filter((game) =>
      gameInvolvesUserPick(
        game,
        userPicks
      )
    ),
    userPicks
  );

  const yourTeamIds = new Set(
    yourTeams.map((game) => game.id)
  );

  const top25 = sortByImportance(
    eligible
      .filter(
        (game) =>
          gameHasRankedTeam(game) &&
          !yourTeamIds.has(game.id)
      )
      .slice(0, MAX_TOP25_GAMES),
    userPicks
  );

  return {
    yourTeams,
    top25,
  };
}

export function formatKickoffTime(
  kickoff
) {
  if (!kickoff) {
    return "TBD";
  }

  const date = new Date(kickoff);

  if (Number.isNaN(date.getTime())) {
    return "TBD";
  }

  return new Intl.DateTimeFormat(
    undefined,
    {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }
  ).format(date);
}

export function formatSpread(game) {
  if (
    game.spread == null ||
    Number.isNaN(Number(game.spread))
  ) {
    return null;
  }

  const spread = Number(game.spread);

  if (spread === 0) {
    return "EVEN";
  }

  if (spread < 0) {
    return `${game.homeTeam} ${spread}`;
  }

  return `${game.awayTeam} +${spread}`;
}

export function getUserPickTeamsInGame(
  game,
  userPicks
) {
  const matches = [];

  const home = canonicalTeamName(
    game.homeTeam
  );
  const away = canonicalTeamName(
    game.awayTeam
  );

  if (userPicks.has(home)) {
    matches.push(game.homeTeam);
  }

  if (userPicks.has(away)) {
    matches.push(game.awayTeam);
  }

  return matches;
}

export function teamInitials(team) {
  if (!team) {
    return "?";
  }

  const words = String(team)
    .trim()
    .split(/\s+/);

  if (words.length >= 2) {
    return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
  }

  return String(team)
    .slice(0, 2)
    .toUpperCase();
}
