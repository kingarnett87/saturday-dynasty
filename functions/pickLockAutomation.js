const {
  FieldValue,
} = require("firebase-admin/firestore");

const ROSTER_TIMEZONE =
  "America/New_York";

const SEASON_KICKOFF_ET = {
  year: 2026,
  month: 8,
  day: 29,
  hour: 12,
  minute: 0,
};

const CONFERENCE_PICK_FIELDS = [
  "secTeam",
  "bigTenTeam",
  "accTeam",
  "big12Team",
  "g5Team",
];

function toETDateParts(date) {
  const parts =
    new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone:
          ROSTER_TIMEZONE,
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
        hour12: false,
      }
    ).formatToParts(date);

  const value = (type) =>
    Number(
      parts.find(
        (part) =>
          part.type === type
      )?.value
    );

  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
    hour:
      value("hour") % 24,
    minute: value("minute"),
    second: value("second"),
  };
}

function getETWeekday(date) {
  const weekday =
    new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone:
          ROSTER_TIMEZONE,
        weekday: "short",
      }
    ).format(date);

  const map = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return map[weekday];
}

function etToDate(
  year,
  month,
  day,
  hour,
  minute,
  second = 0
) {
  const want = {
    year,
    month,
    day,
    hour,
    minute,
    second,
  };

  let utc = Date.UTC(
    year,
    month - 1,
    day,
    hour + 5,
    minute,
    second
  );

  for (
    let attempt = 0;
    attempt < 6;
    attempt += 1
  ) {
    const got =
      toETDateParts(
        new Date(utc)
      );

    if (
      got.year ===
        want.year &&
      got.month ===
        want.month &&
      got.day ===
        want.day &&
      got.hour ===
        want.hour &&
      got.minute ===
        want.minute &&
      got.second ===
        want.second
    ) {
      return new Date(utc);
    }

    const gotValue = Date.UTC(
      got.year,
      got.month - 1,
      got.day,
      got.hour,
      got.minute,
      got.second
    );

    const wantValue = Date.UTC(
      want.year,
      want.month - 1,
      want.day,
      want.hour,
      want.minute,
      want.second
    );

    utc -=
      gotValue - wantValue;
  }

  return new Date(utc);
}

function shiftETDate(
  year,
  month,
  day,
  dayOffset
) {
  const anchor = etToDate(
    year,
    month,
    day,
    12,
    0,
    0
  );

  const shifted = new Date(
    anchor.getTime() +
      dayOffset *
        86400000
  );

  const parts =
    toETDateParts(shifted);

  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
  };
}

function getSeasonKickoffDate() {
  return etToDate(
    SEASON_KICKOFF_ET.year,
    SEASON_KICKOFF_ET.month,
    SEASON_KICKOFF_ET.day,
    SEASON_KICKOFF_ET.hour,
    SEASON_KICKOFF_ET.minute,
    0
  );
}

function isRosterWindowOpen(
  now = new Date()
) {
  const weekday =
    getETWeekday(now);
  const parts =
    toETDateParts(now);

  const sunday = shiftETDate(
    parts.year,
    parts.month,
    parts.day,
    -weekday
  );

  const tuesday = shiftETDate(
    sunday.year,
    sunday.month,
    sunday.day,
    2
  );

  const windowStart = etToDate(
    sunday.year,
    sunday.month,
    sunday.day,
    3,
    0,
    0
  );
  const windowEnd = etToDate(
    tuesday.year,
    tuesday.month,
    tuesday.day,
    21,
    0,
    0
  );

  return (
    now >= windowStart &&
    now <= windowEnd
  );
}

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
    !isRosterWindowOpen(now);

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
