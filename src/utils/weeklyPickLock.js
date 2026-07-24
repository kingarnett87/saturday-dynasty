import { isBetaMode } from "./systemMode";

const ROSTER_TIMEZONE = "America/New_York";

export const WEEKLY_PICK_LOCK_CONFIG = {
  seasonYear: 2026,
  useSeasonLaunchRule: true,
  seasonStartKickoff: {
    year: 2026,
    month: 8,
    day: 29,
    hour: 12,
    minute: 0,
  },
};

export const SEASON_KICKOFF_ET =
  WEEKLY_PICK_LOCK_CONFIG.seasonStartKickoff;

const LIVE_WEEK_1_2026_ROSTER_WINDOW = {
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

function toETDateParts(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ROSTER_TIMEZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hour12: false,
  }).formatToParts(date);

  const value = (type) =>
    Number(parts.find((part) => part.type === type)?.value);

  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
    hour: value("hour") % 24,
    minute: value("minute"),
    second: value("second"),
  };
}

function getETWeekday(date) {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: ROSTER_TIMEZONE,
    weekday: "short",
  }).format(date);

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

function etToDate(year, month, day, hour, minute, second = 0) {
  const want = { year, month, day, hour, minute, second };
  let utc = Date.UTC(year, month - 1, day, hour + 5, minute, second);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const got = toETDateParts(new Date(utc));

    if (
      got.year === want.year &&
      got.month === want.month &&
      got.day === want.day &&
      got.hour === want.hour &&
      got.minute === want.minute &&
      got.second === want.second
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

    utc -= gotValue - wantValue;
  }

  return new Date(utc);
}

function shiftETDate(year, month, day, dayOffset) {
  const anchor = etToDate(year, month, day, 12, 0, 0);
  const shifted = new Date(anchor.getTime() + dayOffset * 86400000);
  const parts = toETDateParts(shifted);

  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
  };
}

export function getSeasonKickoffDate() {
  const kickoff = WEEKLY_PICK_LOCK_CONFIG.seasonStartKickoff;

  return etToDate(
    kickoff.year,
    kickoff.month,
    kickoff.day,
    kickoff.hour,
    kickoff.minute,
    0
  );
}

function isLiveWeek1(mode, currentWeek) {
  return !isBetaMode(mode) && Number(currentWeek) === 1;
}

export function shouldUseSeasonLaunchRule(
  mode,
  currentWeek
) {
  return (
    !isBetaMode(mode) &&
    WEEKLY_PICK_LOCK_CONFIG.useSeasonLaunchRule ===
      true &&
    Number(
      WEEKLY_PICK_LOCK_CONFIG.seasonYear
    ) === 2026 &&
    isLiveWeek1(mode, currentWeek)
  );
}

export function isLaunchRuleCurrentlyActive(
  mode,
  currentWeek,
  now = new Date()
) {
  return (
    shouldUseSeasonLaunchRule(
      mode,
      currentWeek
    ) && now < getSeasonKickoffDate()
  );
}

function getLaunchWeek1WindowBounds() {
  const kickoff = getSeasonKickoffDate();

  return {
    windowStart: new Date(0),
    windowEnd: kickoff,
    windowText:
      "Editable until the first official 2026 FBS game kickoff (August 29 at 12:00 PM ET)",
    lockSource: "season_kickoff",
  };
}

function getLiveWeek1WindowBounds() {
  const config = LIVE_WEEK_1_2026_ROSTER_WINDOW;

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
    lockSource: "week1_window",
  };
}

function getStandardRosterWindowBounds(now = new Date()) {
  const weekday = getETWeekday(now);
  const parts = toETDateParts(now);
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
    windowText: STANDARD_ROSTER_WINDOW_LABEL,
    lockSource: "standard_window",
  };
}

export function resolveRosterWindowContext(
  options = {}
) {
  const {
    mode = "live",
    currentWeek = null,
    now = new Date(),
    rosterPickOverride = "auto",
  } = options;

  if (rosterPickOverride === "locked") {
    return {
      windowStart: new Date(0),
      windowEnd: new Date(0),
      windowText: "Locked by administrator",
      lockSource: "admin_override",
    };
  }

  if (rosterPickOverride === "unlocked") {
    return {
      windowStart: new Date(0),
      windowEnd: new Date(
        "2099-01-01T00:00:00.000Z"
      ),
      windowText:
        "Open by administrator override",
      lockSource: "admin_override",
    };
  }

  if (
    shouldUseSeasonLaunchRule(
      mode,
      currentWeek
    )
  ) {
    return getLaunchWeek1WindowBounds();
  }

  if (
    isLiveWeek1(mode, currentWeek)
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
    windowStart: context.windowStart,
    windowEnd: context.windowEnd,
    lockSource: context.lockSource,
  };
}

export function isRosterWindowOpen(
  now = new Date(),
  options = {}
) {
  const {
    rosterPickOverride = "auto",
  } = options;

  if (rosterPickOverride === "locked") {
    return false;
  }

  if (
    rosterPickOverride === "unlocked"
  ) {
    return true;
  }

  const { windowStart, windowEnd } =
    getRosterWindowBounds(
      now,
      options
    );

  return (
    now >= windowStart &&
    now < windowEnd
  );
}

export function getWeeklyPickLockStatus(
  options = {}
) {
  const {
    mode = "live",
    currentWeek = 1,
    now = new Date(),
    rosterPickOverride = "auto",
  } = options;

  const context =
    resolveRosterWindowContext({
      mode,
      currentWeek,
      now,
      rosterPickOverride,
    });

  const isLocked = !isRosterWindowOpen(
    now,
    {
      mode,
      currentWeek,
      rosterPickOverride,
    }
  );

  return {
    currentWeek: Number(currentWeek),
    lockTime: context.windowEnd,
    isLocked,
    launchRuleActive:
      isLaunchRuleCurrentlyActive(
        mode,
        currentWeek,
        now
      ),
    lockSource: context.lockSource,
    windowText: context.windowText,
  };
}

export function getWeeklyPickLockMessage({
  mode = "live",
  currentWeek = 1,
  rosterPickOverride = "auto",
  now = new Date(),
  isLocked = null,
}) {
  const status = getWeeklyPickLockStatus({
    mode,
    currentWeek,
    now,
    rosterPickOverride,
  });
  const locked =
    isLocked == null
      ? status.isLocked
      : isLocked;

  if (!locked) {
    return status.windowText;
  }

  if (
    shouldUseSeasonLaunchRule(
      mode,
      currentWeek
    ) &&
    now >= getSeasonKickoffDate()
  ) {
    return [
      "Week 1 Picks Locked",
      "The 2026 season has officially begun.",
      "Weekly Pick Leagues now follow the normal weekly schedule.",
    ].join("\n");
  }

  return `Team changes are locked outside the weekly window. ${status.windowText}`;
}

export function formatETDateTime(date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: ROSTER_TIMEZONE,
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "shortGeneric",
  }).format(date);
}
