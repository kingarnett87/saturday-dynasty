import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import {
  canUpgradeToPlan,
} from "./planPermissions";

export async function requestOwnerPlanUpgrade(
  requestedPlan
) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error(
      "Not logged in."
    );
  }

  const userDoc = await getDoc(
    doc(db, "users", user.uid)
  );

  if (!userDoc.exists()) {
    throw new Error(
      "User profile not found."
    );
  }

  const userData =
    userDoc.data();

  const currentPlan =
    userData.ownerPlan || "None";

  if (
    userData.ownerStatus !==
      "Approved" ||
    userData.isLeagueOwner !==
      true
  ) {
    throw new Error(
      "You must be an approved league owner to request a plan upgrade."
    );
  }

  if (
    !canUpgradeToPlan(
      currentPlan,
      requestedPlan
    )
  ) {
    throw new Error(
      "Owner plans may only move upward."
    );
  }

  const pendingQuery = query(
    collection(
      db,
      "ownerUpgradeRequests"
    ),
    where("uid", "==", user.uid),
    where(
      "status",
      "==",
      "Pending"
    )
  );

  const pendingSnapshot =
    await getDocs(pendingQuery);

  if (
    !pendingSnapshot.empty
  ) {
    throw new Error(
      "You already have a pending upgrade request."
    );
  }

  const username =
    userData.username ||
    user.email;

  await addDoc(
    collection(
      db,
      "ownerUpgradeRequests"
    ),
    {
      uid: user.uid,
      username,
      email: user.email,
      currentPlan,
      requestedPlan,
      status: "Pending",
      createdAt:
        serverTimestamp(),
    }
  );
}
