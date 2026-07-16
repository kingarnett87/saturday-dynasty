import {
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import {
  ADMIN_EMAIL,
  isAdminUser,
} from "./admin";

const SYSTEM_SETTINGS_PATH =
  "settings/system";

function normalizeUpdates(updates) {
  const normalized = { ...updates };

  if (
    normalized.currentWeek !==
    undefined
  ) {
    normalized.currentWeek = Number(
      normalized.currentWeek
    );
  }

  if (
    normalized.armyNavyLocked !==
    undefined
  ) {
    normalized.armyNavyLocked =
      normalized.armyNavyLocked ===
      true;
  }

  if (
    normalized.rosterPickOverride !==
    undefined
  ) {
    const override =
      normalized.rosterPickOverride;

    if (
      override === "locked" ||
      override === "unlocked" ||
      override === "auto"
    ) {
      normalized.rosterPickOverride =
        override;
    } else {
      normalized.rosterPickOverride =
        "auto";
    }
  }

  return normalized;
}

export async function writeSystemSettings(
  updates,
  context = "SYSTEM SETTINGS"
) {
  const user = auth.currentUser;
  const userEmail =
    user?.email ?? null;
  const isAdmin = isAdminUser(user);
  const payload =
    normalizeUpdates(updates);

  console.log(
    `[${context}] write attempt`,
    {
      path: SYSTEM_SETTINGS_PATH,
      userEmail,
      isAdmin,
      uid: user?.uid ?? null,
      payload,
    }
  );

  if (!user) {
    const error = new Error(
      "Not logged in."
    );
    console.error(
      `[${context}] blocked — no auth user`
    );
    throw error;
  }

  if (!isAdmin) {
    const error = new Error(
      `Admin access required. Current email: ${userEmail}`
    );
    console.error(
      `[${context}] blocked — not admin`,
      { userEmail }
    );
    throw error;
  }

  let tokenEmail = null;

  try {
    await user.getIdToken(true);

    const tokenResult =
      await user.getIdTokenResult();

    tokenEmail =
      tokenResult.claims.email ??
      null;

    console.log(
      `[${context}] auth token refreshed`,
      {
        tokenEmail,
        userEmail,
        emailVerified:
          tokenResult.claims
            .email_verified ??
          null,
        emailsMatch:
          tokenEmail ===
          userEmail,
        tokenMatchesAdmin:
          tokenEmail ===
          ADMIN_EMAIL,
      }
    );

    if (
      tokenEmail?.toLowerCase() !==
      ADMIN_EMAIL.toLowerCase()
    ) {
      const error = new Error(
        `Auth token email does not match admin (${ADMIN_EMAIL}). Token: ${tokenEmail ?? "missing"}. Sign out and sign back in.`
      );
      console.error(
        `[${context}] blocked — token email mismatch`,
        {
          tokenEmail,
          userEmail,
          adminEmail: ADMIN_EMAIL,
        }
      );
      throw error;
    }
  } catch (tokenError) {
    console.error(
      `[${context}] token refresh error`,
      {
        code: tokenError?.code,
        message:
          tokenError?.message,
        userEmail,
        tokenEmail,
      }
    );
    throw tokenError;
  }

  try {
    console.log(
      "Writing to collection:",
      "settings"
    );
    console.log(
      "Document path:",
      SYSTEM_SETTINGS_PATH
    );
    console.log("Data:", payload);

    await setDoc(
      doc(db, "settings", "system"),
      payload,
      { merge: true }
    );

    const resultSnap = await getDoc(
      doc(db, "settings", "system")
    );

    const firestoreResult =
      resultSnap.exists()
        ? resultSnap.data()
        : null;

    console.log(
      `[${context}] write success`,
      {
        path: SYSTEM_SETTINGS_PATH,
        payload,
        userEmail,
        tokenEmail,
        firestoreResult,
      }
    );

    return firestoreResult;
  } catch (error) {
    console.error(
      `[${context}] Firestore error`,
      {
        code: error?.code,
        message: error?.message,
        userEmail,
        tokenEmail,
        isAdmin,
        path: SYSTEM_SETTINGS_PATH,
        payload,
      }
    );
    throw error;
  }
}
