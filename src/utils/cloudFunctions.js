import { auth } from "../firebase";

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

  const token =
    await auth.currentUser.getIdToken(
      true
    );

  const response = await fetch(
    getFunctionUrl(functionName),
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
  }

  if (!response.ok) {
    throw new Error(
      payload?.error ||
        `Request failed (${response.status}).`
    );
  }

  return payload;
}
