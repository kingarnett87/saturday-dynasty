import { useEffect, useRef, useState } from "react";
import JSZip from "jszip";

const SDK_URL = "https://web.squarecdn.com/v1/square.js";
const APPLICATION_ID = import.meta.env.VITE_SQUARE_APPLICATION_ID || "";
const LOCATION_ID = import.meta.env.VITE_SQUARE_LOCATION_ID || "";
const GIT_COMMIT_HASH =
  import.meta.env.VITE_GIT_COMMIT ||
  import.meta.env.VITE_COMMIT_HASH ||
  import.meta.env.VITE_GIT_SHA ||
  null;
const STEPS = ["SDK Loaded", "Square.payments() Created", "Card Created", "Card Attached"];
const SECRET_HEADER_PATTERN =
  /authorization|cookie|token|secret|api-key|bearer/i;

let sdkLoadPromise = null;

function createRunId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
    /[xy]/g,
    (char) => {
      const rand = (Math.random() * 16) | 0;
      const value = char === "x" ? rand : (rand & 0x3) | 0x8;
      return value.toString(16);
    }
  );
}

function maskApplicationId(id) {
  if (!id || id.length <= 17) return id;
  const head = id.slice(0, 12);
  const tail = id.slice(-5);
  return head + "*".repeat(Math.max(id.length - 17, 12)) + tail;
}

function sanitizeValue(value) {
  if (typeof value === "string") {
    return value.replace(
      /sq0idp-[A-Za-z0-9_-]+/g,
      (match) => maskApplicationId(match)
    );
  }

  if (typeof value === "object" && value !== null) {
    try {
      return JSON.parse(
        sanitizeValue(JSON.stringify(value))
      );
    } catch {
      return value;
    }
  }

  return value;
}

function formatConsoleArgs(args) {
  return args
    .map((arg) => {
      if (typeof arg === "string") {
        return sanitizeValue(arg);
      }

      try {
        return sanitizeValue(JSON.stringify(arg));
      } catch {
        return String(arg);
      }
    })
    .join(" ");
}

function sanitizeHeaderRecord(headers) {
  const out = {};

  if (!headers) {
    return out;
  }

  if (headers instanceof Headers) {
    headers.forEach((value, key) => {
      out[key] = SECRET_HEADER_PATTERN.test(key)
        ? "[REDACTED]"
        : value;
    });
    return out;
  }

  for (const [key, value] of Object.entries(headers)) {
    out[key] = SECRET_HEADER_PATTERN.test(key)
      ? "[REDACTED]"
      : value;
  }

  return out;
}

function serializeError(error) {
  if (!error) return null;
  const out = {
    name: error.name,
    message: error.message,
    stack: error.stack,
  };
  for (const key of Object.getOwnPropertyNames(error)) {
    if (!(key in out)) out[key] = error[key];
  }
  return out;
}

function logStepError(error) {
  console.error("[square-diagnostic] error.name", error?.name);
  console.error("[square-diagnostic] error.message", error?.message);
  console.error("[square-diagnostic] error.stack", error?.stack);
  const extra = Object.getOwnPropertyNames(error || {}).filter(
    (key) => !["name", "message", "stack"].includes(key)
  );
  if (extra.length > 0) console.dir(error);
}

function getSdkVersion() {
  const entry = performance
    .getEntriesByType("resource")
    .find((e) => /squarecdn.com.*version=/.test(e.name));
  return entry?.name.match(/version=([^&]+)/)?.[1] || "unknown";
}

function getEnvironmentLabel() {
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    return "localhost";
  }
  return "production";
}

function buildRunMetadata({ runId, sdkVersion }) {
  return {
    diagnosticRunId: runId,
    timestampUtc: new Date().toISOString(),
    browserTimezone:
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    screenResolution: `${window.screen.width}x${window.screen.height}`,
    windowSize: `${window.innerWidth}x${window.innerHeight}`,
    browserVersion: navigator.userAgent,
    platform: navigator.platform,
    sdkUrlLoaded: SDK_URL,
    squareSdkVersion: sdkVersion,
    currentPageUrl: window.location.href,
    gitCommitHash: GIT_COMMIT_HASH,
  };
}

function buildRunHeaderText(metadata) {
  return [
    `Diagnostic Run ID: ${metadata.diagnosticRunId}`,
    `UTC Timestamp: ${metadata.timestampUtc}`,
    `Browser Timezone: ${metadata.browserTimezone}`,
    `Screen Resolution: ${metadata.screenResolution}`,
    `Window Size: ${metadata.windowSize}`,
    `Browser Version: ${metadata.browserVersion}`,
    `Platform: ${metadata.platform}`,
    `SDK URL Loaded: ${metadata.sdkUrlLoaded}`,
    `Square SDK Version: ${metadata.squareSdkVersion}`,
    `Current Page URL: ${metadata.currentPageUrl}`,
    `Git Commit Hash: ${metadata.gitCommitHash || "unavailable"}`,
    "",
  ].join("\n");
}

function loadSquareSdkOnce() {
  if (window.Square) return Promise.resolve(window.Square);
  if (sdkLoadPromise) return sdkLoadPromise;
  sdkLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(
      `script[src="${SDK_URL}"]`
    );
    const done = () =>
      window.Square
        ? resolve(window.Square)
        : reject(
            new Error(
              "window.Square missing after load."
            )
          );
    if (existing) {
      existing.addEventListener("load", done, {
        once: true,
      });
      existing.addEventListener(
        "error",
        () => {
          reject(new Error("square.js failed to load."));
        },
        { once: true }
      );
      return;
    }
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    script.onload = done;
    script.onerror = () => {
      reject(new Error("square.js failed to load."));
    };
    document.body.appendChild(script);
  });
  return sdkLoadPromise;
}

function createDiagnosticCapture(runId) {
  const consoleLogs = [];
  const networkEvents = [];
  const originals = {
    log: console.log.bind(console),
    warn: console.warn.bind(console),
    error: console.error.bind(console),
    info: console.info.bind(console),
    debug: console.debug.bind(console),
  };
  const originalFetch = window.fetch.bind(window);
  const OriginalXHR = window.XMLHttpRequest;

  const recordConsole = (level, args) => {
    consoleLogs.push({
      runId,
      timestamp: new Date().toISOString(),
      level,
      message: formatConsoleArgs(args),
    });
  };

  console.log = (...args) => {
    recordConsole("log", args);
    originals.log(...args);
  };
  console.warn = (...args) => {
    recordConsole("warn", args);
    originals.warn(...args);
  };
  console.error = (...args) => {
    recordConsole("error", args);
    originals.error(...args);
  };
  console.info = (...args) => {
    recordConsole("info", args);
    originals.info(...args);
  };
  console.debug = (...args) => {
    recordConsole("debug", args);
    originals.debug(...args);
  };

  const recordHydrateNetwork = (entry) => {
    networkEvents.push({
      runId,
      timestamp: new Date().toISOString(),
      ...entry,
    });
  };

  window.fetch = async (input, init = {}) => {
    const url =
      typeof input === "string"
        ? input
        : input?.url;
    try {
      const response = await originalFetch(input, init);
      if (url?.includes("hydrate")) {
        recordHydrateNetwork({
          url,
          status: response.status,
          requestHeaders: sanitizeHeaderRecord(
            init.headers
          ),
          responseHeaders: sanitizeHeaderRecord(
            response.headers
          ),
          source: "fetch",
        });
      }
      return response;
    } catch (error) {
      if (url?.includes("hydrate")) {
        recordHydrateNetwork({
          url,
          status: "network-error",
          requestHeaders: sanitizeHeaderRecord(
            init.headers
          ),
          responseHeaders: {},
          source: "fetch",
          error: error?.message || String(error),
        });
      }
      throw error;
    }
  };

  window.XMLHttpRequest = function SquareDiagnosticXHR() {
    const xhr = new OriginalXHR();
    let requestUrl = "";

    const originalOpen = xhr.open;
    xhr.open = function open(method, url, ...rest) {
      requestUrl = url;
      return originalOpen.call(this, method, url, ...rest);
    };

    xhr.addEventListener("loadend", function onLoadEnd() {
      if (!requestUrl.includes("hydrate")) {
        return;
      }

      const responseHeaders = {};
      const raw = xhr.getAllResponseHeaders();
      raw
        .trim()
        .split(/[\r\n]+/)
        .filter(Boolean)
        .forEach((line) => {
          const separator = line.indexOf(":");
          if (separator === -1) return;
          const key = line.slice(0, separator).trim();
          const value = line.slice(separator + 1).trim();
          responseHeaders[key] =
            SECRET_HEADER_PATTERN.test(key)
              ? "[REDACTED]"
              : value;
        });

      recordHydrateNetwork({
        url: requestUrl,
        status: xhr.status,
        requestHeaders: {},
        responseHeaders,
        source: "xhr",
      });
    });

    return xhr;
  };

  return {
    finish() {
      console.log = originals.log;
      console.warn = originals.warn;
      console.error = originals.error;
      console.info = originals.info;
      console.debug = originals.debug;
      window.fetch = originalFetch;
      window.XMLHttpRequest = OriginalXHR;

      performance
        .getEntriesByType("resource")
        .filter((entry) => entry.name.includes("hydrate"))
        .forEach((entry) => {
          const alreadyRecorded = networkEvents.some(
            (item) => item.url === entry.name
          );
          if (alreadyRecorded) return;

          recordHydrateNetwork({
            url: entry.name,
            status:
              entry.responseStatus || "unknown",
            requestHeaders: {
              note: "Unavailable for iframe-initiated hydrate requests.",
            },
            responseHeaders: {
              note: "Unavailable for iframe-initiated hydrate requests.",
            },
            source: "performance",
          });
        });
    },
    consoleLogs,
    networkEvents,
  };
}

function buildDiagnosticJson({
  runId,
  completedSteps,
  errorDetail,
  sdkVersion,
  merchantId = null,
}) {
  const metadata = buildRunMetadata({ runId, sdkVersion });

  return {
    ...metadata,
    timestamp: metadata.timestampUtc,
    appId: maskApplicationId(APPLICATION_ID),
    locationId: LOCATION_ID,
    merchantId,
    hostname: window.location.hostname,
    origin: window.location.origin,
    href: window.location.href,
    protocol: window.location.protocol,
    sdkVersion,
    browser: navigator.userAgent,
    os: navigator.platform,
    secureContext: window.isSecureContext,
    completedSteps,
    error: errorDetail,
  };
}

function buildEnvironmentText({ runId, sdkVersion }) {
  const metadata = buildRunMetadata({ runId, sdkVersion });

  return [
    buildRunHeaderText(metadata),
    `App ID: ${maskApplicationId(APPLICATION_ID)}`,
    `Location ID: ${LOCATION_ID}`,
    `hostname: ${window.location.hostname}`,
    `environment: ${getEnvironmentLabel()}`,
    `origin: ${window.location.origin}`,
    `protocol: ${window.location.protocol}`,
    `isSecureContext: ${window.isSecureContext}`,
  ].join("\n");
}

function buildNetworkText({ runId, sdkVersion, networkEvents }) {
  const header = buildRunHeaderText(
    buildRunMetadata({ runId, sdkVersion })
  );

  if (networkEvents.length === 0) {
    return [
      header,
      "No hydrate requests captured during the last diagnostic run.",
      "",
      "Note: Square hydrate requests are often initiated inside a Square iframe.",
      "The parent page may only see URL and status via PerformanceResourceTiming.",
    ].join("\n");
  }

  return [
    header,
    networkEvents
      .map((entry, index) => {
        return [
          `Request ${index + 1}`,
          `Diagnostic Run ID: ${entry.runId || runId}`,
          `URL: ${entry.url}`,
          `HTTP Status: ${entry.status}`,
          `Source: ${entry.source}`,
          `Timestamp: ${entry.timestamp}`,
          "Request Headers:",
          JSON.stringify(entry.requestHeaders, null, 2),
          "Response Headers:",
          JSON.stringify(entry.responseHeaders, null, 2),
          entry.error ? `Error: ${entry.error}` : "",
          "",
        ]
          .filter(Boolean)
          .join("\n");
      })
      .join("\n"),
  ].join("\n");
}

function buildConsoleText({ runId, sdkVersion, consoleLogs }) {
  const header = buildRunHeaderText(
    buildRunMetadata({ runId, sdkVersion })
  );

  if (consoleLogs.length === 0) {
    return `${header}No console output captured during the last diagnostic run.`;
  }

  return [
    header,
    consoleLogs
      .map(
        (entry) =>
          `[${entry.timestamp}] [${entry.runId || runId}] ${entry.level.toUpperCase()} ${entry.message}`
      )
      .join("\n"),
  ].join("\n");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function SquareDiagnostic() {
  const cardRef = useRef(null);
  const [runId] = useState(() => createRunId());
  const supportPackageRef = useRef({
    consoleLogs: [],
    networkEvents: [],
  });
  const [steps, setSteps] = useState([
    false,
    false,
    false,
    false,
  ]);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const [errorDetail, setErrorDetail] = useState(null);
  const [completedSteps, setCompletedSteps] =
    useState([]);
  const [sdkVersion, setSdkVersion] =
    useState("unknown");
  const [copyMessage, setCopyMessage] =
    useState("");

  useEffect(() => {
    loadSquareSdkOnce().catch((error) => {
      console.error(
        "[square-diagnostic] preload",
        error
      );
    });
  }, []);

  function getExportPayload() {
    return buildDiagnosticJson({
      runId,
      completedSteps,
      errorDetail,
      sdkVersion,
      merchantId: null,
    });
  }

  async function runDiagnostic() {
    setRunning(true);
    setFailed(false);
    setErrorDetail(null);
    setCompletedSteps([]);
    setSteps([false, false, false, false]);
    setCopyMessage("");

    const capture = createDiagnosticCapture(runId);

    const log = (label, detail) => {
      console.log(
        `[square-diagnostic] ${label}`,
        detail ?? ""
      );
      setCompletedSteps((current) => [
        ...current,
        label,
      ]);
    };

    try {
      console.log(
        "[square-diagnostic] Diagnostic Run ID",
        runId
      );
      log("Starting diagnostic", {
        diagnosticRunId: runId,
        applicationId: maskApplicationId(
          APPLICATION_ID
        ),
        locationId: LOCATION_ID,
        hostname: window.location.hostname,
        origin: window.location.origin,
      });

      if (!APPLICATION_ID || !LOCATION_ID) {
        throw new Error(
          "Missing VITE_SQUARE_APPLICATION_ID or VITE_SQUARE_LOCATION_ID."
        );
      }

      if (!window.Square) {
        log("Loading square.js");
        await loadSquareSdkOnce();
      }

      if (!window.Square) {
        throw new Error(
          "window.Square is not available."
        );
      }

      log("window.Square exists", {
        keys: Object.keys(window.Square),
      });
      setSteps([true, false, false, false]);

      console.log(
        "[square-diagnostic] window.location.href",
        window.location.href
      );
      console.log(
        "[square-diagnostic] window.location.origin",
        window.location.origin
      );
      console.log(
        "[square-diagnostic] window.location.hostname",
        window.location.hostname
      );
      console.log(
        "[square-diagnostic] window.location.protocol",
        window.location.protocol
      );
      console.log(
        "[square-diagnostic] Square.payments() arguments",
        {
          applicationId: maskApplicationId(
            APPLICATION_ID
          ),
          locationId: LOCATION_ID,
        }
      );

      let payments;
      try {
        payments = await window.Square.payments(
          APPLICATION_ID,
          LOCATION_ID
        );
        log(
          "Square.payments() succeeded",
          payments
        );
      } catch (error) {
        logStepError(error);
        log(
          "Square.payments() failed",
          serializeError(error)
        );
        throw error;
      }

      setSteps([true, true, false, false]);

      let card;
      try {
        card = await payments.card({});
        console.log(
          "[square-diagnostic] payments.card() succeeded"
        );
        log("payments.card() succeeded", card);
      } catch (error) {
        logStepError(error);
        log(
          "payments.card() failed",
          serializeError(error)
        );
        throw error;
      }

      setSteps([true, true, true, false]);

      const container =
        document.querySelector("#card-container");
      console.log(
        "[square-diagnostic] #card-container element",
        container
      );
      console.log(
        "[square-diagnostic] #card-container dimensions",
        {
          offsetWidth:
            container?.offsetWidth ?? null,
          offsetHeight:
            container?.offsetHeight ?? null,
        }
      );

      if (cardRef.current) {
        cardRef.current.replaceChildren();
      }

      try {
        await card.attach("#card-container");
        log("card.attach() succeeded");
      } catch (error) {
        logStepError(error);
        log(
          "card.attach() failed",
          serializeError(error)
        );
        throw error;
      }

      setSteps([true, true, true, true]);
      setSdkVersion(getSdkVersion());
      log("Diagnostic complete");
    } catch (error) {
      logStepError(error);
      console.error(
        "[square-diagnostic] failed",
        error
      );
      setFailed(true);
      setErrorDetail(serializeError(error));
      setSdkVersion(getSdkVersion());
    } finally {
      capture.finish();
      supportPackageRef.current = {
        consoleLogs: capture.consoleLogs,
        networkEvents: capture.networkEvents,
      };
      setRunning(false);
    }
  }

  async function copyRunId() {
    await navigator.clipboard.writeText(runId);
    setCopyMessage("Run ID copied.");
  }

  function downloadJsonOnly() {
    const payload = getExportPayload();
    downloadBlob(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
      "diagnostic.json"
    );
    setCopyMessage("JSON downloaded.");
  }

  async function downloadZip() {
    const { consoleLogs, networkEvents } =
      supportPackageRef.current;
    const diagnosticJson = getExportPayload();

    const zip = new JSZip();
    const folder = zip.folder("square-support-package");
    folder.file(
      "diagnostic.json",
      JSON.stringify(diagnosticJson, null, 2)
    );
    folder.file(
      "network.txt",
      buildNetworkText({
        runId,
        sdkVersion,
        networkEvents,
      })
    );
    folder.file(
      "console.txt",
      buildConsoleText({
        runId,
        sdkVersion,
        consoleLogs,
      })
    );
    folder.file(
      "environment.txt",
      buildEnvironmentText({ runId, sdkVersion })
    );

    const blob = await zip.generateAsync({
      type: "blob",
    });
    downloadBlob(blob, "square-support-package.zip");
    setCopyMessage("ZIP downloaded.");
  }

  const box = {
    maxWidth: 720,
    margin: "40px auto",
    padding: 24,
    fontFamily: "Inter, sans-serif",
    color: "#f5f5f5",
    background: "#111",
  };

  return (
    <main style={box}>
      <h1>Square Web Payments Diagnostic</h1>
      <p>
        Diagnostic Run ID:
        <br />
        <code>{runId}</code>
      </p>
      <p>
        Isolated test page. No app payment code,
        Firebase, or subscription logic.
      </p>

      <section style={{ marginTop: 24 }}>
        <h2>Environment</h2>
        <p>
          <strong>VITE_SQUARE_APPLICATION_ID:</strong>{" "}
          {APPLICATION_ID || "(empty)"}
        </p>
        <p>
          <strong>VITE_SQUARE_LOCATION_ID:</strong>{" "}
          {LOCATION_ID || "(empty)"}
        </p>
        <p>
          <strong>hostname:</strong>{" "}
          {window.location.hostname}
        </p>
        <p>
          <strong>origin:</strong>{" "}
          {window.location.origin}
        </p>
        <p>
          <strong>href:</strong>{" "}
          {window.location.href}
        </p>
        <p>
          <strong>protocol:</strong>{" "}
          {window.location.protocol}
        </p>
        <p>
          <strong>isSecureContext:</strong>{" "}
          {String(window.isSecureContext)}
        </p>
        <p>
          <strong>userAgent:</strong>{" "}
          {navigator.userAgent}
        </p>
        <p>
          <strong>platform:</strong>{" "}
          {navigator.platform}
        </p>
        <p>
          <strong>language:</strong>{" "}
          {navigator.language}
        </p>
        <p>
          <strong>git commit:</strong>{" "}
          {GIT_COMMIT_HASH || "unavailable"}
        </p>
      </section>

      <section style={{ marginTop: 24 }}>
        <button
          type="button"
          onClick={runDiagnostic}
          disabled={running}
        >
          {running
            ? "Running..."
            : "Run Diagnostic"}
        </button>{" "}
        <button type="button" onClick={copyRunId}>
          Copy Run ID
        </button>{" "}
        <button type="button" onClick={downloadJsonOnly}>
          Download JSON Only
        </button>{" "}
        <button type="button" onClick={downloadZip}>
          Download ZIP
        </button>
        {copyMessage ? (
          <span> {copyMessage}</span>
        ) : null}
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Status</h2>
        {STEPS.map((label, index) => (
          <p key={label}>
            {steps[index] ? "✔" : "○"} {label}
          </p>
        ))}
        {failed ? (
          <p style={{ color: "#ff6b6b" }}>
            ❌ Failed
          </p>
        ) : steps.every(Boolean) ? (
          <p style={{ color: "#51cf66" }}>
            ✔ All steps passed
          </p>
        ) : null}
        {errorDetail ? (
          <pre
            style={{
              whiteSpace: "pre-wrap",
              background: "#1b1b1b",
              padding: 12,
              marginTop: 12,
            }}
          >
            {JSON.stringify(
              errorDetail,
              null,
              2
            )}
          </pre>
        ) : null}
      </section>

      <section style={{ marginTop: 24 }}>
        <h2>Card Container</h2>
        <div
          id="card-container"
          ref={cardRef}
          style={{
            minHeight: 120,
            border: "1px solid #444",
            borderRadius: 8,
            padding: 8,
            background: "#fff",
          }}
        />
      </section>
    </main>
  );
}
