import {
  collection,
  getDocs,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  ensureOfficialLeagueMembership,
  getOfficialLeague,
  clearOfficialLeagueCache,
} from "./flagshipLeague";

export async function backfillOfficialLeagueMembers() {
  const officialLeague =
    await getOfficialLeague();

  clearOfficialLeagueCache();

  if (!officialLeague) {
    throw new Error(
      "Official league not found. Ensure a league has officialLeague: true."
    );
  }

  const usersSnapshot =
    await getDocs(
      collection(db, "users")
    );

  let usersScanned = 0;
  let usersAdded = 0;
  let usersAlreadyPresent = 0;
  let errors = 0;
  const errorDetails = [];

  for (const userDoc of usersSnapshot.docs) {
    usersScanned += 1;

    const userData =
      userDoc.data();
    const email =
      userData.email;

    if (!email) {
      errors += 1;
      errorDetails.push(
        `User ${userDoc.id}: missing email`
      );
      continue;
    }

    try {
      const result =
        await ensureOfficialLeagueMembership(
          {
            uid: userDoc.id,
            email,
          }
        );

      if (result.added) {
        usersAdded += 1;
      } else if (
        result.alreadyPresent ||
        result.joined
      ) {
        usersAlreadyPresent += 1;
      } else {
        errors += 1;
        errorDetails.push(
          `User ${userDoc.id}: membership not established`
        );
      }
    } catch (error) {
      errors += 1;
      errorDetails.push(
        `User ${userDoc.id}: ${error?.message || "unknown error"}`
      );
      console.error(
        "[BACKFILL OFFICIAL LEAGUE]",
        userDoc.id,
        error
      );
    }
  }

  const summary = {
    leagueId: officialLeague.id,
    leagueName:
      officialLeague.leagueName,
    usersScanned,
    usersAdded,
    usersAlreadyPresent,
    errors,
    errorDetails,
  };

  console.log(
    "[BACKFILL OFFICIAL LEAGUE] complete",
    summary
  );

  return summary;
}
