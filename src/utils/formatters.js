export function formatAnnouncementDate(
  timestamp
) {
  if (!timestamp) {
    return "Just now";
  }

  try {
    const date =
      timestamp.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "Just now";
    }

    return new Intl.DateTimeFormat(
      "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }
    ).format(date);
  } catch (error) {
    console.error(
      "[Announcements] date format error",
      error,
      timestamp
    );
    return "Just now";
  }
}

export function formatBreakdown(
  breakdown
) {
  if (!breakdown) {
    return [];
  }

  const lines = [];

  if (breakdown.win) {
    lines.push("Win +1");
  }

  if (breakdown.rankedWin) {
    lines.push("Ranked Win +2");
  }

  if (breakdown.coveredSpread) {
    lines.push("Covered Spread +1");
  }

  if (breakdown.upsetLoss) {
    lines.push("Upset Loss -3");
  }

  return lines;
}

export function getBreakdownClass(
  item
) {
  const lower = item.toLowerCase();

  if (
    lower.includes("win +") ||
    lower.includes("ranked win") ||
    lower.includes("covered spread")
  ) {
    return "sd-breakdown--positive";
  }

  if (lower.includes("upset loss")) {
    return "sd-breakdown--negative";
  }

  return "sd-breakdown--neutral";
}

export function formatBreakdownDisplay(
  item
) {
  const className =
    getBreakdownClass(item);

  if (
    className ===
    "sd-breakdown--positive"
  ) {
    return `🟢 ${item}`;
  }

  if (
    className ===
    "sd-breakdown--negative"
  ) {
    return `🔴 ${item}`;
  }

  return item;
}

export function getWeeklyTotalClass(
  weekTotal
) {
  if (weekTotal > 0) {
    return "sd-weekly-total-card--positive";
  }

  if (weekTotal < 0) {
    return "sd-weekly-total-card--negative";
  }

  return "sd-weekly-total-card--neutral";
}

export function formatMatchup(
  item
) {
  if (
    item.teamScore != null &&
    item.opponentScore != null &&
    item.opponent
  ) {
    return `${item.team} ${item.teamScore} – ${item.opponent} ${item.opponentScore}`;
  }

  return item.team || "Unknown Team";
}

export function formatRelativeTime(
  timestamp
) {
  if (!timestamp) {
    return "Just now";
  }

  const date =
    timestamp.toDate
      ? timestamp.toDate()
      : new Date(timestamp);

  const seconds = Math.floor(
    (Date.now() -
      date.getTime()) /
      1000
  );

  if (seconds < 60) {
    return "Just now";
  }

  const minutes = Math.floor(
    seconds / 60
  );

  if (minutes < 60) {
    return `${minutes} minute${
      minutes === 1 ? "" : "s"
    } ago`;
  }

  const hours = Math.floor(
    minutes / 60
  );

  if (hours < 24) {
    return `${hours} hour${
      hours === 1 ? "" : "s"
    } ago`;
  }

  const days = Math.floor(
    hours / 24
  );

  if (days < 7) {
    return `${days} day${
      days === 1 ? "" : "s"
    } ago`;
  }

  return formatAnnouncementDate(
    timestamp
  );
}

export function formatRankMovement(
  member
) {
  if (
    member.currentRank == null
  ) {
    return "";
  }

  if (
    member.previousRank == null
  ) {
    return "NEW";
  }

  const movement =
    member.rankMovement ?? 0;

  if (movement > 0) {
    return `↑${movement}`;
  }

  if (movement < 0) {
    return `↓${Math.abs(
      movement
    )}`;
  }

  return "—";
}
