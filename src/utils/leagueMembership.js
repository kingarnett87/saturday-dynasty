export function normalizeMemberEmail(
  email
) {
  return (email || "")
    .trim()
    .toLowerCase();
}

export function isUserLeagueMember(
  league,
  user = {}
) {
  if (!league) {
    return false;
  }

  const email =
    normalizeMemberEmail(
      user.email
    );
  const uid = user.uid || null;

  if (!email && !uid) {
    return false;
  }

  const members = Array.isArray(
    league.members
  )
    ? league.members
    : [];

  const inMembersArray =
    email &&
    members.some(
      (memberEmail) =>
        normalizeMemberEmail(
          memberEmail
        ) === email
    );

  const isOwnerByEmail =
    email &&
    normalizeMemberEmail(
      league.owner
    ) === email;

  const isOwnerById =
    uid &&
    league.ownerId === uid;

  return (
    inMembersArray ||
    isOwnerByEmail ||
    isOwnerById
  );
}

export function getLeagueHomePath(
  leagueId
) {
  return `/league/${leagueId}`;
}

export function resolveLeagueMemberAction(
  league,
  user = {}
) {
  const isMember =
    isUserLeagueMember(
      league,
      user
    );

  return {
    isMember,
    buttonLabel: isMember
      ? "Open League"
      : "Join League",
    previewButtonLabel: isMember
      ? "Open League"
      : "Join This League",
  };
}
