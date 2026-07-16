import {
  getFunctions,
  httpsCallable,
} from "firebase/functions";

import { app } from "../firebase";
import {
  updateSquarePaymentMethod,
} from "./squareBilling";

const REGION = "us-central1";

function getSubscriptionFunctions() {
  return getFunctions(
    app,
    REGION
  );
}

export async function cancelUserSubscription(
  user
) {
  const functions =
    getSubscriptionFunctions();
  const cancelSubscription =
    httpsCallable(
      functions,
      "cancelSubscription"
    );

  const result =
    await cancelSubscription({});

  return result.data;
}

export async function reactivateUserSubscription(
  user
) {
  const functions =
    getSubscriptionFunctions();
  const reactivateSubscription =
    httpsCallable(
      functions,
      "reactivateSubscription"
    );

  const result =
    await reactivateSubscription(
      {}
    );

  return result.data;
}

export async function updateUserPaymentMethod(
  user,
  sourceId
) {
  return updateSquarePaymentMethod(
    sourceId,
    user
  );
}
