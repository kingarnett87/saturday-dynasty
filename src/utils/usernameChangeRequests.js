import {
  collection,
  getDocs,
  query,
  where,
  limit,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import { callCloudFunction } from "./cloudFunctions";

export async function getPendingUsernameChangeRequest(
  userId
) {
  if (!userId) {
    return null;
  }

  const snapshot = await getDocs(
    query(
      collection(
        db,
        "usernameChangeRequests"
      ),
      where("userId", "==", userId),
      where("status", "==", "pending"),
      limit(1)
    )
  );

  if (snapshot.empty) {
    return null;
  }

  const docSnap = snapshot.docs[0];

  return {
    id: docSnap.id,
    ...docSnap.data(),
  };
}

export async function submitUsernameChangeRequest(
  requestedUsername
) {
  if (!auth.currentUser) {
    throw new Error(
      "Not logged in."
    );
  }

  return callCloudFunction(
    "submitUsernameChangeRequest",
    { requestedUsername }
  );
}

export async function reviewUsernameChangeRequest({
  requestId,
  action,
  rejectionReason = "",
}) {
  if (!auth.currentUser) {
    throw new Error(
      "Not logged in."
    );
  }

  return callCloudFunction(
    "reviewUsernameChangeRequest",
    {
      requestId,
      action,
      rejectionReason,
    }
  );
}

export async function loadPendingUsernameChangeRequests() {
  const snapshot = await getDocs(
    query(
      collection(
        db,
        "usernameChangeRequests"
      ),
      where("status", "==", "pending")
    )
  );

  return snapshot.docs
    .map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }))
    .sort((a, b) => {
      const aTime =
        a.submittedAt?.toMillis?.() ||
        0;
      const bTime =
        b.submittedAt?.toMillis?.() ||
        0;
      return bTime - aTime;
    });
}
