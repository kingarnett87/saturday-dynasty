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

export function getRosterWindowBounds(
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

  return {
    windowStart,
    windowEnd,
  };
}

export function isRosterWindowOpen(
  now = new Date()
) {
  const {
    windowStart,
    windowEnd,
  } = getRosterWindowBounds(now);

  return (
    now >= windowStart &&
    now <= windowEnd
  );
}

export function getNextRosterUnlock(
  now = new Date()
) {
  const {
    windowStart,
  } = getRosterWindowBounds(now);

  if (now < windowStart) {
    return windowStart;
  }

  return new Date(
    windowStart.getTime() +
      7 * 86400000
  );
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
  now = new Date()
) {
  const open =
    isRosterWindowOpen(now);
  const {
    windowEnd,
  } = getRosterWindowBounds(now);

  if (open) {
    const remainingMs =
      windowEnd.getTime() -
      now.getTime();

    return {
      isOpen: true,
      remainingMs,
      targetDate: windowEnd,
      label:
        "Roster locks in",
      statusText:
        "Roster window open",
      windowText:
        "Editable Sunday 3:00 AM ET through Tuesday 9:00 PM ET",
    };
  }

  const nextUnlock =
    getNextRosterUnlock(now);
  const remainingMs =
    nextUnlock.getTime() -
    now.getTime();

  return {
    isOpen: false,
    remainingMs,
    targetDate: nextUnlock,
    label:
      "Roster unlocks in",
    statusText:
      "Roster window closed",
    windowText:
      "Editable Sunday 3:00 AM ET through Tuesday 9:00 PM ET",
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
  now = new Date()
) {
  if (isBetaMode(mode)) {
    return true;
  }

  return isRosterWindowOpen(now);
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
        "🟢 Army/Navy Editable",
    };
  }

  if (armyNavyLocked === true) {
    return {
      editable: false,
      message:
        "🔒 Army/Navy Locked By Administrator",
    };
  }

  return {
    editable: false,
    message:
      "🔒 Army/Navy Locked For Season",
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
