const test = require("node:test");
const assert = require("node:assert/strict");

const {
  mapMemberDocToLeaderboardPlayer,
  LEADERBOARD_PAGE_SIZE,
  LEADERBOARD_ORDER_FIELD,
  LEADERBOARD_ORDER_DIRECTION,
} = require("../shared/leaderboardQuery.cjs");

test("leaderboard page size defaults to 25", () => {
  assert.equal(
    LEADERBOARD_PAGE_SIZE,
    25
  );
});

test("leaderboard pagination orders by currentRank ascending", () => {
  assert.equal(
    LEADERBOARD_ORDER_FIELD,
    "currentRank"
  );
  assert.equal(
    LEADERBOARD_ORDER_DIRECTION,
    "asc"
  );
});

test("leaderboard player uses stored rank and points", () => {
  const player =
    mapMemberDocToLeaderboardPlayer({
      memberUid: "user-1",
      memberData: {
        username: "GridironGuru24",
        email: "user@example.com",
        totalPoints: 142,
        currentRank: 214,
        rankMovement: 3,
        secTeam: "Georgia",
      },
      leagueOwnerEmail:
        "owner@example.com",
      hideOwner: false,
    });

  assert.equal(player.id, "user-1");
  assert.equal(
    player.totalPoints,
    142
  );
  assert.equal(
    player.currentRank,
    214
  );
  assert.equal(
    player.rankMovement,
    3
  );
  assert.equal(
    player.isOwner,
    false
  );
});

test("official league hides owner badge on leaderboard rows", () => {
  const player =
    mapMemberDocToLeaderboardPlayer({
      memberUid: "owner-1",
      memberData: {
        email: "owner@example.com",
        totalPoints: 99,
        currentRank: 1,
      },
      leagueOwnerEmail:
        "owner@example.com",
      hideOwner: true,
    });

  assert.equal(
    player.isOwner,
    false
  );
});

test("legacy members without currentRank receive page fallback ranks", () => {
  const pageOnePlayer =
    mapMemberDocToLeaderboardPlayer({
      memberUid: "user-1",
      memberData: {
        username: "LegacyPlayer",
        totalPoints: 42,
      },
      leagueOwnerEmail: null,
      hideOwner: false,
    });

  assert.equal(
    pageOnePlayer.currentRank,
    null
  );
  assert.equal(
    pageOnePlayer.totalPoints,
    42
  );
});

test("demo members skip profile fetch requirement", () => {
  const player =
    mapMemberDocToLeaderboardPlayer({
      memberUid: "demo_1",
      memberData: {
        isDemo: true,
        displayName:
          "SaturdaySniper19",
        totalPoints: 55,
        currentRank: 12,
      },
      leagueOwnerEmail: null,
      hideOwner: false,
    });

  assert.equal(
    player.username,
    "SaturdaySniper19"
  );
  assert.equal(
    player.needsProfile,
    false
  );
});

test("your rank card keeps authenticated member id on mapped player", () => {
  const player =
    mapMemberDocToLeaderboardPlayer({
      memberUid: "auth-user-1",
      memberData: {
        username: "CoachArnett87",
        totalPoints: 88,
        currentRank: 12,
      },
      leagueOwnerEmail: null,
      hideOwner: false,
    });

  assert.equal(
    player.id,
    "auth-user-1"
  );
  assert.equal(
    player.username,
    "CoachArnett87"
  );
  assert.equal(
    player.currentRank,
    12
  );
});
