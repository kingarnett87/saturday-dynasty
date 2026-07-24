import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  arrayUnion,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  normalizeLeagueCode,
} from "../config/appLinks";
import {
  addLeagueActivity,
  getUsernameForUser,
} from "./leagueActivity";
import {
  isLeagueActive,
} from "./leagueNameUniqueness";
import {
  isLeagueSuspended,
} from "./leagueModeration";
import {
  getLeagueHomePath,
  isUserLeagueMember,
} from "./leagueMembership";
import {
  createMemberJoinPayload,
} from "./memberJoinMetadata";
import {
  getCachedSystemMode,
  DEFAULT_SYSTEM_SETTINGS,
} from "./systemMode";
import {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
} from "./subscriptionAnalytics";

const STORAGE_KEY =
  "sd-pending-league-invite";

export function savePendingLeagueInvite({
  code,
  source = "invite_link",
}) {
  const normalized =
    normalizeLeagueCode(code);

  if (!normalized) {
    return null;
  }

  const payload = {
    code: normalized,
    source,
    savedAt: Date.now(),
  };

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage errors.
  }

  return payload;
}

export function loadPendingLeagueInvite() {
  try {
    const raw =
      localStorage.getItem(
        STORAGE_KEY
      );

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);
    const code = normalizeLeagueCode(
      parsed?.code
    );

    if (!code) {
      return null;
    }

    return {
      code,
      source:
        parsed?.source ||
        "invite_link",
      savedAt:
        parsed?.savedAt ?? null,
    };
  } catch {
    return null;
  }
}

export function clearPendingLeagueInvite() {
  try {
    localStorage.removeItem(
      STORAGE_KEY
    );
  } catch {
    // Ignore storage errors.
  }
}

export function hasPendingLeagueInvite() {
  return Boolean(
    loadPendingLeagueInvite()?.code
  );
}

export async function findLeagueByCode(
  code
) {
  const normalized =
    normalizeLeagueCode(code);

  if (!normalized) {
    return {
      league: null,
      error: "invalid_code",
      message:
        "Enter a valid league code.",
    };
  }

  const leagueQuery = query(
    collection(db, "leagues"),
    where(
      "leagueCode",
      "==",
      normalized
    )
  );

  const snapshot =
    await getDocs(leagueQuery);

  if (snapshot.empty) {
    return {
      league: null,
      error: "not_found",
      message:
        "No league found with that code. Double-check and try again.",
    };
  }

  const leagueDoc =
    snapshot.docs[0];
  const leagueData =
    leagueDoc.data();

  if (!isLeagueActive(leagueData)) {
    return {
      league: null,
      error: "inactive",
      message:
        "No league found with that code. Double-check and try again.",
    };
  }

  if (
    isLeagueSuspended(leagueData)
  ) {
    return {
      league: null,
      error: "suspended",
      message:
        "This league is currently suspended and not accepting new members.",
    };
  }

  return {
    league: {
      id: leagueDoc.id,
      ...leagueData,
    },
    error: null,
    message: null,
  };
}

export async function joinLeagueForUser({
  league,
  user,
  currentWeek = DEFAULT_SYSTEM_SETTINGS.currentWeek,
  mode = getCachedSystemMode(),
  firstEligibleWeek = null,
  useMidseasonAddRule = false,
}) {
  if (!league?.id || !user?.uid) {
    throw new Error(
      "Unable to join this league right now."
    );
  }

  const memberCount =
    league.members?.length || 0;
  const memberLimit =
    league.memberLimit || 75;

  if (memberCount >= memberLimit) {
    throw new Error(
      "This league is full."
    );
  }

  await updateDoc(
    doc(db, "leagues", league.id),
    {
      members: arrayUnion(
        user.email
      ),
    }
  );

  await setDoc(
    doc(
      db,
      "leagues",
      league.id,
      "members",
      user.uid
    ),
    {
      email: user.email,
      username:
        await getUsernameForUser(
          user.uid,
          "Player"
        ),
      totalPoints: 0,
      ...createMemberJoinPayload({
        currentWeek,
        mode,
        firstEligibleWeek,
        useMidseasonAddRule,
      }),
    },
    { merge: true }
  );

  const username =
    await getUsernameForUser(
      user.uid,
      "Player"
    );

  await addLeagueActivity(
    league.id,
    "member_joined",
    username,
    "Joined the league"
  );

  await trackSubscriptionEvent(
    SUBSCRIPTION_ANALYTICS_EVENTS.JOIN_LEAGUE,
    {
      uid: user.uid,
    }
  );

  return {
    leagueId: league.id,
    leagueName:
      league.leagueName ||
      "Saturday Dynasty League",
  };
}

export async function processPendingLeagueInvite(
  user
) {
  const pending =
    loadPendingLeagueInvite();

  if (!pending?.code || !user?.uid) {
    return {
      processed: false,
    };
  }

  try {
    const { league, error, message } =
      await findLeagueByCode(
        pending.code
      );

    if (!league) {
      clearPendingLeagueInvite();

      return {
        processed: false,
        error,
        message,
      };
    }

    const identity = {
      email: user.email,
      uid: user.uid,
    };

    if (
      isUserLeagueMember(
        league,
        identity
      )
    ) {
      clearPendingLeagueInvite();

      return {
        processed: true,
        action: "opened",
        leagueId: league.id,
        homePath:
          getLeagueHomePath(
            league.id
          ),
        leagueName:
          league.leagueName ||
          "Saturday Dynasty League",
      };
    }

    const joinResult =
      await joinLeagueForUser({
        league,
        user,
      });

    await trackSubscriptionEvent(
      SUBSCRIPTION_ANALYTICS_EVENTS.INVITE_ACCEPTED,
      {
        uid: user.uid,
      }
    );

    clearPendingLeagueInvite();

    return {
      processed: true,
      action: "joined",
      leagueId: joinResult.leagueId,
      homePath: getLeagueHomePath(
        joinResult.leagueId
      ),
      leagueName:
        joinResult.leagueName,
    };
  } catch (error) {
    const errorMessage =
      String(
        error?.message || ""
      );

    if (
      errorMessage
        .toLowerCase()
        .includes("full")
    ) {
      return {
        processed: false,
        error: "full",
        message:
          "This league is full. Ask the commissioner to free a spot, or try again later.",
      };
    }

    clearPendingLeagueInvite();

    return {
      processed: false,
      error: "unknown",
      message:
        "Unable to join this league. Check the invite link and try again.",
    };
  }
}
