import { isBetaMode } from "./systemMode";

const ROSTER_TIMEZONE =
  "America/New_York";

export const SEASON_KICKOFF_ET = {
  year: 2026,
  month: 8,
  day: 29,
  hour: 12,
  minute: 0,
};

export const LIVE_WEEK_1_2026_ROSTER_WINDOW =
  {
    year: 2026,
    openMonth: 9,
    openDay: 7,
    openHour: 23,
    openMinute: 59,
    closeMonth: 9,
    closeDay: 10,
    closeHour: 17,
    closeMinute: 0,
    label:
      "Editable Monday, September 7 at 11:59 PM ET through Thursday, September 10 at 5:00 PM ET",
  };

export const STANDARD_ROSTER_WINDOW_LABEL =
  "Editable Sunday 3:00 AM ET through Tuesday 9:00 PM ET";

export const LIVE_AUTO_SCORE_SCHEDULE = {
  standard: {
    label:
      "Every 5 minutes, Tuesday 9:00 PM ET through Sunday 3:00 AM ET",
    intervalMinutes: 5,
    startDayOfWeek: 2,
    startHour: 21,
    startMinute: 0,
    endDayOfWeek: 0,
    endHour: 3,
    endMinute: 0,
  },
  week1: {
    label:
      "Every 5 minutes, Monday, September 7 at 11:59 PM ET through Sunday 3:00 AM ET",
    intervalMinutes: 5,
    year: 2026,
    month: 9,
    startDay: 7,
    startHour: 23,
    startMinute: 59,
    endDay: 13,
    endHour: 3,
    endMinute: 0,
  },
};

export function toETDateParts(date) {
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

export function getETWeekday(date) {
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

export function etToDate(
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

export function getSeasonKickoffDate() {
  return etToDate(
    SEASON_KICKOFF_ET.year,
    SEASON_KICKOFF_ET.month,
    SEASON_KICKOFF_ET.day,
    SEASON_KICKOFF_ET.hour,
    SEASON_KICKOFF_ET.minute,
    0
  );
}

export function isLiveWeek1(
  mode = "live",
  currentWeek = null
) {
  return (
    !isBetaMode(mode) &&
    Number(currentWeek) === 1
  );
}

function getLiveWeek1WindowBounds() {
  const config =
    LIVE_WEEK_1_2026_ROSTER_WINDOW;

  return {
    windowStart: etToDate(
      config.year,
      config.openMonth,
      config.openDay,
      config.openHour,
      config.openMinute,
      0
    ),
    windowEnd: etToDate(
      config.year,
      config.closeMonth,
      config.closeDay,
      config.closeHour,
      config.closeMinute,
      0
    ),
    windowText: config.label,
  };
}

function getStandardRosterWindowBounds(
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

  return {
    windowStart: etToDate(
      sunday.year,
      sunday.month,
      sunday.day,
      3,
      0,
      0
    ),
    windowEnd: etToDate(
      tuesday.year,
      tuesday.month,
      tuesday.day,
      21,
      0,
      0
    ),
    windowText:
      STANDARD_ROSTER_WINDOW_LABEL,
  };
}

function resolveRosterWindowContext(
  options = {}
) {
  const {
    mode = "live",
    currentWeek = null,
    now = new Date(),
  } = options;

  if (
    isLiveWeek1(
      mode,
      currentWeek
    )
  ) {
    return getLiveWeek1WindowBounds();
  }

  return getStandardRosterWindowBounds(
    now
  );
}

export function getRosterWindowBounds(
  now = new Date(),
  options = {}
) {
  const context =
    resolveRosterWindowContext({
      ...options,
      now,
    });

  return {
    windowStart:
      context.windowStart,
    windowEnd: context.windowEnd,
  };
}

export function getRosterWindowLabel(
  options = {}
) {
  const rosterPickOverride =
    options.rosterPickOverride ||
    "auto";

  if (rosterPickOverride === "locked") {
    return "Locked by administrator";
  }

  if (rosterPickOverride === "unlocked") {
    return "Open by administrator override";
  }

  return resolveRosterWindowContext(
    options
  ).windowText;
}

export function isRosterWindowOpen(
  now = new Date(),
  options = {}
) {
  const {
    windowStart,
    windowEnd,
  } = getRosterWindowBounds(
    now,
    options
  );

  return (
    now >= windowStart &&
    now <= windowEnd
  );
}

export function getNextRosterUnlock(
  now = new Date(),
  options = {}
) {
  const {
    windowStart,
    windowEnd,
  } = getRosterWindowBounds(
    now,
    options
  );

  if (now < windowStart) {
    return windowStart;
  }

  if (now <= windowEnd) {
    return new Date(
      windowEnd.getTime() + 1000
    );
  }

  if (
    isLiveWeek1(
      options.mode,
      options.currentWeek
    )
  ) {
    const nextStandard =
      getStandardRosterWindowBounds(
        new Date(
          windowEnd.getTime() +
            86400000
        )
      );

    if (
      now <
      nextStandard.windowStart
    ) {
      return nextStandard.windowStart;
    }
  }

  const nextStandard =
    getStandardRosterWindowBounds(
      new Date(
        windowStart.getTime() +
          7 * 86400000
      )
    );

  return nextStandard.windowStart;
}

export function formatCountdown(
  remainingMs
) {
  if (remainingMs <= 0) {
    return "0s";
  }

  const totalSeconds =
    Math.floor(
      remainingMs / 1000
    );

  const days = Math.floor(
    totalSeconds / 86400
  );
  const hours = Math.floor(
    (totalSeconds % 86400) /
      3600
  );
  const minutes = Math.floor(
    (totalSeconds % 3600) /
      60
  );
  const seconds =
    totalSeconds % 60;

  const parts = [];

  if (days > 0) {
    parts.push(`${days}d`);
  }

  if (hours > 0) {
    parts.push(`${hours}h`);
  }

  if (minutes > 0) {
    parts.push(`${minutes}m`);
  }

  parts.push(`${seconds}s`);

  return parts.join(" ");
}

export function getRosterCountdown(
  now = new Date(),
  options = {}
) {
  const rosterPickOverride =
    options.rosterPickOverride ||
    "auto";

  if (rosterPickOverride === "locked") {
    return {
      isOpen: false,
      remainingMs: 0,
      targetDate: null,
      label: "Team lock closed",
      statusText:
        "Locked by administrator",
      windowText:
        "Team picks are locked for all users by an admin override.",
    };
  }

  if (rosterPickOverride === "unlocked") {
    return {
      isOpen: true,
      remainingMs: 0,
      targetDate: null,
      label: "Team lock open",
      statusText:
        "Unlocked by administrator",
      windowText:
        "Team picks are open for all users by an admin override.",
    };
  }

  if (isBetaMode(options.mode)) {
    return {
      isOpen: true,
      remainingMs: 0,
      targetDate: null,
      label: "Team lock open",
      statusText: "Beta mode — picks editable",
      windowText:
        "Team picks are editable for all users while beta mode is active.",
    };
  }

  const windowText =
    getRosterWindowLabel(options);
  const open =
    isRosterWindowOpen(
      now,
      options
    );
  const {
    windowEnd,
    windowStart,
  } = getRosterWindowBounds(
    now,
    options
  );

  if (open) {
    const remainingMs =
      windowEnd.getTime() -
      now.getTime();

    return {
      isOpen: true,
      remainingMs,
      targetDate: windowEnd,
      label:
        "Team lock closes in",
      statusText:
        "Team lock window open",
      windowText,
    };
  }

  const nextUnlock =
    getNextRosterUnlock(
      now,
      options
    );
  const remainingMs =
    nextUnlock.getTime() -
    now.getTime();

  return {
    isOpen: false,
    remainingMs,
    targetDate: nextUnlock,
    label:
      now < windowStart
        ? "Team lock opens in"
        : "Team lock opens in",
    statusText:
      "Team lock window closed",
    windowText,
  };
}

export function isArmyNavyLockedByKickoff(
  now = new Date(),
  mode = "live"
) {
  if (isBetaMode(mode)) {
    return false;
  }

  return (
    now >=
    getSeasonKickoffDate()
  );
}

export function isArmyNavyLocked(
  now = new Date(),
  mode = "live",
  armyNavyLocked = false
) {
  if (armyNavyLocked === true) {
    return true;
  }

  return isArmyNavyLockedByKickoff(
    now,
    mode
  );
}

export function isRosterEditable(
  mode = "live",
  now = new Date(),
  currentWeek = null,
  rosterPickOverride = "auto"
) {
  if (isBetaMode(mode)) {
    return rosterPickOverride !== "locked";
  }

  if (rosterPickOverride === "locked") {
    return false;
  }

  if (rosterPickOverride === "unlocked") {
    return true;
  }

  return isRosterWindowOpen(now, {
    mode,
    currentWeek,
  });
}

export function isGlobalTeamLockUnlocked(
  mode = "live",
  rosterPickOverride = "auto"
) {
  return (
    !isBetaMode(mode) &&
    rosterPickOverride === "unlocked"
  );
}

export function shouldApplyPerUserPickLocks(
  mode = "live",
  rosterPickOverride = "auto",
  now = new Date(),
  currentWeek = null
) {
  if (isBetaMode(mode)) {
    return false;
  }

  return !isRosterEditable(
    mode,
    now,
    currentWeek,
    rosterPickOverride
  );
}

export function isArmyNavyEditable(
  mode = "live",
  now = new Date(),
  armyNavyLocked = false
) {
  if (armyNavyLocked === true) {
    return false;
  }

  if (isBetaMode(mode)) {
    return true;
  }

  return !isArmyNavyLockedByKickoff(
    now,
    mode
  );
}

export function getArmyNavyStatusMessage(
  mode = "live",
  now = new Date(),
  armyNavyLocked = false
) {
  if (
    isArmyNavyEditable(
      mode,
      now,
      armyNavyLocked
    )
  ) {
    return {
      editable: true,
      message:
        "🟢 Army–Navy editable until August 29 at 12:00 PM ET",
    };
  }

  if (armyNavyLocked === true) {
    return {
      editable: false,
      message:
        "🔒 Army–Navy tiebreaker locked",
    };
  }

  return {
    editable: false,
    message:
      "🔒 Army–Navy tiebreaker locked for season",
  };
}

export function formatETDateTime(
  date
) {
  return new Intl.DateTimeFormat(
    "en-US",
    {
      timeZone:
        ROSTER_TIMEZONE,
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }
  ).format(date);
}

export function getAutoScoreScheduleLabel(
  mode = "live",
  currentWeek = null
) {
  if (
    isLiveWeek1(
      mode,
      currentWeek
    )
  ) {
    return LIVE_AUTO_SCORE_SCHEDULE
      .week1.label;
  }

  return LIVE_AUTO_SCORE_SCHEDULE
    .standard.label;
}
