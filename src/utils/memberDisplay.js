import {
  doc,
  getDoc,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  resolvePublicDisplayName,
} from "./publicDisplay";
import {
  isDemoMember,
} from "./demoUserGenerator";

export async function fetchUserProfile(
  uid
) {
  if (!uid) {
    return null;
  }

  try {
    const userDoc = await getDoc(
      doc(db, "users", uid)
    );

    return userDoc.exists()
      ? userDoc.data()
      : null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export function resolveMemberDisplayName({
  memberUid,
  memberData,
  userData,
}) {
  if (isDemoMember(memberData)) {
    return (
      memberData.displayName ||
      memberData.username ||
      "Demo Player"
    );
  }

  return resolvePublicDisplayName(
    {
      username:
        userData?.username ||
        memberData?.username,
      uid: memberUid,
      fallback: "Player",
    }
  );
}

export async function buildMemberDisplayRecord({
  memberUid,
  memberData,
  leagueOwnerEmail,
}) {
  const userData =
    await fetchUserProfile(
      memberUid
    );

  const username =
    resolveMemberDisplayName({
      memberUid,
      memberData,
      userData,
    });

  return {
    id: memberUid,
    username,
    city: userData?.city || "",
    state: userData?.state || "",
    isOwner:
      memberData?.email ===
      leagueOwnerEmail,
    totalPoints:
      memberData?.totalPoints ||
      0,
    secTeam:
      memberData?.secTeam || "",
    bigTenTeam:
      memberData?.bigTenTeam ||
      "",
    accTeam:
      memberData?.accTeam || "",
    big12Team:
      memberData?.big12Team ||
      "",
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
      memberData?.rankMovement ??
      0,
  };
}
