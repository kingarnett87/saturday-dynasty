import {
  collection,
  doc,
  getDocs,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  clearOfficialLeagueCache,
  getOfficialLeague,
  FLAGSHIP_LEAGUE_NAME,
  getFlagshipLeagueFields,
  isFlagshipLeague,
  syncFlagshipLeagueSetting,
} from "./flagshipLeague";
import {
  isLeagueActive,
  normalizeLeagueName,
} from "./leagueNameUniqueness";

function matchesOfficialLeagueName(
  league
) {
  const normalized =
    normalizeLeagueName(
      league?.leagueName ||
        league?.name ||
        ""
    );

  const target =
    normalizeLeagueName(
      FLAGSHIP_LEAGUE_NAME
    );

  if (normalized === target) {
    return true;
  }

  return (
    normalized.includes(
      "official full season pick"
    ) && normalized.includes("2026")
  );
}

export async function repairOfficialLeagueFlag() {
  const snapshot =
    await getDocs(
      collection(db, "leagues")
    );

  const candidates =
    snapshot.docs
      .map((leagueDoc) => ({
        id: leagueDoc.id,
        ...leagueDoc.data(),
      }))
      .filter(
        (league) =>
          isLeagueActive(league) &&
          (isFlagshipLeague(league) ||
            matchesOfficialLeagueName(
              league
            ))
      );

  if (candidates.length === 0) {
    throw new Error(
      `No active league matched "${FLAGSHIP_LEAGUE_NAME}".`
    );
  }

  const preferred =
    candidates.find(
      (league) =>
        league.officialLeague ===
          true ||
        league.requiredLeague ===
          true
    ) ||
    candidates.find(
      matchesOfficialLeagueName
    ) ||
    candidates[0];

  const patch = {
    ...getFlagshipLeagueFields(
      preferred.leagueName ||
        FLAGSHIP_LEAGUE_NAME
    ),
    officialLeague: true,
    requiredLeague: true,
    autoJoin: true,
    isFlagshipLeague: true,
  };

  await updateDoc(
    doc(db, "leagues", preferred.id),
    patch
  );

  await syncFlagshipLeagueSetting(
    preferred.id,
    preferred.leagueName
  );

  clearOfficialLeagueCache();

  const verified =
    await getOfficialLeague();

  return {
    leagueId: preferred.id,
    leagueName:
      preferred.leagueName,
    patchedFields: Object.keys(
      patch
    ),
    verifiedId:
      verified?.id || null,
  };
}
