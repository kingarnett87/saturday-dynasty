import {
  collection,
  addDoc,
  serverTimestamp,
  doc,
  getDoc,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  resolveSubscriptionTier,
} from "./subscriptionAccess";

export const SUBSCRIPTION_ANALYTICS_EVENTS = {
  ACCOUNT_CREATED: "account_created",
  CREATE_LEAGUE: "create_league",
  JOIN_LEAGUE: "join_league",
  INVITE_ACCEPTED: "invite_accepted",
  ONBOARDING_COMPLETED: "onboarding_completed",
  SEASON_PICKS_SUBMITTED: "season_picks_submitted",
  UPGRADE_MODAL_OPENED: "upgrade_modal_opened",
  UPGRADE_MODAL_CLOSED: "upgrade_modal_closed",
  SUBSCRIPTION_STARTED: "subscription_started",
  SUBSCRIPTION_CANCELLED: "subscription_cancelled",
  SUBSCRIPTION_RENEWED: "subscription_renewed",
  PAYMENT_FAILED: "payment_failed",
};

export async function trackSubscriptionEvent(
  event,
  user = null
) {
  const userId =
    user?.uid ||
    user?.id ||
    null;

  if (!userId || !event) {
    return;
  }

  let subscriptionTier =
    resolveSubscriptionTier(user);

  if (
    !user?.subscriptionTier &&
    !user?.ownerPlan
  ) {
    try {
      const userDoc = await getDoc(
        doc(db, "users", userId)
      );

      if (userDoc.exists()) {
        subscriptionTier =
          resolveSubscriptionTier(
            userDoc.data()
          );
      }
    } catch (error) {
      console.error(
        "[subscriptionAnalytics] user lookup",
        error
      );
    }
  }

  try {
    await addDoc(
      collection(
        db,
        "subscriptionAnalytics"
      ),
      {
        event,
        userId,
        subscriptionTier,
        timestamp:
          serverTimestamp(),
      }
    );
  } catch (error) {
    console.error(
      "[subscriptionAnalytics]",
      event,
      error
    );
  }
}
