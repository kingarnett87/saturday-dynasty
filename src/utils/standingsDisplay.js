const PICK_FIELDS = [
  { abbr: "SEC", field: "secTeam" },
  { abbr: "B1G", field: "bigTenTeam" },
  { abbr: "ACC", field: "accTeam" },
  { abbr: "XII", field: "big12Team" },
  { abbr: "G5", field: "g5Team" },
];

export function formatMemberLocation(
  player
) {
  const city = player?.city?.trim();
  const state = player?.state?.trim();

  if (city && state) {
    return `${city}, ${state}`;
  }

  return city || state || "";
}

export function formatTeamPicksLine(
  player
) {
  return PICK_FIELDS.map(
    ({ abbr, field }) => {
      const team =
        player?.[field]?.trim() ||
        "—";

      return `${abbr} ${team}`;
    }
  ).join(" | ");
}

export function getPlayerRank(
  player,
  index
) {
  return (
    player?.currentRank ??
    index + 1
  );
}

export function getRankIndicator(
  player
) {
  const rank = player?.currentRank;

  if (rank === 1) {
    return {
      type: "leader",
      icon: "🔥",
      label: "Current Leader",
    };
  }

  const movement =
    player?.rankMovement ?? 0;

  if (movement > 0) {
    return {
      type: "up",
      icon: "⬆",
      label: `Rank Up ${movement}`,
    };
  }

  if (movement < 0) {
    return {
      type: "down",
      icon: "⬇",
      label: `Rank Down ${Math.abs(
        movement
      )}`,
    };
  }

  return null;
}
