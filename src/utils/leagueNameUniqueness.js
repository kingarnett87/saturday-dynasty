import {
  collection,
  getDocs,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  assertCleanContent,
} from "./contentSafety";

export const LEAGUE_NAME_MIN_LENGTH = 10;

export const LEAGUE_NAME_MAX_LENGTH = 50;

export const LEAGUE_NAME_HELPER_TEXT =
  "League names must be at least 10 characters, contain at least 2 numbers, be unique, and be family-friendly across Saturday Dynasty.";

export const DUPLICATE_LEAGUE_NAME_MESSAGE =
  "A league with that name already exists.";

export const RESERVED_LEAGUE_TERMS = [
  "saturday dynasty",
  "official",
  "admin",
  "moderator",
  "staff",
  "support",
  "system",
  "championship",
  "national championship",
  "weekly challenge",
  "big challenge",
  "prize league",
  "cash league",
  "verified",
];

export function normalizeLeagueName(
  name
) {
  return (name || "")
    .trim()
    .toLowerCase();
}

export function getLeagueNormalizedName(
  leagueData
) {
  if (leagueData?.normalizedName) {
    return leagueData.normalizedName;
  }

  const name =
    leagueData?.name ||
    leagueData?.leagueName ||
    "";

  return normalizeLeagueName(name);
}

export function containsReservedLeagueTerm(
  normalizedName
) {
  return RESERVED_LEAGUE_TERMS.some(
    (term) =>
      normalizedName.includes(
        term
      )
  );
}

export function isLeagueDeleted(
  leagueData
) {
  return (
    leagueData?.status === "deleted"
  );
}

export function isLeagueActive(
  leagueData
) {
  return !isLeagueDeleted(
    leagueData
  );
}

export function validateLeagueName(
  leagueName,
  options = {}
) {
  const {
    bypassReservedNames = false,
  } = options;

  const trimmed = (leagueName || "")
    .trim();

  if (trimmed.length < LEAGUE_NAME_MIN_LENGTH) {
    return {
      valid: false,
      error:
        "League names must be at least 10 characters long.",
      trimmed,
      normalized:
        normalizeLeagueName(
          trimmed
        ),
    };
  }

  if (trimmed.length > LEAGUE_NAME_MAX_LENGTH) {
    return {
      valid: false,
      error: `League names must be no more than ${LEAGUE_NAME_MAX_LENGTH} characters long.`,
      trimmed,
      normalized:
        normalizeLeagueName(
          trimmed
        ),
    };
  }

  const digitCount = (
    trimmed.match(/\d/g) || []
  ).length;

  if (digitCount < 2) {
    return {
      valid: false,
      error:
        "League names must contain at least 2 numbers.",
      trimmed,
      normalized:
        normalizeLeagueName(
          trimmed
        ),
    };
  }

  const normalized =
    normalizeLeagueName(
      trimmed
    );

  try {
    assertCleanContent(
      trimmed
    );
  } catch (error) {
    return {
      valid: false,
      error: error.message,
      trimmed,
      normalized,
    };
  }

  if (
    !bypassReservedNames &&
    containsReservedLeagueTerm(
      normalized
    )
  ) {
    return {
      valid: false,
      error:
        "This league name is reserved or impersonates Saturday Dynasty.",
      trimmed,
      normalized,
    };
  }

  return {
    valid: true,
    error: null,
    trimmed,
    normalized,
  };
}

export function buildLeagueNameFields(
  leagueName,
  options = {}
) {
  const validation =
    validateLeagueName(
      leagueName,
      options
    );

  if (!validation.valid) {
    throw new Error(
      validation.error
    );
  }

  return {
    leagueName: validation.trimmed,
    name: validation.trimmed,
    normalizedName:
      validation.normalized,
  };
}

export async function isLeagueNameTaken(
  leagueName,
  excludeLeagueId = null
) {
  const normalized =
    normalizeLeagueName(
      leagueName
    );

  if (!normalized) {
    return false;
  }

  const snapshot =
    await getDocs(
      collection(db, "leagues")
    );

  for (const leagueDoc of snapshot.docs) {
    if (
      excludeLeagueId &&
      leagueDoc.id ===
        excludeLeagueId
    ) {
      continue;
    }

    const leagueData =
      leagueDoc.data();

    if (
      !isLeagueActive(leagueData)
    ) {
      continue;
    }

    const existing =
      getLeagueNormalizedName(
        leagueData
      );

    if (
      existing === normalized
    ) {
      return true;
    }
  }

  return false;
}

export async function assertLeagueNameAvailable(
  leagueName,
  excludeLeagueId = null,
  options = {}
) {
  const validation =
    validateLeagueName(
      leagueName,
      options
    );

  if (!validation.valid) {
    throw new Error(
      validation.error
    );
  }

  if (
    await isLeagueNameTaken(
      validation.trimmed,
      excludeLeagueId
    )
  ) {
    throw new Error(
      DUPLICATE_LEAGUE_NAME_MESSAGE
    );
  }

  return validation.trimmed;
}
