import { auth } from "../firebase";
import {
  logSmsInviteStep,
  maskPhoneNumber,
} from "./smsInviteLogging";

const PROJECT_ID = "saturday-dynasty";
const REGION = "us-central1";

const DEFAULT_FUNCTIONS_BASE = `https://${REGION}-${PROJECT_ID}.cloudfunctions.net`;

function getFunctionsBaseUrl() {
  if (
    import.meta.env
      .VITE_FUNCTIONS_BASE_URL
  ) {
    return import.meta.env
      .VITE_FUNCTIONS_BASE_URL;
  }

  return DEFAULT_FUNCTIONS_BASE;
}

function getFunctionUrl(functionName) {
  return `${getFunctionsBaseUrl()}/${functionName}`;
}

export async function callCloudFunction(
  functionName,
  data = {}
) {
  if (!auth.currentUser) {
    throw new Error(
      "Not logged in."
    );
  }

  const functionUrl =
    getFunctionUrl(functionName);
  const isSmsInvite =
    functionName ===
    "sendLeagueInviteSMS";

  if (isSmsInvite) {
    logSmsInviteStep(
      "client_http_request_start",
      {
        functionName,
        functionUrl,
        leagueId: data?.leagueId || null,
        phoneMasked: maskPhoneNumber(
          data?.phoneNumber
        ),
        customMessageLength: String(
          data?.customMessage || ""
        ).trim().length,
      }
    );
  }

  const token =
    await auth.currentUser.getIdToken(
      true
    );

  const response = await fetch(
    functionUrl,
    {
      method: "POST",
      headers: {
        "Content-Type":
          "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  );

  let payload = null;

  try {
    payload = await response.json();
  } catch (parseError) {
    console.error(parseError);

    if (isSmsInvite) {
      logSmsInviteStep(
        "client_http_response_parse_failed",
        {
          status: response.status,
          ok: response.ok,
        }
      );
    }
  }

  if (isSmsInvite) {
    logSmsInviteStep(
      "client_http_response_received",
      {
        status: response.status,
        ok: response.ok,
        error:
          payload?.error || null,
        sid: payload?.sid || null,
        deliveryStatus:
          payload?.status || null,
      }
    );
  }

  if (!response.ok) {
    const error = new Error(
      payload?.error ||
        `Request failed (${response.status}).`
    );
    error.status = response.status;
    throw error;
  }

  return payload;
}
