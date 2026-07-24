const {
  FieldValue,
} = require("firebase-admin/firestore");

const ROSTER_TIMEZONE =
  "America/New_York";
const LIVE_SEASON_YEAR = 2026;
const LIVE_MAX_WEEK = 13;

const LIVE_WEEK_1_POLLING = {
  year: 2026,
  startMonth: 9,
  startDay: 7,
  startHour: 23,
  startMinute: 59,
  endMonth: 9,
  endDay: 13,
  endHour: 3,
  endMinute: 0,
};

const {
  filterEligibleScores,
  isWeeklyPickLeague,
} = require("../shared/memberJoinScoring.cjs");

const MEMBER_PICK_FIELDS = [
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

function isStandardLiveScorePollingWindow(
  now = new Date()
) {
  const weekday =
    getETWeekday(now);
  const { hour, minute } =
    toETDateParts(now);

  if (weekday === 0 && hour < 3) {
    return true;
  }

  if (weekday >= 3) {
    return true;
  }

  if (weekday === 2) {
    return (
      hour > 21 ||
      (hour === 21 && minute >= 0)
    );
  }

  return false;
}

function getWeek1PollingBounds() {
  const config =
    LIVE_WEEK_1_POLLING;

  return {
    start: etToDate(
      config.year,
      config.startMonth,
      config.startDay,
      config.startHour,
      config.startMinute,
      0
    ),
    end: etToDate(
      config.year,
      config.endMonth,
      config.endDay,
      config.endHour,
      config.endMinute,
      0
    ),
  };
}

function isWeek1LiveScorePollingWindow(
  now = new Date()
) {
  const { start, end } =
    getWeek1PollingBounds();

  return (
    now >= start && now < end
  );
}

function isWithinLiveScorePollingWindow(
  now = new Date(),
  currentWeek = null
) {
  if (
    Number(currentWeek) === 1 &&
    isWeek1LiveScorePollingWindow(now)
  ) {
    return true;
  }

  return isStandardLiveScorePollingWindow(
    now
  );
}

function shouldAdvanceWeekAfterScoreRun(
  now = new Date()
) {
  const weekday =
    getETWeekday(now);
  const { hour, minute } =
    toETDateParts(now);

  return (
    weekday === 0 &&
    hour === 3 &&
    minute < 5
  );
}

function normalizeTeam(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function teamsMatch(
  left,
  right
) {
  return (
    normalizeTeam(left) ===
    normalizeTeam(right)
  );
}

function getMemberTeams(memberData) {
  return MEMBER_PICK_FIELDS.map(
    (field) =>
      memberData?.[field] || ""
  ).filter(Boolean);
}

function scoreMatchesMember(
  score,
  memberTeams
) {
  return memberTeams.some((team) =>
    teamsMatch(team, score.team)
  );
}

async function processLeagueScoresCore(
  firestore,
  processedWeek
) {
  const [
    leaguesSnapshot,
    scoresSnapshot,
  ] = await Promise.all([
    firestore.collection("leagues").get(),
    firestore
      .collection("teamScores")
      .get(),
  ]);

  const scores = scoresSnapshot.docs.map(
    (docSnap) => docSnap.data()
  );

  let leaguesProcessed = 0;
  let membersUpdated = 0;

  for (const leagueDoc of leaguesSnapshot.docs) {
    const leagueId = leagueDoc.id;
    const leagueData = leagueDoc.data() || {};
    const applyJoinEligibility =
      isWeeklyPickLeague(leagueData);
    const membersSnapshot =
      await firestore
        .collection(
          `leagues/${leagueId}/members`
        )
        .get();

    const updatedMembers = [];

    for (const memberDoc of membersSnapshot.docs) {
      const memberData =
        memberDoc.data();
      const memberTeams =
        getMemberTeams(memberData);

      let totalPoints = 0;

      const eligibleScores =
        applyJoinEligibility
          ? filterEligibleScores(
              scores.filter((score) =>
                scoreMatchesMember(
                  score,
                  memberTeams
                )
              ),
              memberData
            )
          : scores.filter((score) =>
              scoreMatchesMember(
                score,
                memberTeams
              )
            );

      for (const score of eligibleScores) {
        totalPoints +=
          Number(score.points) || 0;
      }

      updatedMembers.push({
        id: memberDoc.id,
        totalPoints,
        memberData,
      });
    }

    updatedMembers.sort(
      (left, right) =>
        (right.totalPoints || 0) -
        (left.totalPoints || 0)
    );

    const ranks = new Map();
    updatedMembers.forEach(
      (member, index) => {
        ranks.set(
          member.id,
          index + 1
        );
      }
    );

    const batch =
      firestore.batch();

    for (const member of updatedMembers) {
      const currentRank =
        ranks.get(member.id) ?? null;
      const previousRank =
        member.memberData
          ?.currentRank ?? null;

      batch.update(
        firestore.doc(
          `leagues/${leagueId}/members/${member.id}`
        ),
        {
          totalPoints:
            member.totalPoints,
          currentRank,
          previousRank,
          rankMovement:
            previousRank != null &&
            currentRank != null
              ? previousRank -
                currentRank
              : 0,
        }
      );

      membersUpdated += 1;
    }

    await batch.commit();
    leaguesProcessed += 1;
  }

  return {
    leaguesProcessed,
    membersUpdated,
    processedWeek,
  };
}

async function writeImportedTeamScores(
  firestore,
  results,
  weekNumber
) {
  const existingSnapshot =
    await firestore
      .collection("teamScores")
      .where("week", "==", weekNumber)
      .get();

  const batch =
    firestore.batch();

  for (const docSnap of existingSnapshot.docs) {
    batch.delete(docSnap.ref);
  }

  for (const result of results) {
    const ref = firestore
      .collection("teamScores")
      .doc();

    batch.set(ref, {
      team: result.team,
      week: result.week,
      points: result.points,
      breakdown:
        result.breakdown || null,
      opponent:
        result.opponent || null,
      teamScore:
        result.teamScore ?? null,
      opponentScore:
        result.opponentScore ??
        null,
      updatedAt:
        FieldValue.serverTimestamp(),
    });
  }

  await batch.commit();
}

async function runLiveScoreAutomation({
  firestore,
  importWeekResultsCore,
  apiKey,
  now = new Date(),
}) {
  const systemRef =
    firestore.doc("settings/system");
  const systemSnap =
    await systemRef.get();
  const systemData =
    systemSnap.data() || {};

  if (systemData.mode !== "live") {
    return {
      skipped: "not-live-mode",
    };
  }

  const week = Number(
    systemData.currentWeek ?? 1
  );

  if (
    !isWithinLiveScorePollingWindow(
      now,
      week
    )
  ) {
    return {
      skipped:
        "outside-live-score-window",
      week,
    };
  }

  const year = LIVE_SEASON_YEAR;
  const imported =
    await importWeekResultsCore(
      year,
      week,
      apiKey
    );

  await writeImportedTeamScores(
    firestore,
    imported.results || [],
    week
  );

  const processed =
    await processLeagueScoresCore(
      firestore,
      week
    );

  const advanceWeek =
    shouldAdvanceWeekAfterScoreRun(
      now
    ) && week < LIVE_MAX_WEEK;

  const patch = {
    lastImportWeek: week,
    lastProcessedWeek: week,
    lastAutoScoreRunAt:
      FieldValue.serverTimestamp(),
    lastAutoScoreWeek: week,
  };

  if (imported.armyNavyResult) {
    patch.armyNavyResult = {
      ...imported.armyNavyResult,
      year,
      week,
      importedAt:
        now.toISOString(),
    };
  }

  if (advanceWeek) {
    patch.currentWeek = week + 1;
  }

  await systemRef.set(patch, {
    merge: true,
  });

  return {
    week,
    importedCount:
      imported.results?.length || 0,
    advanced: advanceWeek,
    processed,
  };
}

module.exports = {
  isWithinLiveScorePollingWindow,
  shouldAdvanceWeekAfterScoreRun,
  processLeagueScoresCore,
  writeImportedTeamScores,
  runLiveScoreAutomation,
};
