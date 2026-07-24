const test = require("node:test");
const assert = require("node:assert/strict");

const {
  generateDemoPlayers,
  generateDemoSeasonPicks,
  generateDemoWeeklyPicks,
  buildAvatarSeed,
  computeDesiredDemoCount,
  isDemoMember,
  createSeededRandom,
} = require("../shared/demoUserGenerator.cjs");

const { ALL_FBS_TEAMS } = require("../shared/demoTeamsData.cjs");

test("generateDemoPlayers creates requested unique players", () => {
  const players = generateDemoPlayers({
    season: 2026,
    count: 200,
    seed: 2026200,
  });

  assert.equal(players.length, 200);

  const names = new Set(
    players.map(
      (player) => player.displayName
    )
  );

  assert.equal(names.size, 200);

  for (const player of players) {
    assert.equal(player.memberType, "demo");
    assert.equal(player.isDemo, true);
    assert.equal(player.joinedWeek, 1);
    assert.equal(player.createdBy, "system");
    assert.equal(
      player.avatarSeed,
      buildAvatarSeed(player.displayName)
    );
    assert.ok(player.skill >= 55);
    assert.ok(player.skill <= 95);
    assert.ok(player.favoriteTeam);
    assert.ok(player.secTeam);
    assert.ok(player.bigTenTeam);
    assert.ok(player.accTeam);
    assert.ok(player.big12Team);
    assert.ok(player.g5Team);
  }
});

test("usernames use varied digit placement patterns", () => {
  const players = generateDemoPlayers({
    season: 2027,
    count: 40,
    seed: 99,
  });

  const patterns = new Set(
    players.map((player) => {
      const match = player.displayName.match(
        /(\d+)$|(\d)_(\d)|^(\d+)/
      );
      return match
        ? match[0]
        : "embedded";
    })
  );

  assert.ok(patterns.size >= 3);
});

test("favorite teams are distributed across the full FBS pool", () => {
  const players = generateDemoPlayers({
    season: 2026,
    count: 200,
    seed: 1,
  });
  const favorites = new Set(
    players.map(
      (player) => player.favoriteTeam
    )
  );

  assert.ok(
    favorites.size >
      ALL_FBS_TEAMS.length * 0.5
  );
});

test("personalities produce different season picks", () => {
  const random =
    createSeededRandom(42);
  const favoritePlayer = {
    personality: "favorite_picker",
    skill: 90,
    favoriteTeam: "Georgia",
  };
  const chaosPlayer = {
    personality: "chaos",
    skill: 60,
    favoriteTeam: "Akron",
  };

  const favoritePicks =
    generateDemoSeasonPicks({
      player: favoritePlayer,
      random,
    });
  const chaosPicks =
    generateDemoSeasonPicks({
      player: chaosPlayer,
      random: createSeededRandom(43),
    });

  assert.notDeepEqual(
    favoritePicks,
    chaosPicks
  );
});

test("weekly picks follow personality bias", () => {
  const games = [
    {
      id: "g1",
      week: 3,
      homeTeam: "Georgia",
      awayTeam: "Clemson",
      spread: -7,
    },
  ];
  const favoritePick =
    generateDemoWeeklyPicks({
      player: {
        personality: "favorite_picker",
        skill: 88,
      },
      week: 3,
      games,
      random: () => 0.1,
    })[0].pick;

  assert.equal(favoritePick, "Georgia");
});

test("replacement logic computes desired demo count", () => {
  assert.equal(
    computeDesiredDemoCount(0, 200),
    200
  );
  assert.equal(
    computeDesiredDemoCount(50, 200),
    150
  );
  assert.equal(
    computeDesiredDemoCount(200, 200),
    0
  );
  assert.equal(
    computeDesiredDemoCount(250, 200),
    0
  );
});

test("isDemoMember identifies demo population records", () => {
  assert.equal(
    isDemoMember({
      isDemo: true,
      email: "demo_2026_test@demo.population.saturdaydynasty.internal",
    }),
    true
  );
  assert.equal(
    isDemoMember({
      email: "real@example.com",
    }),
    false
  );
});

test("generator accepts reusable season parameter", () => {
  const players2026 = generateDemoPlayers({
    season: 2026,
    count: 5,
    seed: 5,
  });
  const players2028 = generateDemoPlayers({
    season: 2028,
    count: 5,
    seed: 5,
  });

  assert.notDeepEqual(
    players2026.map(
      (player) => player.memberId
    ),
    players2028.map(
      (player) => player.memberId
    )
  );
});
