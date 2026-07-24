import {
  serverTimestamp,
} from "firebase/firestore";

import {
  buildMemberJoinFields,
} from "./memberJoinScoring";

export function createMemberJoinPayload({
  currentWeek,
  mode = "live",
  firstEligibleWeek = null,
  useMidseasonAddRule = false,
}) {
  return {
    ...buildMemberJoinFields({
      currentWeek,
      mode,
      firstEligibleWeek,
      useMidseasonAddRule,
    }),
    joinedAt: serverTimestamp(),
  };
}
