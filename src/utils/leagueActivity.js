import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";

export async function getUsernameForUser(
  uid,
  fallbackEmail
) {
  try {
    const userDoc = await getDoc(
      doc(db, "users", uid)
    );

    if (userDoc.exists()) {
      return (
        userDoc.data().username ||
        fallbackEmail
      );
    }
  } catch (error) {
    console.error(error);
  }

  return fallbackEmail;
}

export async function addLeagueActivity(
  leagueId,
  type,
  username,
  message
) {
  try {
    await addDoc(
      collection(
        db,
        "leagues",
        leagueId,
        "activity"
      ),
      {
        type,
        username: username || "",
        message,
        createdAt:
          serverTimestamp(),
      }
    );
  } catch (error) {
    console.error(
      "Failed to log league activity:",
      error
    );
  }
}
