const {
  FieldValue,
} = require("firebase-admin/firestore");

const {
  getSeasonKickoffDate,
  isRosterWindowOpen,
} = require("../shared/weeklyPickLock.cjs");

const CONFERENCE_PICK_FIELDS = [
  "secTeam",
  "bigTenTeam",
  "accTeam",
  "big12Team",
  "g5Team",
];

function hasCompleteTeamPicks(
  memberData = {}
) {
  return CONFERENCE_PICK_FIELDS.every(
    (field) =>
      Boolean(
        String(
          memberData[field] || ""
        ).trim()
      )
  );
}

function isArmyNavyLockedByKickoff(
  now = new Date()
) {
  return (
    now >=
    getSeasonKickoffDate()
  );
}

function buildConferenceLockFields() {
  return {
    picksLocked: true,
    picksLockedAt:
      FieldValue.serverTimestamp(),
    teamsLocked: true,
    canEditTeams: false,
    fullSeasonAcknowledged: true,
  };
}

function buildArmyNavyLockFields() {
  return {
    armyNavyLocked: true,
    armyNavyLockedAt:
      FieldValue.serverTimestamp(),
  };
}

async function resolveFlagshipLeagueId(
  firestore
) {
  const settingsSnap =
    await firestore
      .doc("settings/flagship")
      .get();

  if (settingsSnap.exists) {
    const leagueId =
      settingsSnap.data()
        ?.leagueId;

    if (leagueId) {
      return leagueId;
    }
  }

  const leaguesSnap =
    await firestore
      .collection("leagues")
      .where(
        "officialLeague",
        "==",
        true
      )
      .limit(1)
      .get();

  if (leaguesSnap.empty) {
    return null;
  }

  return leaguesSnap.docs[0].id;
}

async function enforcePickLocksCore(
  firestore,
  now = new Date()
) {
  const systemSnap =
    await firestore
      .doc("settings/system")
      .get();
  const systemData =
    systemSnap.data() || {};

  if (systemData.mode === "beta") {
    return {
      skipped: "beta-mode",
    };
  }

  const leagueId =
    await resolveFlagshipLeagueId(
      firestore
    );

  if (!leagueId) {
    return {
      skipped: "no-flagship-league",
    };
  }

  const rosterPickOverride =
    systemData.rosterPickOverride ||
    "auto";
  const currentWeek = Number(
    systemData.currentWeek ?? 1
  );
  const systemArmyNavyLocked =
    systemData.armyNavyLocked ===
    true;
  const kickoffReached =
    isArmyNavyLockedByKickoff(
      now
    );
  const conferenceDeadlineReached =
    rosterPickOverride ===
      "locked" ||
    !isRosterWindowOpen(now, {
      mode: "live",
      currentWeek,
      rosterPickOverride,
    });

  let membersUpdated = 0;
  let conferenceLocks = 0;
  let armyNavyLocks = 0;

  if (
    kickoffReached &&
    !systemArmyNavyLocked
  ) {
    await firestore
      .doc("settings/system")
      .set(
        {
          armyNavyLocked: true,
          armyNavyLockedAt:
            FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
  }

  const membersSnap =
    await firestore
      .collection(
        "leagues"
      )
      .doc(leagueId)
      .collection("members")
      .get();

  let batch =
    firestore.batch();
  let batchCount = 0;

  for (const memberDoc of membersSnap.docs) {
    const memberData =
      memberDoc.data() || {};
    const patch = {};

    if (
      conferenceDeadlineReached &&
      hasCompleteTeamPicks(
        memberData
      ) &&
      memberData.picksLocked !==
        true
    ) {
      Object.assign(
        patch,
        buildConferenceLockFields()
      );
      conferenceLocks += 1;
    }

    if (
      (kickoffReached ||
        systemArmyNavyLocked) &&
      memberData.armyNavyLocked !==
        true
    ) {
      Object.assign(
        patch,
        buildArmyNavyLockFields()
      );
      armyNavyLocks += 1;
    }

    if (
      Object.keys(patch).length ===
      0
    ) {
      continue;
    }

    batch.update(
      memberDoc.ref,
      patch
    );
    batchCount += 1;
    membersUpdated += 1;

    if (batchCount >= 450) {
      await batch.commit();
      batch = firestore.batch();
      batchCount = 0;
    }
  }

  if (batchCount > 0) {
    await batch.commit();
  }

  return {
    leagueId,
    membersUpdated,
    conferenceLocks,
    armyNavyLocks,
    kickoffReached,
    conferenceDeadlineReached,
  };
}

module.exports = {
  CONFERENCE_PICK_FIELDS,
  getSeasonKickoffDate,
  isArmyNavyLockedByKickoff,
  enforcePickLocksCore,
};
