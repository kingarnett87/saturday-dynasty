import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  isDemoMember,
} from "./demoUserGenerator";
import {
  resolveMemberDisplayName,
  fetchUserProfile,
} from "./memberDisplay";

export const LEADERBOARD_PAGE_SIZE = 25;
export const LEADERBOARD_ORDER_FIELD =
  "currentRank";
export const LEADERBOARD_ORDER_DIRECTION =
  "asc";

export function mapMemberDocToLeaderboardPlayer({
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

export function mapMemberDocToYourRankCard({
  memberUid,
  memberData,
  userData = null,
}) {
  const player =
    mapMemberDocToLeaderboardPlayer({
      memberUid,
      memberData,
      leagueOwnerEmail: null,
      hideOwner: false,
    });

  player.id = memberUid;

  if (userData) {
    player.username =
      resolveMemberDisplayName({
        memberUid,
        memberData,
        userData,
      });
    player.city =
      userData.city || "";
    player.state =
      userData.state || "";
    player.photoURL =
      userData.photoURL || "";
  }

  return player;
}

export async function fetchAuthenticatedMemberRank({
  leagueId,
  authUid,
}) {
  if (!leagueId || !authUid) {
    return null;
  }

  const memberDoc = await getDoc(
    doc(
      db,
      "leagues",
      leagueId,
      "members",
      authUid
    )
  );

  if (!memberDoc.exists()) {
    return null;
  }

  const memberData =
    memberDoc.data();

  if (
    memberData?.uid &&
    memberData.uid !== authUid
  ) {
    console.warn(
      "[Leaderboard] member uid mismatch",
      {
        authUid,
        memberUid:
          memberData.uid,
      }
    );
  }

  const userData =
    await fetchUserProfile(authUid);

  return mapMemberDocToYourRankCard({
    memberUid: authUid,
    memberData,
    userData,
  });
}

export async function fetchLeaderboardPage({
  leagueId,
  pageSize = LEADERBOARD_PAGE_SIZE,
  lastVisibleDoc = null,
}) {
  const membersRef = collection(
    db,
    "leagues",
    leagueId,
    "members"
  );

  const constraints = [
    orderBy(
      LEADERBOARD_ORDER_FIELD,
      LEADERBOARD_ORDER_DIRECTION
    ),
    limit(pageSize),
  ];

  if (lastVisibleDoc) {
    constraints.splice(
      1,
      0,
      startAfter(lastVisibleDoc)
    );
  }

  const snapshot = await getDocs(
    query(membersRef, ...constraints)
  );

  return {
    docs: snapshot.docs,
    lastVisibleDoc:
      snapshot.docs[
        snapshot.docs.length - 1
      ] ?? null,
    hasMore:
      snapshot.docs.length ===
      pageSize,
  };
}

export async function fetchLeagueDocument(
  leagueId
) {
  const leagueDoc = await getDoc(
    doc(db, "leagues", leagueId)
  );

  if (!leagueDoc.exists()) {
    return null;
  }

  return {
    id: leagueDoc.id,
    ...leagueDoc.data(),
  };
}

export async function fetchCurrentMemberRank({
  leagueId,
  memberUid,
}) {
  return fetchAuthenticatedMemberRank(
    {
      leagueId,
      authUid: memberUid,
    }
  );
}

export async function enrichLeaderboardPlayersWithProfiles(
  players
) {
  if (!players.length) {
    return players;
  }

  const enriched = await Promise.all(
    players.map(async (player) => {
      if (!player.needsProfile) {
        return player;
      }

      const userData =
        await fetchUserProfile(
          player.id
        );

      return {
        ...player,
        username:
          resolveMemberDisplayName({
            memberUid: player.id,
            memberData:
              player.memberData ||
              {},
            userData,
          }),
        city: userData?.city || "",
        state:
          userData?.state || "",
        photoURL:
          userData?.photoURL || "",
      };
    })
  );

  return enriched;
}

export function getLeaderboardMemberCount(
  league
) {
  return (
    league?.members?.length ?? null
  );
}
