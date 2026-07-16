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

export async function submitPaidOwnerApplication({
  sourceId = null,
  applicationData,
}) {
  const functions =
    getFunctionsClient();
  const submitApplication =
    httpsCallable(
      functions,
      "submitPaidOwnerApplication"
    );

  const result =
    await submitApplication({
      sourceId,
      applicationData,
    });

  return result.data;
}

export async function approveOwnerApplication(
  applicationId
) {
  const functions =
    getFunctionsClient();
  const approveApplication =
    httpsCallable(
      functions,
      "approveOwnerApplication"
    );

  const result =
    await approveApplication({
      applicationId,
    });

  return result.data;
}

export async function rejectOwnerApplication(
  applicationId
) {
  const functions =
    getFunctionsClient();
  const rejectApplication =
    httpsCallable(
      functions,
      "rejectOwnerApplication"
    );

  const result =
    await rejectApplication({
      applicationId,
    });

  return result.data;
}
