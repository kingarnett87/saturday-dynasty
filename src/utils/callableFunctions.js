import { httpsCallable } from "firebase/functions";

import {
  app,
  auth,
  functions,
} from "../firebase";
import { callCloudFunction } from "./cloudFunctions";
import {
  logSmsInviteStep,
  maskPhoneNumber,
} from "./smsInviteLogging";

async function waitForAuthReady() {
  if (
    typeof auth.authStateReady ===
    "function"
  ) {
    await auth.authStateReady();
  }
}

export async function assertCallableAuth(
  label = "callable"
) {
  await waitForAuthReady();

  console.log(
    `[${label}] auth.currentUser`,
    auth.currentUser
  );

  const idToken =
    await auth.currentUser?.getIdToken();

  console.log(
    `[${label}] idToken`,
    idToken
  );

  console.log(
    `[${label}] firebase apps aligned`,
    {
      sameApp:
        auth.app ===
        functions.app,
      authAppName:
        auth.app.name,
      functionsAppName:
        functions.app.name,
      projectId:
        app.options.projectId,
      functionsRegion:
        functions.region,
    }
  );

  if (!auth.currentUser) {
    const error = new Error(
      "Please sign in to continue."
    );
    error.code =
      "functions/unauthenticated";
    throw error;
  }

  if (!idToken) {
    const error = new Error(
      "Unable to load authentication token. Please sign in again."
    );
    error.code =
      "functions/unauthenticated";
    throw error;
  }

  return {
    user: auth.currentUser,
    idToken,
  };
}

export async function sendLeagueInviteSMSCallable(
  payload
) {
  logSmsInviteStep(
    "client_auth_check_start",
    {
      leagueId:
        payload?.leagueId || null,
      phoneMasked: maskPhoneNumber(
        payload?.phoneNumber
      ),
    }
  );

  await assertCallableAuth(
    "sendLeagueInviteSMS"
  );

  logSmsInviteStep(
    "client_auth_ready",
    {
      uid:
        auth.currentUser?.uid ||
        null,
      leagueId:
        payload?.leagueId || null,
    }
  );

  return callCloudFunction(
    "sendLeagueInviteSMS",
    payload
  );
}

export async function sendLeagueInvitesCallable(
  payload
) {
  await assertCallableAuth(
    "sendLeagueInvites"
  );

  return callCloudFunction(
    "sendLeagueInvites",
    payload
  );
}

export async function invokeCallable(
  functionName,
  data = {}
) {
  await assertCallableAuth(
    functionName
  );

  const callable =
    httpsCallable(
      functions,
      functionName
    );
  const result =
    await callable(data);

  return result.data;
}
