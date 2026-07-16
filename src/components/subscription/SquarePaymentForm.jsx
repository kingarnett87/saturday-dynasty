import {
  useEffect,
  useRef,
  useState,
} from "react";

import { SQUARE_CONFIG } from "../../config/squareConfig";
import { APP_CONFIG } from "../../config/appConfig";
import {
  getSquareConnectedLabel,
  initializeSquareCard,
} from "../../utils/initializeSquareCard";
import SandboxPaymentBanner from "./SandboxPaymentBanner";

const LOG_PREFIX = "[SquarePaymentForm]";

const SQUARE_SDK_URL =
  APP_CONFIG.SQUARE_ENVIRONMENT ===
  "production"
    ? "https://web.squarecdn.com/v1/square.js"
    : "https://sandbox.web.squarecdn.com/v1/square.js";

let squareSdkPromise = null;

function maskConfigValue(value) {
  if (!value) {
    return "(empty)";
  }

  if (value.length <= 8) {
    return value;
  }

  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

function loadSquareSdk() {
  console.log(
    LOG_PREFIX,
    "Checking window.Square:",
    Boolean(window.Square)
  );

  if (window.Square) {
    console.log(
      LOG_PREFIX,
      "Square SDK already available on window"
    );
    return Promise.resolve(
      window.Square
    );
  }

  if (!squareSdkPromise) {
    console.log(
      LOG_PREFIX,
      "Loading Square SDK from",
      SQUARE_SDK_URL
    );

    squareSdkPromise = new Promise(
      (resolve, reject) => {
        const script =
          document.createElement(
            "script"
          );
        script.src = SQUARE_SDK_URL;
        script.async = true;
        script.onload = () => {
          console.log(
            LOG_PREFIX,
            "Square SDK script onload fired, window.Square:",
            Boolean(window.Square)
          );

          if (window.Square) {
            console.log(
              LOG_PREFIX,
              "Square SDK loaded successfully"
            );
            resolve(window.Square);
            return;
          }

          reject(
            new Error(
              "Square Web Payments SDK failed to load."
            )
          );
        };
        script.onerror = () => {
          console.error(
            LOG_PREFIX,
            "Square SDK script failed to load"
          );
          reject(
            new Error(
              "Unable to load Square Web Payments SDK."
            )
          );
        };
        document.body.appendChild(
          script
        );
      }
    );
  }

  return squareSdkPromise;
}

export default function SquarePaymentForm({
  onTokenizeReady,
  onError,
}) {
  const cardContainerRef =
    useRef(null);
  const cardRef = useRef(null);
  const onTokenizeReadyRef =
    useRef(onTokenizeReady);
  const onErrorRef = useRef(onError);
  const [initState, setInitState] =
    useState("loading");
  const [initError, setInitError] =
    useState(null);

  useEffect(() => {
    console.log(
      LOG_PREFIX,
      "initState transition:",
      initState,
      initError
        ? { initError }
        : undefined
    );
  }, [initState, initError]);

  const setInitStateLogged = (
    nextState,
    reason
  ) => {
    console.log(
      LOG_PREFIX,
      "initState changing:",
      initState,
      "→",
      nextState,
      reason
        ? `(${reason})`
        : ""
    );
    setInitState(nextState);
  };

  useEffect(() => {
    onTokenizeReadyRef.current =
      onTokenizeReady;
    onErrorRef.current = onError;
  }, [onError, onTokenizeReady]);

  useEffect(() => {
    let cancelled = false;

    const reportError = (errorMessage) => {
      console.error(
        LOG_PREFIX,
        "Initialization error:",
        errorMessage
      );
      setInitStateLogged(
        "error",
        "reportError"
      );
      setInitError(errorMessage);
      onErrorRef.current?.(
        errorMessage
      );
      onTokenizeReadyRef.current?.(
        null
      );
    };

    const initialize = async () => {
      const initRunId = Math.random()
        .toString(36)
        .slice(2, 8);

      console.log(
        LOG_PREFIX,
        `[run ${initRunId}] Starting initialization`,
        {
          environment:
            APP_CONFIG.SQUARE_ENVIRONMENT,
          applicationId:
            maskConfigValue(
              SQUARE_CONFIG.APPLICATION_ID
            ),
          locationId:
            maskConfigValue(
              SQUARE_CONFIG.LOCATION_ID
            ),
          hasApplicationId: Boolean(
            SQUARE_CONFIG.APPLICATION_ID
          ),
          hasLocationId: Boolean(
            SQUARE_CONFIG.LOCATION_ID
          ),
          containerMounted: Boolean(
            cardContainerRef.current
          ),
        }
      );

      const stallTimer = window.setTimeout(
        () => {
          console.warn(
            LOG_PREFIX,
            `[run ${initRunId}] Still loading after 15s — initialization may be stuck. Check logs for the last completed step in [initializeSquareCard].`
          );
        },
        15000
      );

      try {
        console.log(
          LOG_PREFIX,
          `[run ${initRunId}] Delegating to initializeSquareCard...`
        );

        const card =
          await initializeSquareCard({
            applicationId:
              SQUARE_CONFIG.APPLICATION_ID,
            locationId:
              SQUARE_CONFIG.LOCATION_ID,
            containerElement:
              cardContainerRef.current,
            loadSquare: loadSquareSdk,
          });

        window.clearTimeout(stallTimer);

        if (cancelled) {
          console.warn(
            LOG_PREFIX,
            `[run ${initRunId}] Initialization cancelled after card attach — initState will NOT update (effect cleanup ran). This run is abandoned.`
          );
          card.destroy?.();
          return;
        }

        cardRef.current = card;
        setInitStateLogged(
          "ready",
          `[run ${initRunId}] card attach succeeded`
        );
        setInitError(null);

        console.log(
          LOG_PREFIX,
          `[run ${initRunId}] Card mounted successfully — tokenization ready`
        );

        onTokenizeReadyRef.current?.(
          async () => {
            console.log(
              LOG_PREFIX,
              "Tokenizing card"
            );

            const result =
              await card.tokenize();

            if (
              result.status !== "OK"
            ) {
              const detail =
                result.errors?.[0]
                  ?.message ||
                "Unable to tokenize payment method.";
              console.error(
                LOG_PREFIX,
                "Tokenization failed:",
                result.errors
              );
              throw new Error(detail);
            }

            console.log(
              LOG_PREFIX,
              "Tokenization succeeded"
            );

            return result.token;
          }
        );
      } catch (error) {
        window.clearTimeout(stallTimer);

        if (!cancelled) {
          const errorMessage =
            error?.message ||
            "Unable to initialize Square payment form.";
          console.error(
            LOG_PREFIX,
            `[run ${initRunId}] Initialization failed:`,
            error
          );
          reportError(errorMessage);
        } else {
          console.warn(
            LOG_PREFIX,
            `[run ${initRunId}] Initialization failed after effect cleanup — error suppressed:`,
            error
          );
        }
      }
    };

    console.log(
      LOG_PREFIX,
      "Effect mounted — initState is loading, starting initialize()"
    );

    initialize();

    return () => {
      console.log(
        LOG_PREFIX,
        "Effect cleanup — cancelling init run, destroying card"
      );
      cancelled = true;
      cardRef.current?.destroy?.();
      cardRef.current = null;
      onTokenizeReadyRef.current?.(
        null
      );
    };
  }, []);

  return (
    <div className="sd-square-payment">
      <SandboxPaymentBanner />
      {initState === "loading" && (
        <p className="sd-text sd-text--sm sd-text--muted">
          Loading secure payment form...
        </p>
      )}
      {initState === "ready" && (
        <span
          className="sd-badge sd-badge--green sd-square-payment__status"
          role="status"
        >
          {getSquareConnectedLabel()}
        </span>
      )}
      {initState === "error" && (
        <div
          className="sd-alert sd-alert--error"
          role="alert"
        >
          {initError}
        </div>
      )}
      <div
        id="square-card-container"
        ref={cardContainerRef}
        className="sd-square-payment__card"
        hidden={initState === "error"}
      />
    </div>
  );
}
