const {
  FieldValue,
} = require("firebase-admin/firestore");

const SUBSCRIPTION_ANALYTICS_EVENTS = {
  SUBSCRIPTION_STARTED:
    "subscription_started",
  SUBSCRIPTION_CANCELLED:
    "subscription_cancelled",
  SUBSCRIPTION_RENEWED:
    "subscription_renewed",
};

async function trackSubscriptionEvent(
  firestore,
  event,
  {
    userId,
    subscriptionTier = "free",
  }
) {
  if (!userId || !event) {
    return;
  }

  try {
    await firestore
      .collection(
        "subscriptionAnalytics"
      )
      .add({
        event,
        userId,
        subscriptionTier,
        timestamp:
          FieldValue.serverTimestamp(),
      });
  } catch (error) {
    console.error(
      "[subscriptionAnalytics]",
      event,
      error
    );
  }
}

module.exports = {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
};
