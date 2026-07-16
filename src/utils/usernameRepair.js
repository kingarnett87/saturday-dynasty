import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  isEmailAddress,
} from "./publicDisplay";
import {
  formatWeeklyMvpActivityMessage,
} from "./weeklyMvp";
import {
  resolveUsername,
} from "./usernameResolver";

const RECORD_FIELDS = [
  "highestWeeklyScore",
  "mostTotalPoints",
  "mostWeeksInFirst",
  "largestRankJump",
  "mostWeeklyMVPs",
];

const LEAGUE_RECORDS_DOC_ID =
  "allTime";

function needsUsernameRepair(
  value
) {
  return (
    typeof value === "string" &&
    isEmailAddress(value)
  );
}

async function repairRecordEntry(
  entry
) {
  if (!entry) {
    return {
      entry,
      repaired: false,
    };
  }

  const currentName =
    entry.username ||
    entry.email;

  if (
    !needsUsernameRepair(
      currentName
    )
  ) {
    return {
      entry,
      repaired: false,
    };
  }

  const username =
    await resolveUsername(
      entry.uid ||
        entry.memberId,
      currentName
    );

  return {
    entry: {
      ...entry,
      uid:
        entry.uid ||
        entry.memberId ||
        null,
      username,
      email: undefined,
    },
    repaired: true,
  };
}

export async function repairUsernamesInRecords(
  leagueId
) {
  const recordsRef = doc(
    db,
    "leagues",
    leagueId,
    "records",
    LEAGUE_RECORDS_DOC_ID
  );

  const recordsSnap =
    await getDoc(recordsRef);

  if (!recordsSnap.exists()) {
    return 0;
  }

  const existing =
    recordsSnap.data();
  const updates = {};
  let repairedCount = 0;

  for (const field of RECORD_FIELDS) {
    const result =
      await repairRecordEntry(
        existing[field]
      );

    if (result.repaired) {
      updates[field] =
        result.entry;
      repairedCount += 1;
    }
  }

  if (repairedCount > 0) {
    await updateDoc(
      recordsRef,
      updates
    );
  }

  return repairedCount;
}

export async function repairUsernamesInWeeklyMVPs(
  leagueId
) {
  const snapshot =
    await getDocs(
      collection(
        db,
        "leagues",
        leagueId,
        "weeklyMVPs"
      )
    );

  let repairedCount = 0;

  for (const mvpDoc of snapshot.docs) {
    const data = mvpDoc.data();
    const updates = {};
    let docRepaired = false;

    if (
      needsUsernameRepair(
        data.username
      )
    ) {
      updates.username =
        await resolveUsername(
          data.memberId ||
            data.uid,
          data.username
        );
      updates.uid =
        data.memberId ||
        data.uid ||
        null;
      docRepaired = true;
    }

    if (
      Array.isArray(
        data.winners
      )
    ) {
      const winners =
        await Promise.all(
          data.winners.map(
            async (winner) => {
              if (
                !needsUsernameRepair(
                  winner.username
                )
              ) {
                return winner;
              }

              docRepaired = true;

              return {
                ...winner,
                memberId:
                  winner.memberId ||
                  winner.uid,
                uid:
                  winner.memberId ||
                  winner.uid ||
                  null,
                username:
                  await resolveUsername(
                    winner.memberId ||
                      winner.uid,
                    winner.username
                  ),
              };
            }
          )
        );

      if (docRepaired) {
        updates.winners = winners;
      }
    }

    if (docRepaired) {
      await updateDoc(
        mvpDoc.ref,
        updates
      );
      repairedCount += 1;
    }
  }

  return repairedCount;
}

export async function repairUsernamesInActivity(
  leagueId
) {
  const snapshot =
    await getDocs(
      collection(
        db,
        "leagues",
        leagueId,
        "activity"
      )
    );

  let repairedCount = 0;

  for (const activityDoc of snapshot.docs) {
    const data =
      activityDoc.data();
    const updates = {};
    let docRepaired = false;

    if (
      needsUsernameRepair(
        data.username
      )
    ) {
      updates.username =
        await resolveUsername(
          data.uid,
          data.username
        );
      docRepaired = true;
    }

    if (
      data.type ===
        "weekly_mvp" &&
      data.message
    ) {
      const weekMatch =
        String(
          data.message
        ).match(
          /Week (\d+)/i
        );
      const pointsMatch =
        String(
          data.message
        ).match(
          /(\d+)\s*points/i
        );

      const rawNames = String(
        updates.username ||
          data.username ||
          ""
      )
        .split(",")
        .map((name) =>
          name.trim()
        )
        .filter(Boolean);

      const resolvedNames =
        await Promise.all(
          rawNames.map(
            (name) =>
              resolveUsername(
                data.uid,
                name
              )
          )
        );

      if (
        weekMatch &&
        pointsMatch &&
        resolvedNames.length
      ) {
        const winners =
          resolvedNames.map(
            (username) => ({
              username,
            })
          );

        updates.message =
          formatWeeklyMvpActivityMessage(
            Number(
              weekMatch[1]
            ),
            winners,
            Number(
              pointsMatch[1]
            )
          );
        docRepaired = true;
      } else if (
        isEmailAddress(
          data.message
        ) ||
        /@[^\s@]+\.[^\s@]+/.test(
          data.message
        )
      ) {
        let message =
          data.message;
        const emails =
          message.match(
            /[^\s@]+@[^\s@]+\.[^\s@]+/g
          ) || [];

        for (const email of emails) {
          const name =
            await resolveUsername(
              null,
              email
            );
          message =
            message.replace(
              email,
              name
            );
        }

        updates.message = message;
        docRepaired = true;
      }
    } else if (
      data.message &&
      /@[^\s@]+\.[^\s@]+/.test(
        data.message
      )
    ) {
      let message =
        data.message;
      const emails =
        message.match(
          /[^\s@]+@[^\s@]+\.[^\s@]+/g
        ) || [];

      for (const email of emails) {
        const name =
          await resolveUsername(
            null,
            email
          );
        message =
          message.replace(
            email,
            name
          );
      }

      updates.message = message;
      docRepaired = true;
    }

    if (docRepaired) {
      await updateDoc(
        activityDoc.ref,
        updates
      );
      repairedCount += 1;
    }
  }

  return repairedCount;
}

export async function repairUsernamesForLeague(
  leagueId
) {
  const [
    recordsRepaired,
    mvpsRepaired,
    activityRepaired,
  ] =
    await Promise.all([
      repairUsernamesInRecords(
        leagueId
      ),
      repairUsernamesInWeeklyMVPs(
        leagueId
      ),
      repairUsernamesInActivity(
        leagueId
      ),
    ]);

  const repairedCount =
    recordsRepaired +
    mvpsRepaired +
    activityRepaired;

  console.log(
    "[USERNAME REPAIR]",
    {
      leagueId,
      recordsRepaired,
      mvpsRepaired,
      activityRepaired,
      repairedCount,
    }
  );

  return {
    leagueId,
    recordsRepaired,
    mvpsRepaired,
    activityRepaired,
    repairedCount,
  };
}

export async function repairUsernamesInAllLeagues() {
  const leaguesSnapshot =
    await getDocs(
      collection(
        db,
        "leagues"
      )
    );

  let totalRepaired = 0;
  const results = [];

  for (const leagueDoc of leaguesSnapshot.docs) {
    const result =
      await repairUsernamesForLeague(
        leagueDoc.id
      );
    results.push(result);
    totalRepaired +=
      result.repairedCount;
  }

  console.log(
    "[USERNAME REPAIR]",
    {
      leagues:
        leaguesSnapshot.size,
      repairedCount:
        totalRepaired,
      results,
    }
  );

  return {
    leagues:
      leaguesSnapshot.size,
    repairedCount:
      totalRepaired,
    results,
  };
}
