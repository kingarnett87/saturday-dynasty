import { isAdminUser } from "./admin";

export function canViewTiebreaker(
  memberId,
  currentUser
) {
  if (!currentUser) {
    return false;
  }

  if (isAdminUser(currentUser)) {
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
