import { doc, getDoc } from "firebase/firestore";

import { db } from "../firebase";
import {
  DEFAULT_SYSTEM_SETTINGS,
  shouldSkipOnboarding,
} from "./systemMode";
import {
  ensureOfficialLeagueMembership,
  getFlagshipOnboardingStatus,
} from "./flagshipLeague";

export async function fetchSystemMode() {
  const snapshot = await getDoc(
    doc(db, "settings", "system")
  );

  return snapshot.exists()
    ? snapshot.data()?.mode ||
        DEFAULT_SYSTEM_SETTINGS.mode
    : DEFAULT_SYSTEM_SETTINGS.mode;
}

export async function resolvePostAuthDestination({
  uid,
  email,
  systemMode = null,
}) {
  const mode =
    systemMode ||
    (await fetchSystemMode());

  if (shouldSkipOnboarding(mode)) {
    return "/dashboard";
  }

  await ensureOfficialLeagueMembership({
    uid,
    email,
  });

  const status =
    await getFlagshipOnboardingStatus({
      uid,
      email,
    });

  if (status.picksConfirmed) {
    return "/dashboard";
  }

  if (status.leagueId) {
    return "/official/onboarding";
  }

  return "/official/onboarding";
}
