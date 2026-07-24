import { APP_CONFIG } from "../config/appConfig";

const LOG_PREFIX = "[squareConfigAudit]";

function getSquareSdkUrl() {
  return APP_CONFIG.SQUARE_ENVIRONMENT ===
    "production"
    ? "https://web.squarecdn.com/v1/square.js"
    : "https://sandbox.web.squarecdn.com/v1/square.js";
}

function getConfiguredCredentials() {
  return {
    APPLICATION_ID:
      import.meta.env
        .VITE_SQUARE_APPLICATION_ID ||
      "",
    LOCATION_ID:
      import.meta.env
        .VITE_SQUARE_LOCATION_ID ||
      "",
  };
}

/** Production credentials from Square Developer Dashboard (reference for verification). */
export const EXPECTED_PRODUCTION_APPLICATION_ID =
  "sq0idp-46hVLcvwozVM_yHV9fmolQ";
export const EXPECTED_PRODUCTION_LOCATION_ID =
  "LBDVBYTEHNCP3";

export function inferApplicationIdEnvironment(
  applicationId
) {
  if (!applicationId) {
    return "missing";
  }

  if (
    applicationId.startsWith("sq0idp-") ||
    applicationId.startsWith("sq0idp_")
  ) {
    return "production";
  }

  if (
    applicationId.startsWith("sq0idb-") ||
    applicationId.startsWith("sandbox-sq0idb-") ||
    applicationId.startsWith("sandbox-sq0idb_")
  ) {
    return "sandbox";
  }

  return "unknown";
}

export function getLoadedSquareScriptUrls() {
  if (typeof document === "undefined") {
    return [];
  }

  return Array.from(
    document.querySelectorAll(
      'script[src*="squarecdn.com"]'
    )
  ).map((script) => script.src);
}

function getConfiguredSdkEnvironment() {
  return APP_CONFIG.SQUARE_ENVIRONMENT ===
    "production"
    ? "production"
    : "sandbox";
}

function getSdkUrlEnvironment(sdkUrl) {
  if (sdkUrl.includes("sandbox.web.squarecdn.com")) {
    return "sandbox";
  }

  if (sdkUrl.includes("web.squarecdn.com")) {
    return "production";
  }

  return "unknown";
}

function buildMismatchWarnings({
  applicationId,
  locationId,
  sdkUrl,
  loadedScriptUrls,
  windowSquarePresent,
}) {
  const warnings = [];
  const configuredEnv =
    getConfiguredSdkEnvironment();
  const sdkUrlEnv =
    getSdkUrlEnvironment(sdkUrl);
  const appIdEnv =
    inferApplicationIdEnvironment(
      applicationId
    );

  if (configuredEnv !== sdkUrlEnv) {
    warnings.push(
      `APP_CONFIG.SQUARE_ENVIRONMENT is "${configuredEnv}" but SQUARE_SDK_URL resolves to ${sdkUrlEnv} (${sdkUrl}).`
    );
  }

  if (
    appIdEnv !== "missing" &&
    appIdEnv !== configuredEnv
  ) {
    warnings.push(
      `Application ID prefix indicates "${appIdEnv}" but APP_CONFIG.SQUARE_ENVIRONMENT is "${configuredEnv}".`
    );
  }

  if (
    applicationId &&
    applicationId !==
      EXPECTED_PRODUCTION_APPLICATION_ID
  ) {
    warnings.push(
      `Application ID does not match expected production value (${EXPECTED_PRODUCTION_APPLICATION_ID}).`
    );
  }

  if (
    locationId &&
    locationId !==
      EXPECTED_PRODUCTION_LOCATION_ID
  ) {
    warnings.push(
      `Location ID does not match expected production value (${EXPECTED_PRODUCTION_LOCATION_ID}).`
    );
  }

  const productionScripts =
    loadedScriptUrls.filter((url) =>
      url.includes("web.squarecdn.com/v1/square.js")
    );
  const sandboxScripts =
    loadedScriptUrls.filter((url) =>
      url.includes(
        "sandbox.web.squarecdn.com/v1/square.js"
      )
    );

  if (
    productionScripts.length > 0 &&
    sandboxScripts.length > 0
  ) {
    warnings.push(
      "Both production and sandbox Square SDK script tags are present on the page."
    );
  }

  if (
    windowSquarePresent &&
    loadedScriptUrls.length > 0 &&
    !loadedScriptUrls.includes(sdkUrl)
  ) {
    warnings.push(
      `window.Square is present but no script tag matches configured SQUARE_SDK_URL (${sdkUrl}). A stale SDK from another environment may be in use.`
    );
  }

  if (
    windowSquarePresent &&
    configuredEnv === "production" &&
    sandboxScripts.length > 0 &&
    productionScripts.length === 0
  ) {
    warnings.push(
      "Production credentials configured but only sandbox Square SDK script(s) are loaded."
    );
  }

  return warnings;
}

export function buildSquareConfigReport({
  applicationId,
  locationId,
  context = "startup",
} = {}) {
  const configured =
    getConfiguredCredentials();
  const resolvedApplicationId =
    applicationId ??
    configured.APPLICATION_ID;
  const resolvedLocationId =
    locationId ??
    configured.LOCATION_ID;
  const sdkUrl = getSquareSdkUrl();
  const loadedScriptUrls =
    getLoadedSquareScriptUrls();
  const windowSquarePresent =
    typeof window !== "undefined" &&
    Boolean(window.Square);
  const viteSquareEnvironment =
    import.meta.env.VITE_SQUARE_ENVIRONMENT ??
    null;

  const report = {
    context,
    configuredEnvironment:
      APP_CONFIG.SQUARE_ENVIRONMENT,
    squareEnabled: APP_CONFIG.SQUARE_ENABLED,
    sdkUrl,
    sdkUrlEnvironment:
      getSdkUrlEnvironment(sdkUrl),
    viteEnv: {
      VITE_SQUARE_APPLICATION_ID:
        import.meta.env
          .VITE_SQUARE_APPLICATION_ID ??
        "",
      VITE_SQUARE_LOCATION_ID:
        import.meta.env
          .VITE_SQUARE_LOCATION_ID ??
        "",
      VITE_SQUARE_ENVIRONMENT:
        viteSquareEnvironment,
    },
    squareConfig: {
      APPLICATION_ID:
        resolvedApplicationId,
      LOCATION_ID: resolvedLocationId,
    },
    applicationIdEnvironment:
      inferApplicationIdEnvironment(
        resolvedApplicationId
      ),
    matchesExpectedProduction: {
      applicationId:
        resolvedApplicationId ===
        EXPECTED_PRODUCTION_APPLICATION_ID,
      locationId:
        resolvedLocationId ===
        EXPECTED_PRODUCTION_LOCATION_ID,
    },
    runtime: {
      pageOrigin:
        typeof window !== "undefined"
          ? window.location.origin
          : null,
      windowSquarePresent,
      loadedSquareScriptUrls:
        loadedScriptUrls,
      squareScriptCount:
        loadedScriptUrls.length,
    },
    warnings: buildMismatchWarnings({
      applicationId: resolvedApplicationId,
      locationId: resolvedLocationId,
      sdkUrl,
      loadedScriptUrls,
      windowSquarePresent,
    }),
  };

  return report;
}

export function logSquareConfigAudit(
  context = "startup",
  {
    applicationId,
    locationId,
  } = {}
) {
  const configured =
    getConfiguredCredentials();
  const resolvedApplicationId =
    applicationId ??
    configured.APPLICATION_ID;
  const resolvedLocationId =
    locationId ??
    configured.LOCATION_ID;

  const report = buildSquareConfigReport({
    applicationId: resolvedApplicationId,
    locationId: resolvedLocationId,
    context,
  });

  console.group(
    `${LOG_PREFIX} ${context}`
  );
  console.log("Square configuration report:", report);
  console.log(
    "Exact Square.payments() arguments:",
    {
      applicationId: resolvedApplicationId,
      locationId: resolvedLocationId,
    }
  );

  if (report.warnings.length > 0) {
    console.warn(
      `${LOG_PREFIX} mismatch warnings:`,
      report.warnings
    );
  } else {
    console.log(
      `${LOG_PREFIX} no environment mismatches detected`
    );
  }

  console.groupEnd();

  return report;
}

export function logSquarePaymentsInvocation({
  applicationId,
  locationId,
}) {
  console.log(
    `${LOG_PREFIX} Square.payments() invocation`,
    {
      applicationId,
      locationId,
      applicationIdLength:
        applicationId?.length ?? 0,
      locationIdLength:
        locationId?.length ?? 0,
      applicationIdEnvironment:
        inferApplicationIdEnvironment(
          applicationId
        ),
      configuredSdkUrl: getSquareSdkUrl(),
      configuredEnvironment:
        APP_CONFIG.SQUARE_ENVIRONMENT,
      matchesExpectedProduction: {
        applicationId:
          applicationId ===
          EXPECTED_PRODUCTION_APPLICATION_ID,
        locationId:
          locationId ===
          EXPECTED_PRODUCTION_LOCATION_ID,
      },
      loadedSquareScriptUrls:
        getLoadedSquareScriptUrls(),
      windowSquarePresent:
        typeof window !== "undefined" &&
        Boolean(window.Square),
    }
  );

  return logSquareConfigAudit(
    "before Square.payments()",
    { applicationId, locationId }
  );
}
