import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  resolvePublicDisplayName,
} from "./publicDisplay";
import {
  resolveUsername,
} from "./usernameResolver";

export async function getUsernameForUser(
  uid,
  fallbackLabel = "Player"
) {
  try {
    const userDoc = await getDoc(
      doc(db, "users", uid)
    );

    if (userDoc.exists()) {
      return resolvePublicDisplayName(
        {
          username:
            userDoc.data()
              .username,
          uid,
          fallback:
            fallbackLabel,
        }
      );
    }
  } catch (error) {
    console.error(error);
  }

  return resolvePublicDisplayName(
    {
      uid,
      fallback: fallbackLabel,
    }
  );
}

export async function addLeagueActivity(
  leagueId,
  type,
  username,
  message,
  uid = null
) {
  const collectionName =
    "leagues/activity";
  const documentPath = `leagues/${leagueId}/activity/{autoId}`;
  const resolvedUsername =
    await resolveUsername(
      uid,
      username
    );
  const payload = {
    type,
    uid,
    username: resolvedUsername,
    message,
    createdAt:
      serverTimestamp(),
  };

  console.log(
    "Writing to collection:",
    collectionName
  );
  console.log(
    "Document path:",
    documentPath
  );
  console.log("Data:", payload);

  try {
    await addDoc(
      collection(
        db,
        "leagues",
        leagueId,
        "activity"
      ),
      payload
    );
  } catch (error) {
    console.warn(
      "League activity logging failed:",
      {
        collection: collectionName,
        documentPath,
        leagueId,
        type,
        code: error?.code,
        message: error?.message,
      },
      error
    );
  }
}
