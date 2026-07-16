import { signOut } from "firebase/auth";

import { auth } from "../firebase";
import {
  clearOfficialLeagueCache,
  OFFICIAL_LEAGUE_ID_SESSION_KEY,
} from "./flagshipLeague";

const SESSION_KEYS_TO_CLEAR = [
  OFFICIAL_LEAGUE_ID_SESSION_KEY,
  "onboarding_redirect_count",
  "flagshipMembershipMessage",
];

export function clearCachedUserData() {
  clearOfficialLeagueCache();

  for (const key of SESSION_KEYS_TO_CLEAR) {
    try {
      sessionStorage.removeItem(key);
    } catch (error) {
      console.warn(
        "[logout] failed to clear session key",
        key,
        error
      );
    }
  }

  try {
    sessionStorage.clear();
  } catch (error) {
    console.warn(
      "[logout] sessionStorage.clear failed",
      error
    );
  }

  try {
    const preservedLocalKeys = [];

    for (
      let index = 0;
      index < localStorage.length;
      index += 1
    ) {
      const key =
        localStorage.key(index);

      if (
        key?.startsWith(
          "sd-public-launch-banner-dismissed:"
        )
      ) {
        preservedLocalKeys.push({
          key,
          value:
            localStorage.getItem(key),
        });
      }
    }

    localStorage.clear();

    for (const entry of preservedLocalKeys) {
      if (entry.value != null) {
        localStorage.setItem(
          entry.key,
          entry.value
        );
      }
    }
  } catch (error) {
    console.warn(
      "[logout] localStorage.clear failed",
      error
    );
  }
}

export async function logoutUser() {
  clearCachedUserData();
  await signOut(auth);
}
