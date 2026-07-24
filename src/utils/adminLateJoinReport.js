import {
  collection,
  getDocs,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  buildLateJoinMemberStatus,
  isWeeklyPickLeague,
} from "./memberJoinScoring";

export async function loadLateJoinMemberReport({
  leagues = [],
  currentWeek,
  mode = "live",
  rosterPickOverride = "auto",
}) {
  const weeklyPickLeagues =
    leagues.filter((league) =>
      isWeeklyPickLeague(league)
    );

  const rows = [];
  let waitingCount = 0;
  let lateJoinCount = 0;

  await Promise.all(
    weeklyPickLeagues.map(
      async (league) => {
        const membersSnapshot =
          await getDocs(
            collection(
              db,
              "leagues",
              league.id,
              "members"
            )
          );

        for (const memberDoc of membersSnapshot.docs) {
          const memberData =
            memberDoc.data();
          const joinedWeek = Number(
            memberData.joinedWeek || 1
          );

          if (
            joinedWeek <= 1 &&
            Number(currentWeek) >= 1
          ) {
            continue;
          }

          const status =
            buildLateJoinMemberStatus({
              memberData,
              memberId: memberDoc.id,
              league,
              currentWeek,
              mode,
              rosterPickOverride,
            });

          if (
            status.isLateJoin ||
            status.waiting
          ) {
            rows.push(status);

            if (status.waiting) {
              waitingCount += 1;
            }

            if (status.isLateJoin) {
              lateJoinCount += 1;
            }
          }
        }
      }
    )
  );

  rows.sort((left, right) => {
    if (left.waiting !== right.waiting) {
      return left.waiting
        ? -1
        : 1;
    }

    return (
      left.joinedWeek -
        right.joinedWeek ||
      String(
        left.leagueName || ""
      ).localeCompare(
        right.leagueName || ""
      )
    );
  });

  return {
    rows,
    waitingCount,
    lateJoinCount,
  };
}
