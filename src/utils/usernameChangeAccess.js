export {
  canRequestUsernameChange,
} from "./subscriptionAccess";

import {
  canRequestUsernameChange,
} from "./subscriptionAccess";

export function isPaidOwnerPlan(plan) {
  return [
    "Basic",
    "Premium",
    "Pro",
    "Elite",
  ].includes(plan);
}

export function isUsernameLocked(userData) {
  return !canRequestUsernameChange(
    userData
  );
}
