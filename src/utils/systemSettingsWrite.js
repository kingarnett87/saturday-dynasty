import {
  doc,
  setDoc,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import { isAdminUser } from "./planPermissions";

const SYSTEM_SETTINGS_PATH =
  "settings/system";

export async function writeSystemSettings(
  updates,
  context = "SYSTEM SETTINGS"
) {
  const user = auth.currentUser;
  const userEmail =
    user?.email ?? null;
  const isAdmin = isAdminUser(user);

  console.log(
    `[${context}] write attempt`,
    {
      path: SYSTEM_SETTINGS_PATH,
      userEmail,
      isAdmin,
      uid: user?.uid ?? null,
      payload: updates,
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
    const tokenResult =
      await user.getIdTokenResult(
        true
      );

    tokenEmail =
      tokenResult.claims.email ??
      null;

    console.log(
      `[${context}] auth token`,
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
      }
    );
  } catch (tokenError) {
    console.error(
      `[${context}] token refresh error`,
      {
        code: tokenError?.code,
        message:
          tokenError?.message,
      }
    );
  }

  try {
    await setDoc(
      doc(db, "settings", "system"),
      updates,
      { merge: true }
    );

    console.log(
      `[${context}] write success`,
      {
        path: SYSTEM_SETTINGS_PATH,
        payload: updates,
      }
    );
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
        payload: updates,
      }
    );
    throw error;
  }
}
