import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { SQUARE_CONFIG } from "../../config/squareConfig";
import { APP_CONFIG } from "../../config/appConfig";
import {
  destroyActiveSquareCard,
  getSquareConnectedLabel,
  initializeSquareCard,
} from "../../utils/initializeSquareCard";
import { loadSquareSdk } from "../../utils/squareSdk";
import { devLog } from "../../utils/logger";
import SandboxPaymentBanner from "./SandboxPaymentBanner";

const LOG_PREFIX = "[SquarePaymentForm]";

let squareCardMountChain =
  Promise.resolve();

function withSquareCardMountLock(
  task
) {
  const next =
    squareCardMountChain.then(
      task,
      task
    );

  squareCardMountChain =
    next.catch((error) => {
      console.error(
        LOG_PREFIX,
        "mount lock error",
        error
      );
    });

  return next;
}

export default function SquarePaymentForm({
  onTokenizeReady,
  onError,
}) {
  const containerId = useId().replace(
    /:/g,
    ""
  );
  const cardContainerRef =
    useRef(null);
  const cardRef = useRef(null);
  const onTokenizeReadyRef =
    useRef(onTokenizeReady);
  const onErrorRef = useRef(onError);
  const initStateRef =
    useRef("loading");
  const initSessionRef =
    useRef(0);
  const [initState, setInitState] =
    useState("loading");
  const [initError, setInitError] =
    useState(null);

  const setInitStateLogged = (
    nextState,
    reason
  ) => {
    devLog(
      LOG_PREFIX,
      "initState:",
      initStateRef.current,
      "→",
      nextState,
      reason || ""
    );
    initStateRef.current =
      nextState;
    setInitState(nextState);
  };

  useEffect(() => {
    onTokenizeReadyRef.current =
      onTokenizeReady;
    onErrorRef.current = onError;
  }, [onError, onTokenizeReady]);

  useLayoutEffect(() => {
    const sessionId =
      initSessionRef.current + 1;
    initSessionRef.current =
      sessionId;
    let active = true;
    const shouldContinue = () =>
      active &&
      initSessionRef.current ===
        sessionId;

    const initialize = async () => {
      await new Promise((resolve) => {
        window.setTimeout(resolve, 0);
      });

      if (!shouldContinue()) {
        return;
      }

      setInitStateLogged(
        "loading",
        `session ${sessionId}`
      );
      setInitError(null);

      devLog(
        LOG_PREFIX,
        "initialize",
        {
          sessionId,
          environment:
            APP_CONFIG.SQUARE_ENVIRONMENT,
          applicationId:
            SQUARE_CONFIG.APPLICATION_ID,
          locationId:
            SQUARE_CONFIG.LOCATION_ID,
        }
      );

      try {
        const card =
          await withSquareCardMountLock(
            () =>
              initializeSquareCard({
                applicationId:
                  SQUARE_CONFIG.APPLICATION_ID,
                locationId:
                  SQUARE_CONFIG.LOCATION_ID,
                containerElement:
                  cardContainerRef.current,
                loadSquare:
                  loadSquareSdk,
                shouldContinue,
              })
          );

        if (!shouldContinue()) {
          await destroyActiveSquareCard(
            `session ${sessionId} cancelled after attach`
          );
          return;
        }

        cardRef.current = card;
        setInitStateLogged(
          "ready",
          `session ${sessionId}`
        );
        setInitError(null);

        onTokenizeReadyRef.current?.(
          async () => {
            const result =
              await card.tokenize();

            if (
              result.status !== "OK"
            ) {
              throw new Error(
                result.errors?.[0]
                  ?.message ||
                  "Unable to tokenize payment method."
              );
            }

            return result.token;
          }
        );
      } catch (error) {
        if (!shouldContinue()) {
          console.warn(
            LOG_PREFIX,
            "init error suppressed for stale session",
            error
          );
          return;
        }

        console.error(
          LOG_PREFIX,
          "init failed",
          error
        );
        setInitStateLogged(
          "error",
          `session ${sessionId}`
        );
        setInitError(
          error?.message ||
            String(error)
        );
        onErrorRef.current?.(
          error?.message ||
            String(error)
        );
        onTokenizeReadyRef.current?.(
          null
        );
      }
    };

    initialize();

    return () => {
      active = false;
      void withSquareCardMountLock(
        async () => {
          await destroyActiveSquareCard(
            `cleanup session ${sessionId}`
          );
          cardRef.current = null;
          onTokenizeReadyRef.current?.(
            null
          );
        }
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
        id={`square-card-${containerId}`}
        ref={cardContainerRef}
        className="sd-square-payment__card"
        aria-live="polite"
      />
    </div>
  );
}
