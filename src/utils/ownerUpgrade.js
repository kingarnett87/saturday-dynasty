import {
  getFunctions,
  httpsCallable,
} from "firebase/functions";

import { app } from "../firebase";

const REGION = "us-central1";

function getFunctionsClient() {
  return getFunctions(
    app,
    REGION
  );
}

export async function requestOwnerPlanUpgrade(
  requestedPlan,
  sourceId = null
) {
  const functions =
    getFunctionsClient();
  const submitUpgrade =
    httpsCallable(
      functions,
      "submitPaidOwnerUpgrade"
    );

  const result =
    await submitUpgrade({
      requestedPlan,
      sourceId,
    });

  return result.data;
}

export async function approveOwnerUpgrade(
  requestId
) {
  const functions =
    getFunctionsClient();
  const approveUpgrade =
    httpsCallable(
      functions,
      "approveOwnerUpgrade"
    );

  const result =
    await approveUpgrade({
      requestId,
    });

  return result.data;
}

export async function rejectOwnerUpgrade(
  requestId
) {
  const functions =
    getFunctionsClient();
  const rejectUpgrade =
    httpsCallable(
      functions,
      "rejectOwnerUpgrade"
    );

  const result =
    await rejectUpgrade({
      requestId,
    });

  return result.data;
}
