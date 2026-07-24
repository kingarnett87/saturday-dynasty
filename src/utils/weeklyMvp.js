import {
  sanitizePublicLabel,
} from "./publicDisplay";

export function selectWeeklyMVPs(
  members,
  processedWeek
) {
  const week = Number(processedWeek);

  if (!Number.isFinite(week) || week < 0) {
    return null;
  }

  let highestPoints = 0;

  for (const member of members) {
    const weekPoints =
      member.weekPoints || 0;

    if (weekPoints > highestPoints) {
      highestPoints = weekPoints;
    }
  }

  if (highestPoints <= 0) {
    return null;
  }

  const winners = members
    .filter(
      (member) =>
        (member.weekPoints || 0) ===
        highestPoints
    )
    .map((member) => ({
      memberId: member.id,
      username: sanitizePublicLabel(
        member.username,
        member.id
      ),
      points: highestPoints,
    }));

  if (winners.length === 0) {
    return null;
  }

  return {
    week,
    points: highestPoints,
    winners,
  };
}

export function normalizeWeeklyMvpRecord(
  data
) {
  if (!data) {
    return null;
  }

  if (
    Array.isArray(data.winners) &&
    data.winners.length > 0
  ) {
    return {
      week: data.week,
      points:
        data.points ??
        data.winners[0]?.points,
      winners: data.winners,
    };
  }

  if (data.memberId) {
    return {
      week: data.week,
      points: data.points,
      winners: [
        {
          memberId: data.memberId,
          username: data.username,
          points: data.points,
        },
      ],
    };
  }

  return null;
}

export function isUserWeeklyMvpWinner(
  record,
  userId
) {
  const normalized =
    normalizeWeeklyMvpRecord(
      record
    );

  if (!normalized || !userId) {
    return false;
  }

  return normalized.winners.some(
    (winner) =>
      winner.memberId === userId
  );
}

export function formatWeeklyMvpActivityMessage(
  week,
  winners,
  points
) {
  const names = winners
    .map((winner) =>
      sanitizePublicLabel(
        winner.username,
        winner.memberId
      )
    )
    .filter(Boolean);

  if (names.length === 0) {
    return `Week ${week} MVP awarded with ${points} points.`;
  }

  if (names.length === 1) {
    return `${names[0]} was named Week ${week} MVP with ${points} points.`;
  }

  if (names.length === 2) {
    return `${names[0]} and ${names[1]} were named Week ${week} Co-MVPs with ${points} points.`;
  }

  const last = names[names.length - 1];
  const rest = names
    .slice(0, -1)
    .join(", ");

  return `${rest}, and ${last} were named Week ${week} Co-MVPs with ${points} points.`;
}

export function formatWeeklyMvpDisplayNames(
  winners
) {
  const names = winners
    .map((winner) =>
      sanitizePublicLabel(
        winner.username,
        winner.memberId
      )
    )
    .filter(Boolean);

  if (names.length === 0) {
    return "";
  }

  if (names.length === 1) {
    return names[0];
  }

  if (names.length === 2) {
    return `${names[0]} & ${names[1]}`;
  }

  return names.join(", ");
}
