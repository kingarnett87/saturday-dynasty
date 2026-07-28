const {
  isDemoMember,
} = require("./demoUserGenerator.cjs");

const LEADERBOARD_PAGE_SIZE = 25;
const LEADERBOARD_ORDER_FIELD =
  "currentRank";
const LEADERBOARD_ORDER_DIRECTION =
  "asc";

function mapMemberDocToLeaderboardPlayer({
  memberUid,
  memberData,
  leagueOwnerEmail,
  hideOwner = false,
}) {
  const username = isDemoMember(
    memberData
  )
    ? memberData.displayName ||
      memberData.username ||
      "Demo Player"
    : memberData?.username ||
      "Player";

  return {
    id: memberUid,
    username,
    city: "",
    state: "",
    photoURL: "",
    isOwner: hideOwner
      ? false
      : memberData?.email ===
        leagueOwnerEmail,
    totalPoints: Number(
      memberData?.totalPoints || 0
    ),
    secTeam:
      memberData?.secTeam || "",
    bigTenTeam:
      memberData?.bigTenTeam || "",
    accTeam:
      memberData?.accTeam || "",
    big12Team:
      memberData?.big12Team || "",
    g5Team:
      memberData?.g5Team || "",
    armyScore:
      memberData?.armyScore,
    navyScore:
      memberData?.navyScore,
    currentRank:
      memberData?.currentRank ??
      null,
    previousRank:
      memberData?.previousRank ??
      null,
    rankMovement:
      memberData?.rankMovement ?? 0,
    joinedWeek:
      memberData?.joinedWeek ?? null,
    needsProfile:
      !isDemoMember(memberData),
  };
}

module.exports = {
  LEADERBOARD_PAGE_SIZE,
  LEADERBOARD_ORDER_FIELD,
  LEADERBOARD_ORDER_DIRECTION,
  mapMemberDocToLeaderboardPlayer,
};
