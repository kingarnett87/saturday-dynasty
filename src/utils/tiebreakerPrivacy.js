const ADMIN_EMAIL =
  "kingarnett87@gmail.com";

export function canViewTiebreaker(
  memberId,
  currentUser
) {
  if (!currentUser) {
    return false;
  }

  if (
    currentUser.email ===
    ADMIN_EMAIL
  ) {
    return true;
  }

  return (
    memberId === currentUser.uid
  );
}

export function hasTiebreakerSubmission(
  member
) {
  return (
    member.armyScore != null &&
    member.navyScore != null
  );
}
