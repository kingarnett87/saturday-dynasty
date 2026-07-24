/**
 * iOS/Capacitor network instrumentation.
 * DISABLED by default — wraps window.fetch and can break Firebase Auth/Firestore.
 *
 * To enable for native debugging only, import this module before firebase.js:
 *   import "./debug/networkProbe.js";
 */
import { Capacitor } from "@capacitor/core";

const LOG = "[Probe]";
const FIREBASE_AUTH_HOST =
  "identitytoolkit.googleapis.com";

let probeInstalled = false;
let requestCounter = 0;

const firebaseInitMarkers = {
  initializeAppCalls: 0,
  initializeAuthCalls: 0,
  getAuthCalls: 0,
  getFirestoreCalls: 0,
};

function logRuntimeEnvironment() {
  console.log(`${LOG} origin`, window.location.origin);
  console.log(`${LOG} href`, window.location.href);
  console.log(`${LOG} userAgent`, navigator.userAgent);

  console.log(`${LOG} Capacitor.getPlatform()`, Capacitor.getPlatform());
  console.log(`${LOG} Capacitor.isNativePlatform()`, Capacitor.isNativePlatform());

  const { protocol, hostname, host, pathname } =
    window.location;

  console.log(`${LOG} Capacitor runtime URL breakdown`, {
    origin: window.location.origin,
    protocol,
    hostname,
    host,
    pathname,
    scheme: protocol.replace(/:$/, ""),
    inferredServerUrl: `${protocol}//${host}${pathname === "/" ? "" : pathname}`,
    configExpectation: {
      hostname: "localhost",
      iosScheme: "ionic",
      expectedOrigin: "ionic://localhost",
      alternateBadOrigins: [
        "capacitor://localhost",
        "https://localhost",
        "ionic://localhost",
        "file://",
      ],
    },
    matchesExpectedIonicOrigin:
      window.location.origin === "ionic://localhost",
    matchesCapacitorOrigin:
      window.location.origin === "capacitor://localhost",
    matchesHttpsLocalhost:
      window.location.origin === "https://localhost",
  });
}

function headersToObject(input, init) {
  const headers = new Headers(
    init?.headers ??
      (input instanceof Request
        ? input.headers
        : undefined)
  );
  const result = {};
  headers.forEach((value, key) => {
    result[key] = value;
  });
  return result;
}

function getBodyLength(body) {
  if (body == null) {
    return 0;
  }

  if (typeof body === "string") {
    return body.length;
  }

  if (body instanceof ArrayBuffer) {
    return body.byteLength;
  }

  if (ArrayBuffer.isView(body)) {
    return body.byteLength;
  }

  if (typeof FormData !== "undefined" && body instanceof FormData) {
    return null;
  }

  if (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) {
    return body.toString().length;
  }

  try {
    return JSON.stringify(body).length;
  } catch {
    return null;
  }
}

function resolveRequestDetails(input, init) {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.toString()
        : input instanceof Request
          ? input.url
          : String(input);

  const method =
    init?.method ??
    (input instanceof Request
      ? input.method
      : "GET");

  const headers = headersToObject(input, init);

  let body =
    init?.body ??
    (input instanceof Request && input.method !== "GET"
      ? input
      : null);

  let bodyLength = getBodyLength(body);

  if (
    bodyLength == null &&
    input instanceof Request &&
    !init?.body
  ) {
    bodyLength = "(Request body — length unknown without clone)";
  }

  return {
    url,
    method,
    headers,
    bodyLength,
  };
}

function isCallableFunctionsUrl(url) {
  return (
    url.includes(
      "cloudfunctions.net"
    ) ||
    url.includes(".run.app") ||
    url.includes(
      "cloudfunctions.googleapis.com"
    )
  );
}

function redactResponseBody(text) {
  if (!text) {
    return text;
  }

  try {
    const parsed = JSON.parse(text);
    const redacted = { ...parsed };

    if (redacted.idToken) {
      redacted.idToken = "[REDACTED]";
    }
    if (redacted.refreshToken) {
      redacted.refreshToken = "[REDACTED]";
    }
    if (redacted.password) {
      redacted.password = "[REDACTED]";
    }
    if (parsed?.error?.message) {
      redacted.error = {
        ...parsed.error,
        message: parsed.error.message,
      };
    }

    return JSON.stringify(redacted);
  } catch {
    return text.slice(0, 500);
  }
}

function logFetchError(error, context) {
  console.error(`${LOG} fetch threw`, {
    ...context,
    errorName: error?.name ?? null,
    errorMessage: error?.message ?? null,
    errorCode: error?.code ?? null,
    errorStack: error?.stack ?? null,
    errorCause: error?.cause ?? null,
    nestedDetails:
      error?.cause?.message ??
      error?.customData ??
      null,
  }, error);
}

function installFetchProbe() {
  if (probeInstalled) {
    console.warn(`${LOG} fetch probe already installed`);
    return;
  }

  if (typeof window.fetch !== "function") {
    console.error(`${LOG} window.fetch is not available — cannot probe`);
    return;
  }

  const originalFetch = window.fetch.bind(window);

  window.fetch = async function probedFetch(input, init) {
    const requestId = ++requestCounter;
    const timestamp = new Date().toISOString();
    const details = resolveRequestDetails(input, init);
    const isAuth = isFirebaseAuthUrl(details.url);
    const isCallable = isCallableFunctionsUrl(
      details.url
    );

    const requestLog = {
      requestId,
      timestamp,
      url: details.url,
      method: details.method,
      headers: details.headers,
      bodyLength: details.bodyLength,
      origin: window.location.origin,
      authorizationPresent: Boolean(
        details.headers.Authorization ||
          details.headers.authorization
      ),
      authorizationValueLength:
        (
          details.headers.Authorization ||
          details.headers.authorization ||
          ""
        ).length,
    };

    if (isAuth) {
      console.log("==============================");
      console.log("FIREBASE AUTH REQUEST");
      console.log("==============================");
      console.log(requestLog);
    } else if (isCallable) {
      console.log("==============================");
      console.log("FIREBASE CALLABLE REQUEST");
      console.log("==============================");
      console.log(requestLog);
    } else {
      console.log(`${LOG} fetch start`, requestLog);
    }

    try {
      const response = await originalFetch(input, init);
      const finalUrl = response.url || details.url;

      let responseBody = null;
      if (isAuth) {
        try {
          responseBody = redactResponseBody(
            await response.clone().text()
          );
        } catch (bodyError) {
          responseBody = `[Unable to read body: ${bodyError?.message}]`;
        }
      }

      const responseLog = {
        requestId,
        timestamp: new Date().toISOString(),
        url: details.url,
        finalUrl,
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        origin: window.location.origin,
        ...(isAuth ? { responseBody } : {}),
      };

      if (isAuth) {
        console.log("==============================");
        console.log("FIREBASE AUTH RESPONSE");
        console.log("==============================");
        console.log(responseLog);
      } else {
        console.log(`${LOG} fetch complete`, responseLog);
      }

      return response;
    } catch (error) {
      if (isAuth) {
        console.log("==============================");
        console.log("FIREBASE AUTH RESPONSE");
        console.log("==============================");
      }

      logFetchError(error, {
        requestId,
        phase: "fetch-threw-before-response",
        url: details.url,
        method: details.method,
        origin: window.location.origin,
        fetchStarted: true,
        reachedFirebase: "unknown — exception before HTTP response",
      });

      throw error;
    }
  };

  probeInstalled = true;
  console.log(`${LOG} window.fetch probe installed`, {
    originalFetchName: originalFetch.name,
  });
}

function scanExistingFetchPatch() {
  const fetchSource = window.fetch?.toString?.() ?? "";
  const looksPatched =
    fetchSource.includes("probedFetch") ||
    fetchSource.includes("native") ||
    fetchSource.includes("Capacitor");

  console.log(`${LOG} pre-existing fetch inspection`, {
    fetchFunctionName: window.fetch?.name ?? null,
    looksAlreadyPatched: looksPatched,
    fetchSourcePreview: fetchSource.slice(0, 120),
  });
}

function scheduleFirebaseInitAudit() {
  window.setTimeout(async () => {
    try {
      const { getApps, getApp } = await import("firebase/app");
      const apps = getApps();

      console.log(`${LOG} Firebase initialization audit`, {
        appCount: apps.length,
        appNames: apps.map((firebaseApp) => firebaseApp.name),
        defaultAppProjectId:
          apps[0]?.options?.projectId ?? null,
        defaultAppAuthDomain:
          apps[0]?.options?.authDomain ?? null,
        singleInitializeApp:
          apps.length <= 1,
        note: "Static source: src/firebase.js calls initializeApp once guarded by getApps().length",
      });

      if (apps.length > 0) {
        try {
          const { getAuth } = await import("firebase/auth");
          const authInstance = getAuth(getApp());
          console.log(`${LOG} Firebase Auth instance`, {
            authAppName: authInstance.app.name,
            authProjectId: authInstance.app.options.projectId,
            singleAuthApp:
              authInstance.app === apps[0],
          });
        } catch (authError) {
          console.error(`${LOG} Firebase Auth audit failed`, authError);
        }

        try {
          const { getFirestore } = await import("firebase/firestore");
          const dbInstance = getFirestore(getApp());
          console.log(`${LOG} Firestore instance`, {
            firestoreAppName: dbInstance.app.name,
            singleFirestoreApp:
              dbInstance.app === apps[0],
          });
        } catch (firestoreError) {
          console.error(`${LOG} Firestore audit failed`, firestoreError);
        }
      }
    } catch (auditError) {
      console.error(`${LOG} Firebase init audit failed`, auditError);
    }
  }, 3000);
}

function shouldInstallNetworkProbe() {
  if (import.meta.env.DEV) {
    return true;
  }

  return Capacitor.isNativePlatform();
}

function installNetworkProbe() {
  console.log(`${LOG} installing network probe`);

  scanExistingFetchPatch();
  logRuntimeEnvironment();
  installFetchProbe();
  scheduleFirebaseInitAudit();

  console.log(`${LOG} network probe ready`);
}

// Opt-in only. Do not auto-install from main.jsx.
export function installNetworkProbeIfEnabled() {
  if (!shouldInstallNetworkProbe()) {
    console.log(
      `${LOG} skipped`
    );
    return;
  }

  installNetworkProbe();
}
