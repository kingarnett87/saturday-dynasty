import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";

import { db } from "../firebase";
import { getSeasonYear } from "./seasonConfig";
import {
  computeDesiredDemoCount,
  DEFAULT_DEMO_TARGET,
  generateDemoPlayers,
  isDemoMember,
  isDemoPopulationEmail,
} from "./demoUserGenerator";

function splitMembers(membersSnapshot) {
  const realMembers = [];
  const demoMembers = [];

  for (const memberDoc of membersSnapshot.docs) {
    const memberData =
      memberDoc.data();

    if (isDemoMember(memberData)) {
      demoMembers.push({
        id: memberDoc.id,
        ref: memberDoc.ref,
        data: memberData,
      });
    } else {
      realMembers.push({
        id: memberDoc.id,
        ref: memberDoc.ref,
        data: memberData,
      });
    }
  }

  return {
    realMembers,
    demoMembers,
  };
}

function buildDemoMemberDocument(player) {
  return {
    email: player.email,
    username: player.displayName,
    displayName: player.displayName,
    memberType: "demo",
    isDemo: true,
    joinedWeek: 1,
    joinedAt: serverTimestamp(),
    createdBy: "system",
    avatarSeed: player.avatarSeed,
    favoriteConference:
      player.favoriteConference,
    favoriteTeam: player.favoriteTeam,
    personality: player.personality,
    skill: player.skill,
    season: player.season,
    secTeam: player.secTeam,
    bigTenTeam: player.bigTenTeam,
    accTeam: player.accTeam,
    big12Team: player.big12Team,
    g5Team: player.g5Team,
    armyScore: player.armyScore,
    navyScore: player.navyScore,
    totalPoints: 0,
    weekPoints: 0,
    demoPopulationManaged: true,
  };
}

export async function removeDemoMember({
  leagueId,
  memberId,
  email,
}) {
  const leagueRef = doc(
    db,
    "leagues",
    leagueId
  );
  const memberRef = doc(
    db,
    "leagues",
    leagueId,
    "members",
    memberId
  );

  await deleteDoc(memberRef);

  if (email) {
    await updateDoc(leagueRef, {
      members: arrayRemove(email),
    });
  }
}

export async function removeOneDemoMember(
  leagueId
) {
  const membersSnapshot =
    await getDocs(
      collection(
        db,
        "leagues",
        leagueId,
        "members"
      )
    );

  const { demoMembers } =
    splitMembers(membersSnapshot);

  if (demoMembers.length === 0) {
    return null;
  }

  const target =
    demoMembers[
      demoMembers.length - 1
    ];

  await removeDemoMember({
    leagueId,
    memberId: target.id,
    email: target.data.email,
  });

  return target.id;
}

async function resolveOfficialLeagueId(
  leagueId
) {
  if (leagueId) {
    return leagueId;
  }

  const flagshipSettings =
    await getDoc(
      doc(db, "settings", "flagship")
    );

  return (
    flagshipSettings.data()?.leagueId ||
    null
  );
}

export async function syncOfficialLeagueDemoPopulation({
  leagueId = null,
  targetCount = DEFAULT_DEMO_TARGET,
  season = getSeasonYear("live"),
} = {}) {
  const officialLeagueId =
    await resolveOfficialLeagueId(
      leagueId
    );

  if (!officialLeagueId) {
    throw new Error(
      "Official Full Season Pick league not found."
    );
  }

  const leagueSnapshot = await getDoc(
    doc(db, "leagues", officialLeagueId)
  );

  if (!leagueSnapshot.exists()) {
    throw new Error(
      "Official Full Season Pick league not found."
    );
  }

  const officialLeague = {
    id: leagueSnapshot.id,
    ...leagueSnapshot.data(),
  };
  const resolvedLeagueId =
    officialLeague.id;
  const leagueRef = doc(
    db,
    "leagues",
    resolvedLeagueId
  );
  const membersSnapshot =
    await getDocs(
      collection(
        db,
        "leagues",
        resolvedLeagueId,
        "members"
      )
    );

  const { realMembers, demoMembers } =
    splitMembers(membersSnapshot);
  const desiredDemoCount =
    computeDesiredDemoCount(
      realMembers.length,
      targetCount
    );
  const existingDemoIds = new Set(
    demoMembers.map(
      (member) => member.id
    )
  );
  let removed = 0;
  let added = 0;

  if (
    demoMembers.length >
    desiredDemoCount
  ) {
    const removeCount =
      demoMembers.length -
      desiredDemoCount;
    const toRemove = demoMembers
      .slice(-removeCount)
      .reverse();

    for (const member of toRemove) {
      await removeDemoMember({
        leagueId: resolvedLeagueId,
        memberId: member.id,
        email: member.data.email,
      });
      removed += 1;
    }
  }

  if (
    demoMembers.length - removed <
    desiredDemoCount
  ) {
    const need =
      desiredDemoCount -
      (demoMembers.length - removed);
    const generated = generateDemoPlayers(
      {
        season,
        count: need,
        seed:
          season * 10000 +
          realMembers.length +
          demoMembers.length,
      }
    ).filter(
      (player) =>
        !existingDemoIds.has(
          player.memberId
        )
    );

    let batch = writeBatch(db);
    let batchCount = 0;
    const newEmails = [];

    for (const player of generated) {
      batch.set(
        doc(
          db,
          "leagues",
          resolvedLeagueId,
          "members",
          player.memberId
        ),
        buildDemoMemberDocument(
          player
        )
      );
      newEmails.push(player.email);
      added += 1;
      batchCount += 1;

      if (batchCount >= 450) {
        await batch.commit();
        batch = writeBatch(db);
        batchCount = 0;
      }
    }

    if (batchCount > 0) {
      await batch.commit();
    }

    if (newEmails.length > 0) {
      await updateDoc(leagueRef, {
        members: arrayUnion(
          ...newEmails
        ),
      });
    }
  }

  return {
    leagueId: resolvedLeagueId,
    leagueName:
      officialLeague.leagueName,
    realMembers: realMembers.length,
    demoMembersBefore:
      demoMembers.length,
    desiredDemoCount,
    removed,
    added,
    finalDemoCount:
      demoMembers.length -
      removed +
      added,
  };
}

export async function handleRealMemberJoinedOfficialLeague(
  leagueId
) {
  if (!leagueId) {
    return null;
  }

  return syncOfficialLeagueDemoPopulation();
}

export function countRealLeagueMembers(
  memberDocs
) {
  return memberDocs.filter(
    (memberDoc) =>
      !isDemoMember(memberDoc.data())
  ).length;
}

export function countNonDemoEmails(
  emails = []
) {
  return emails.filter(
    (email) =>
      !isDemoPopulationEmail(email)
  ).length;
}
