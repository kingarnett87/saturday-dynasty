import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "../firebase";
import { getUsernameForUser } from "./leagueActivity";
import {
  isLeagueActive,
  normalizeLeagueName,
} from "./leagueNameUniqueness";
import {
  hasCompleteTeamPicks,
  LEAGUE_TYPE_SEASON_LONG,
} from "./leagueTypes";
import { isBetaMode } from "./systemMode";
import { lockMemberConferencePicks } from "./pickLocks";
import { logOnboardingFirestoreOperation } from "./onboardingFirestoreLog";
import {
  handleRealMemberJoinedOfficialLeague,
} from "./demoLeaguePopulation";

export const FLAGSHIP_LEAGUE_NAME =
  "OFFICIAL FULL SEASON PICK 2026";

export const FLAGSHIP_REQUIRED_MESSAGE =
  "Official Full Season Pick 2026 is required for all Saturday Dynasty members.";

export const FLAGSHIP_LEAGUE_DESCRIPTION =
  "Official Full Season Pick 2026\n\nThe flagship Saturday Dynasty competition.\n\nAll members participate.\n\nChoose one team from each conference.\n\nYour selections remain locked for the entire season.\n\nCompete for the Official Saturday Dynasty Championship.";

const ONBOARDING_REDIRECT_KEY =
  "onboarding_redirect_count";

export const OFFICIAL_LEAGUE_ID_SESSION_KEY =
  "sd_official_league_id";

let cachedOfficialLeague = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 60_000;

export function clearOfficialLeagueCache() {
  cachedOfficialLeague = null;
  cacheTimestamp = 0;
}

export function rememberOfficialLeagueId(
  leagueId
) {
  if (!leagueId) {
    return;
  }

  sessionStorage.setItem(
    OFFICIAL_LEAGUE_ID_SESSION_KEY,
    leagueId
  );
}

export function getRememberedOfficialLeagueId() {
  return sessionStorage.getItem(
    OFFICIAL_LEAGUE_ID_SESSION_KEY
  );
}

function logOfficialLeagueQueryResult(
  league,
  source = "unknown"
) {
  const result = {
    id: league?.id || null,
    name:
      league?.leagueName ||
      league?.name ||
      null,
    officialLeague:
      league?.officialLeague ===
      true,
    source,
  };

  if (league?.id) {
    console.log(
      "Official League Query Result",
      result
    );
  } else {
    console.error(
      "Official League Query Result",
      result
    );
  }

  return result;
}

export function isOfficialLeagueDocument(
  league
) {
  return (
    league?.officialLeague === true
  );
}

function logOfficialLeague(
  league,
  source
) {
  logOfficialLeagueQueryResult(
    league,
    source
  );
}

function isTrustedOfficialLeague(
  league
) {
  if (
    !league?.id ||
    !isLeagueActive(league)
  ) {
    return false;
  }

  return (
    isResolvableOfficialLeague(
      league
    ) ||
    league?.createdByAdmin ===
      true ||
    league?.isAdminLeague ===
      true ||
    isFlagshipLeagueByName(league)
  );
}

async function resolveOfficialLeagueById(
  leagueId,
  source
) {
  if (!leagueId) {
    return null;
  }

  const trustDirectId = [
    "session",
    "user doc",
    "settings",
  ].includes(source);

  try {
    const leagueDoc =
      await getDoc(
        doc(
          db,
          "leagues",
          leagueId
        )
      );

    if (!leagueDoc.exists()) {
      console.warn(
        `[ONBOARDING] ${source}: no doc for id`,
        leagueId
      );

      return null;
    }

    const league = {
      id: leagueDoc.id,
      ...leagueDoc.data(),
    };

    if (!isLeagueActive(league)) {
      console.warn(
        `[ONBOARDING] ${source}: inactive league`,
        leagueId
      );

      return null;
    }

    if (
      !trustDirectId &&
      !isTrustedOfficialLeague(
        league
      )
    ) {
      console.warn(
        `[ONBOARDING] ${source}: id not trusted as official`,
        {
          id: leagueId,
          leagueName:
            league.leagueName,
          officialLeague:
            league.officialLeague,
          createdByAdmin:
            league.createdByAdmin,
        }
      );

      return null;
    }

    logOfficialLeague(
      league,
      source
    );

    await syncFlagshipLeagueSettingOptional(
      league.id,
      league.leagueName
    );

    return league;
  } catch (error) {
    console.warn(
      `[ONBOARDING] ${source} failed`,
      error
    );

    return null;
  }
}

export function resetOnboardingRedirectCount() {
  sessionStorage.removeItem(
    ONBOARDING_REDIRECT_KEY
  );
}

export function trackOnboardingRedirect(
  reason
) {
  const count =
    Number(
      sessionStorage.getItem(
        ONBOARDING_REDIRECT_KEY
      ) || 0
    ) + 1;

  sessionStorage.setItem(
    ONBOARDING_REDIRECT_KEY,
    String(count)
  );

  console.log(
    "[ONBOARDING] redirect reason",
    {
      reason,
      count,
    }
  );

  return count;
}

export function hasExceededOnboardingRedirects(
  max = 3
) {
  const count = Number(
    sessionStorage.getItem(
      ONBOARDING_REDIRECT_KEY
    ) || 0
  );

  return count >= max;
}

function isFlagshipLeagueByName(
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

function isOfficialLeagueCandidate(
  league
) {
  if (!league?.id) {
    return false;
  }

  if (!isLeagueActive(league)) {
    return false;
  }

  return (
    isFlagshipLeague(league) ||
    isFlagshipLeagueByName(league)
  );
}

export function isFlagshipLeague(
  league
) {
  if (!league) {
    return false;
  }

  if (
    league.officialLeague === true ||
    league.requiredLeague === true ||
    league.isFlagshipLeague === true ||
    league.autoJoin === true
  ) {
    return true;
  }

  return isFlagshipLeagueByName(league);
}

function isResolvableOfficialLeague(
  league
) {
  return isOfficialLeagueCandidate(
    league
  );
}

export function getFlagshipLeagueFields(
  leagueName
) {
  const isFlagship =
    normalizeLeagueName(
      leagueName
    ) ===
    normalizeLeagueName(
      FLAGSHIP_LEAGUE_NAME
    );

  if (!isFlagship) {
    return {};
  }

  return {
    isFlagshipLeague: true,
    officialLeague: true,
    createdByAdmin: true,
    requiredLeague: true,
    autoJoin: true,
    leagueType:
      LEAGUE_TYPE_SEASON_LONG,
    leagueDescription:
      FLAGSHIP_LEAGUE_DESCRIPTION,
    mandatoryMembership: true,
  };
}

export async function syncFlagshipLeagueSetting(
  leagueId,
  leagueName
) {
  if (!leagueId) {
    return;
  }

  await setDoc(
    doc(db, "settings", "flagship"),
    {
      leagueId,
      leagueName:
        leagueName ||
        FLAGSHIP_LEAGUE_NAME,
      updatedAt:
        serverTimestamp(),
    },
    { merge: true }
  );
}

async function syncFlagshipLeagueSettingOptional(
  leagueId,
  leagueName
) {
  try {
    await syncFlagshipLeagueSetting(
      leagueId,
      leagueName
    );
  } catch (error) {
    console.warn(
      "[ONBOARDING] flagship settings sync skipped",
      error?.message || error
    );
  }
}

export async function confirmOfficialLeaguePicks(
  uid,
  leagueId,
  { mode = "live" } = {}
) {
  if (!uid || !leagueId) {
    return false;
  }

  try {
    const userRef = doc(
      db,
      "users",
      uid
    );

    const userConfirmPayload = {
      hasCompletedOfficialPicks: true,
      officialLeagueCompleted: true,
      officialPicksCompletedAt:
        serverTimestamp(),
      officialLeaguePicksConfirmed: true,
      officialLeagueCompletedAt:
        serverTimestamp(),
      officialLeagueJoined: true,
      officialLeaguePickDate:
        serverTimestamp(),
      officialLeagueId: leagueId,
      championshipPrizesAcknowledged: true,
      championshipPrizesAcknowledgedAt:
        serverTimestamp(),
    };

    logOnboardingFirestoreOperation(
      "STEP 7a confirmOfficialLeaguePicks updateDoc user",
      {
        operation: "updateDoc",
        collectionPath: "users",
        documentPath: `users/${uid}`,
        uid,
        payload: userConfirmPayload,
      }
    );

    await updateDoc(
      userRef,
      userConfirmPayload
    );

    if (!isBetaMode(mode)) {
      logOnboardingFirestoreOperation(
        "STEP 7b confirmOfficialLeaguePicks lockMemberConferencePicks setDoc",
        {
          operation: "setDoc",
          collectionPath: `leagues/${leagueId}/members`,
          documentPath: `leagues/${leagueId}/members/${uid}`,
          uid,
          payload: "(buildConferenceLockFields)",
        }
      );

      await lockMemberConferencePicks(
        {
          leagueId,
          uid,
        }
      );
    }

    const userSnapshot =
      await getDoc(userRef);
    const userData =
      userSnapshot.exists()
        ? userSnapshot.data()
        : {};

    console.log(
      "Official Picks Status",
      {
        uid,
        hasCompletedOfficialPicks:
          userData.hasCompletedOfficialPicks ===
          true,
        officialLeagueCompleted:
          userData.officialLeagueCompleted ===
          true,
      }
    );

    return true;
  } catch (error) {
    console.error(
      "[ONBOARDING] confirm official picks failed",
      {
        code: error?.code,
        message: error?.message,
        uid,
        leagueId,
        mode,
      },
      error
    );

    throw new Error(
      error?.message ||
        "Unable to confirm your official picks."
    );
  }
}

function pickPreferredOfficialLeague(
  leagues = []
) {
  if (!Array.isArray(leagues)) {
    return null;
  }

  const activeLeagues =
    leagues.filter(
      (league) =>
        isResolvableOfficialLeague(
          league
        )
    );

  if (activeLeagues.length === 0) {
    return null;
  }

  const requiredLeague =
    activeLeagues.find(
      (league) =>
        league?.requiredLeague ===
          true ||
        league?.isFlagshipLeague ===
          true ||
        league?.officialLeague ===
          true
    );

  return (
    requiredLeague ||
    activeLeagues[0] ||
    null
  );
}

async function queryOfficialLeagues(
  field,
  value = true,
  maxResults = 25
) {
  const snapshot =
    await getDocs(
      query(
        collection(db, "leagues"),
        where(field, "==", value),
        limit(maxResults)
      )
    );

  return snapshot.docs.map(
    (leagueDoc) => ({
      id: leagueDoc.id,
      ...leagueDoc.data(),
    })
  );
}

async function getOfficialLeagueInternal(
  options = {}
) {
  const { uid } = options;

  const rememberedId =
    getRememberedOfficialLeagueId();

  const rememberedLeague =
    await resolveOfficialLeagueById(
      rememberedId,
      "session"
    );

  if (rememberedLeague) {
    return rememberedLeague;
  }

  if (uid) {
    try {
      const userSnapshot =
        await getDoc(
          doc(db, "users", uid)
        );

      if (userSnapshot.exists()) {
        const userLeague =
          await resolveOfficialLeagueById(
            userSnapshot.data()
              ?.officialLeagueId,
            "user doc"
          );

        if (userLeague) {
          return userLeague;
        }
      }
    } catch (error) {
      console.warn(
        "[ONBOARDING] user doc lookup failed",
        error
      );
    }
  }

  try {
    const settingsDoc =
      await getDoc(
        doc(
          db,
          "settings",
          "flagship"
        )
      );

    if (settingsDoc.exists()) {
      const settingsLeague =
        await resolveOfficialLeagueById(
          settingsDoc.data()
            ?.leagueId,
          "settings"
        );

      if (settingsLeague) {
        return settingsLeague;
      }
    }
  } catch (error) {
    console.warn(
      "[ONBOARDING] settings lookup failed",
      error
    );
  }

  try {
    const snapshot =
      await getDocs(
        query(
          collection(
            db,
            "leagues"
          ),
          where(
            "officialLeague",
            "==",
            true
          ),
          limit(1)
        )
      );

    if (snapshot.empty) {
      console.error(
        "[ONBOARDING] Official league query returned 0 results",
        {
          field: "officialLeague",
        }
      );
    } else {
      const league = {
        id: snapshot.docs[0].id,
        ...snapshot.docs[0].data(),
      };

      if (
        isTrustedOfficialLeague(
          league
        )
      ) {
        logOfficialLeague(
          league,
          "query officialLeague"
        );

        await syncFlagshipLeagueSettingOptional(
          league.id,
          league.leagueName
        );

        return league;
      }
    }
  } catch (error) {
    console.warn(
      "[ONBOARDING] officialLeague query failed",
      error
    );
  }

  try {
    const adminLeagues =
      await queryOfficialLeagues(
        "createdByAdmin",
        true
      );

    const preferred =
      pickPreferredOfficialLeague(
        adminLeagues
      ) ||
      adminLeagues.find(
        isFlagshipLeagueByName
      );

    if (preferred) {
      logOfficialLeague(
        preferred,
        "query createdByAdmin"
      );

      await syncFlagshipLeagueSettingOptional(
        preferred.id,
        preferred.leagueName
      );

      return preferred;
    }
  } catch (error) {
    console.warn(
      "[ONBOARDING] createdByAdmin query failed",
      error
    );
  }

  const queryFields = [
    "requiredLeague",
    "isFlagshipLeague",
    "autoJoin",
  ];

  for (const field of queryFields) {
    try {
      const leagues =
        await queryOfficialLeagues(
          field,
          true,
          1
        );

      const preferred =
        pickPreferredOfficialLeague(
          leagues
        ) ||
        leagues.find(
          isOfficialLeagueCandidate
        );

      if (preferred) {
        logOfficialLeague(
          preferred,
          `query ${field}`
        );

        await syncFlagshipLeagueSettingOptional(
          preferred.id,
          preferred.leagueName
        );

        return preferred;
      }
    } catch (error) {
      console.warn(
        `[ONBOARDING] ${field} query failed`,
        error
      );
    }
  }

  try {
    const snapshot =
      await getDocs(
        collection(db, "leagues")
      );

    if (!snapshot?.docs?.length) {
      return null;
    }

    for (const leagueDoc of snapshot.docs) {
      if (!leagueDoc?.exists?.()) {
        continue;
      }

      const league = {
        id: leagueDoc.id,
        ...leagueDoc.data(),
      };

      if (
        isOfficialLeagueCandidate(
          league
        )
      ) {
        logOfficialLeague(
          league,
          "legacy scan"
        );

        await syncFlagshipLeagueSettingOptional(
          league.id,
          league.leagueName
        );

        return league;
      }
    }
  } catch (error) {
    console.warn(
      "[ONBOARDING] legacy scan failed",
      error
    );
  }

  console.error(
    "[ONBOARDING] Official league not found after all lookups"
  );

  return null;
}

export async function getOfficialLeague(
  options = {}
) {
  if (
    !options.skipCache &&
    cachedOfficialLeague?.id &&
    Date.now() - cacheTimestamp <
      CACHE_TTL_MS
  ) {
    logOfficialLeague(
      cachedOfficialLeague,
      "cache"
    );

    return cachedOfficialLeague;
  }

  const league =
    await getOfficialLeagueInternal(
      options
    );

  if (league?.id) {
    cachedOfficialLeague = league;
    cacheTimestamp = Date.now();
    rememberOfficialLeagueId(
      league.id
    );
  } else {
    logOfficialLeagueQueryResult(
      null,
      "getOfficialLeague"
    );
  }

  return league;
}

export const findOfficialLeague =
  getOfficialLeague;

export const findFlagshipLeague =
  getOfficialLeague;

export function buildFlagshipTeamSelectionPath(
  leagueId
) {
  if (!leagueId) {
    return null;
  }

  return `/league/${leagueId}/team-selection`;
}

export function buildOfficialTeamSelectionPath() {
  return "/official/team-selection";
}

export async function getFlagshipTeamSelectionPath(
  user
) {
  if (!user?.uid) {
    return {
      path: buildOfficialTeamSelectionPath(),
      leagueId: null,
      needsPicks: true,
      picksConfirmed: false,
      message: null,
      timedOut: false,
    };
  }

  try {
    const status =
      await getFlagshipOnboardingStatus(
        user
      );

    return {
      path:
        buildFlagshipTeamSelectionPath(
          status.leagueId
        ) ||
        buildOfficialTeamSelectionPath(),
      leagueId: status.leagueId,
      needsPicks: status.needsPicks,
      picksConfirmed:
        status.picksConfirmed,
      message: status.message,
      timedOut:
        status.timedOut || false,
    };
  } catch (error) {
    console.warn(
      "[ONBOARDING] team selection path failed",
      error
    );

    return {
      path: buildOfficialTeamSelectionPath(),
      leagueId: null,
      needsPicks: true,
      picksConfirmed: false,
      message: null,
      timedOut: true,
    };
  }
}

export async function ensureOfficialLeagueMembership(
  user,
  options = {}
) {
  const uid = user?.uid;
  const email = user?.email;
  const preferredLeagueId =
    options?.leagueId || null;

  if (!uid || !email) {
    return {
      joined: false,
      added: false,
      alreadyPresent: false,
      rejoined: false,
      league: null,
      message: null,
    };
  }

  let officialLeague = null;

  if (preferredLeagueId) {
    officialLeague =
      await resolveOfficialLeagueById(
        preferredLeagueId,
        "session"
      );
  }

  if (!officialLeague?.id) {
    officialLeague =
      await getOfficialLeague({
        uid,
      });
  }

  if (!officialLeague?.id) {
    console.warn(
      "[ONBOARDING] Official membership skipped — league not found"
    );

    return {
      joined: false,
      added: false,
      alreadyPresent: false,
      rejoined: false,
      league: null,
      message: null,
    };
  }

  try {
    const memberRef = doc(
      db,
      "leagues",
      officialLeague.id,
      "members",
      uid
    );
    logOnboardingFirestoreOperation(
      "STEP 1a ensureOfficialLeagueMembership getDoc member",
      {
        operation: "getDoc",
        collectionPath: `leagues/${officialLeague.id}/members`,
        documentPath: `leagues/${officialLeague.id}/members/${uid}`,
        uid,
        payload: null,
      }
    );

    const existingMember =
      await getDoc(memberRef);

    const wasMember =
      officialLeague.members?.includes(
        email
      ) ||
      existingMember.exists();

    if (!wasMember) {
      logOnboardingFirestoreOperation(
        "STEP 1b ensureOfficialLeagueMembership updateDoc league members",
        {
          operation: "updateDoc",
          collectionPath: "leagues",
          documentPath: `leagues/${officialLeague.id}`,
          uid,
          payload: {
            members: `arrayUnion(${email})`,
          },
        }
      );

      await updateDoc(
        doc(
          db,
          "leagues",
          officialLeague.id
        ),
        {
          members:
            arrayUnion(email),
        }
      );

      console.log(
        "[ONBOARDING] Official membership added",
        {
          uid,
          email,
          leagueId:
            officialLeague.id,
        }
      );
    } else {
      console.log(
        "[ONBOARDING] Official membership found",
        {
          uid,
          email,
          leagueId:
            officialLeague.id,
        }
      );
    }

    const username =
      await getUsernameForUser(
        uid,
        "Player"
      );

    logOnboardingFirestoreOperation(
      "STEP 1c ensureOfficialLeagueMembership setDoc member stub",
      {
        operation: "setDoc",
        collectionPath: `leagues/${officialLeague.id}/members`,
        documentPath: `leagues/${officialLeague.id}/members/${uid}`,
        uid,
        payload: { email, username: "(resolved)" },
      }
    );

    await setDoc(
      memberRef,
      {
        email,
        username,
      },
      { merge: true }
    );

    await syncFlagshipLeagueSettingOptional(
      officialLeague.id,
      officialLeague.leagueName
    );

    if (!wasMember) {
      try {
        await handleRealMemberJoinedOfficialLeague(
          officialLeague.id
        );
      } catch (populationError) {
        console.warn(
          "[ONBOARDING] Demo population sync failed",
          populationError
        );
      }
    }

    return {
      joined: true,
      added: !wasMember,
      alreadyPresent: wasMember,
      rejoined: !wasMember,
      league: officialLeague,
      message: !wasMember
        ? FLAGSHIP_REQUIRED_MESSAGE
        : null,
    };
  } catch (error) {
    console.warn(
      "[ONBOARDING] Official membership write failed",
      error
    );

    return {
      joined: false,
      added: false,
      alreadyPresent: false,
      rejoined: false,
      league: officialLeague,
      message: null,
      error,
    };
  }
}

export const ensureFlagshipMembership =
  ensureOfficialLeagueMembership;

export async function loadOfficialLeagueForUser(
  user
) {
  const league =
    await getOfficialLeague({
      uid: user?.uid,
    });

  logOfficialLeagueQueryResult(
    league,
    "loadOfficialLeagueForUser"
  );

  if (!league?.id) {
    return {
      league: null,
      leagueId: null,
      membership: null,
    };
  }

  const membership =
    await ensureOfficialLeagueMembership(
      user
    );

  return {
    league,
    leagueId: league.id,
    membership,
  };
}

export async function getFlagshipOnboardingStatus(
  user
) {
  if (!user?.uid) {
    return {
      ready: true,
      loading: false,
      needsPicks: true,
      picksConfirmed: false,
      leagueId: null,
      message: null,
      timedOut: false,
    };
  }

  try {
    const userDocRef = doc(
      db,
      "users",
      user.uid
    );
    const userSnapshot =
      await getDoc(userDocRef);
    const userData =
      userSnapshot.exists()
        ? userSnapshot.data()
        : {};

    const picksConfirmedOnUser =
      userData.hasCompletedOfficialPicks ===
        true ||
      userData.officialLeagueCompleted ===
        true ||
      userData.officialLeaguePicksConfirmed ===
        true;

    console.log(
      "Official Picks Status",
      {
        uid: user.uid,
        hasCompletedOfficialPicks:
          userData.hasCompletedOfficialPicks ===
          true,
        officialLeagueCompleted:
          userData.officialLeagueCompleted ===
          true,
      }
    );

    if (picksConfirmedOnUser) {
      console.log(
        "[ONBOARDING] Official picks found (user doc)",
        {
          officialLeagueId:
            userData.officialLeagueId,
          hasCompletedOfficialPicks:
            userData.hasCompletedOfficialPicks,
          officialLeaguePicksConfirmed:
            userData.officialLeaguePicksConfirmed,
        }
      );

      return {
        ready: true,
        loading: false,
        needsPicks: false,
        picksConfirmed: true,
        leagueId:
          userData.officialLeagueId ||
          cachedOfficialLeague?.id ||
          null,
        message: null,
        timedOut: false,
      };
    }

    const membership =
      await ensureOfficialLeagueMembership(
        user
      );

    if (!membership?.league?.id) {
      return {
        ready: true,
        loading: false,
        needsPicks: true,
        picksConfirmed: false,
        leagueId: null,
        message: null,
        timedOut: false,
      };
    }

    const memberDoc =
      await getDoc(
        doc(
          db,
          "leagues",
          membership.league.id,
          "members",
          user.uid
        )
      );

    const memberData =
      memberDoc.exists()
        ? memberDoc.data()
        : {};

    const picksComplete =
      hasCompleteTeamPicks(
        memberData
      );

    console.log(
      "[ONBOARDING] Official picks status",
      {
        leagueId:
          membership.league.id,
        picksComplete,
        memberExists:
          memberDoc.exists(),
      }
    );

    if (picksComplete) {
      const championshipAcknowledged =
        userData.championshipPrizesAcknowledged ===
        true;

      if (picksConfirmedOnUser) {
        resetOnboardingRedirectCount();

        return {
          ready: true,
          loading: false,
          needsPicks: false,
          picksConfirmed: true,
          leagueId:
            membership.league.id,
          message: null,
          timedOut: false,
        };
      }

      if (!championshipAcknowledged) {
        return {
          ready: true,
          loading: false,
          needsPicks: true,
          picksConfirmed: false,
          leagueId:
            membership.league.id,
          message: null,
          timedOut: false,
        };
      }

      try {
        await confirmOfficialLeaguePicks(
          user.uid,
          membership.league.id
        );
      } catch (confirmError) {
        console.warn(
          "[ONBOARDING] auto-confirm official picks failed",
          confirmError
        );

        return {
          ready: true,
          loading: false,
          needsPicks: true,
          picksConfirmed: false,
          leagueId:
            membership.league.id,
          message: null,
          timedOut: false,
        };
      }

      resetOnboardingRedirectCount();

      return {
        ready: true,
        loading: false,
        needsPicks: false,
        picksConfirmed: true,
        leagueId:
          membership.league.id,
        message: null,
        timedOut: false,
      };
    }

    const needsPicks =
      !picksComplete ||
      !picksConfirmedOnUser;

    return {
      ready: true,
      loading: false,
      needsPicks,
      picksConfirmed: false,
      leagueId:
        membership.league.id,
      message: membership.message,
      timedOut: false,
    };
  } catch (error) {
    console.warn(
      "[ONBOARDING] onboarding status failed",
      error
    );

    const timedOut =
      error?.message?.includes(
        "timed out"
      );

    return {
      ready: true,
      loading: false,
      needsPicks: true,
      picksConfirmed: false,
      leagueId: null,
      message: null,
      timedOut,
    };
  }
}

export async function getOfficialLeagueMemberPicks(
  user
) {
  const uid = user?.uid;

  if (!uid) {
    return null;
  }

  let officialLeagueId =
    user?.officialLeagueId || null;

  if (!officialLeagueId) {
    try {
      const userSnapshot =
        await getDoc(
          doc(db, "users", uid)
        );

      if (userSnapshot.exists()) {
        officialLeagueId =
          userSnapshot.data()
            ?.officialLeagueId ||
          null;
      }
    } catch (error) {
      console.warn(
        "[Dashboard] official league id lookup failed",
        error
      );
    }
  }

  const officialLeague =
    officialLeagueId
      ? await resolveOfficialLeagueById(
          officialLeagueId,
          "user doc"
        )
      : await getOfficialLeague({
          uid,
        });

  if (!officialLeague?.id) {
    console.warn(
      "[Dashboard] official league member picks skipped — league not found"
    );

    return null;
  }

  try {
    const memberDoc =
      await getDoc(
        doc(
          db,
          "leagues",
          officialLeague.id,
          "members",
          uid
        )
      );

    const memberData =
      memberDoc.exists()
        ? memberDoc.data()
        : {};

    const picks = {
      leagueId: officialLeague.id,
      leagueName:
        FLAGSHIP_LEAGUE_NAME,
      secTeam:
        memberData.secTeam || null,
      bigTenTeam:
        memberData.bigTenTeam ||
        null,
      accTeam:
        memberData.accTeam || null,
      big12Team:
        memberData.big12Team ||
        null,
      g5Team:
        memberData.g5Team || null,
      armyScore:
        memberData.armyScore ??
        null,
      navyScore:
        memberData.navyScore ??
        null,
      totalPoints:
        memberData.totalPoints || 0,
    };

    console.log(
      "[Dashboard] official league member picks loaded",
      {
        leagueId: picks.leagueId,
        secTeam: picks.secTeam,
        bigTenTeam: picks.bigTenTeam,
        accTeam: picks.accTeam,
        big12Team: picks.big12Team,
        g5Team: picks.g5Team,
      }
    );

    return picks;
  } catch (error) {
    console.warn(
      "[Dashboard] official league member picks failed",
      error
    );

    return null;
  }
}

export function shouldHideLeagueOwner(
  league
) {
  return (
    league?.officialLeague ===
      true ||
    league?.createdByAdmin ===
      true ||
    league?.isAdminLeague === true
  );
}

export function isFlagshipPicksLocked(
  league,
  memberData,
  isAdmin = false,
  mode = "live"
) {
  if (isBetaMode(mode)) {
    return false;
  }

  if (
    !isFlagshipLeague(league) ||
    isAdmin
  ) {
    return false;
  }

  if (memberData?.picksLocked === true) {
    return true;
  }

  if (
    memberData?.canEditTeams ===
    false
  ) {
    return true;
  }

  if (memberData?.teamsLocked) {
    return true;
  }

  return hasCompleteTeamPicks(
    memberData || {}
  );
}
