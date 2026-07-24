import { APP_CONFIG } from "../config/appConfig";
import { logSquarePaymentsInvocation } from "./squareConfigAudit";

const LOG_PREFIX = "[initializeSquareCard]";

let activeCardInstance = null;
let cardLifecycleChain =
  Promise.resolve();

function queueCardLifecycle(task) {
  const next =
    cardLifecycleChain.then(
      task,
      task
    );

  cardLifecycleChain =
    next.catch((error) => {
      console.error(
        LOG_PREFIX,
        "card lifecycle error",
        error
      );
    });

  return next;
}

async function destroyActiveSquareCardNow(
  reason = "cleanup"
) {
  if (!activeCardInstance) {
    console.log(
      LOG_PREFIX,
      `[destroy:${reason}] no active card`
    );
    return;
  }

  console.log(
    LOG_PREFIX,
    `[destroy:${reason}] destroying card`
  );

  try {
    await activeCardInstance.destroy?.();
  } catch (error) {
    console.error(
      LOG_PREFIX,
      `[destroy:${reason}] card.destroy() failed`,
      error
    );
  } finally {
    activeCardInstance = null;
  }
}

export async function destroyActiveSquareCard(
  reason = "cleanup"
) {
  return queueCardLifecycle(() =>
    destroyActiveSquareCardNow(reason)
  );
}

export function getMissingSquareEnvVars({
  applicationId,
  locationId,
}) {
  const missing = [];

  if (!applicationId) {
    missing.push(
      "VITE_SQUARE_APPLICATION_ID"
    );
  }

  if (!locationId) {
    missing.push(
      "VITE_SQUARE_LOCATION_ID"
    );
  }

  return missing;
}

export function getSquareConnectedLabel() {
  if (
    APP_CONFIG.SQUARE_ENVIRONMENT ===
    "production"
  ) {
    return "✓ Square Connected";
  }

  return "✓ Square Sandbox Connected";
}

function getContainerDiagnostics(
  containerElement
) {
  if (!containerElement) {
    return null;
  }

  const computed =
    getComputedStyle(containerElement);
  const parent =
    containerElement.parentElement;
  const parentComputed = parent
    ? getComputedStyle(parent)
    : null;

  return {
    connected:
      containerElement.isConnected,
    hidden: containerElement.hidden,
    width: containerElement.offsetWidth,
    height:
      containerElement.offsetHeight,
    display: computed.display,
    visibility: computed.visibility,
    opacity: computed.opacity,
    position: computed.position,
    parent: parent
      ? {
          tagName: parent.tagName,
          className: parent.className,
          width: parent.offsetWidth,
          height: parent.offsetHeight,
          display:
            parentComputed?.display ??
            null,
          visibility:
            parentComputed?.visibility ??
            null,
          opacity:
            parentComputed?.opacity ??
            null,
        }
      : null,
  };
}

function logSquareCardDiagnostics({
  Square,
  applicationId,
  locationId,
  containerElement,
}) {
  console.log(LOG_PREFIX, {
    sdkPresent: Boolean(Square),
    sdkKeys: Square
      ? Object.keys(Square)
      : [],
    applicationId,
    locationId,
    pageOrigin:
      typeof window !== "undefined"
        ? window.location.origin
        : null,
    isSecureContext:
      typeof window !== "undefined"
        ? window.isSecureContext
        : null,
    squareScriptCount:
      typeof document !== "undefined"
        ? document.querySelectorAll(
            'script[src*="squarecdn.com"]'
          ).length
        : 0,
    container:
      getContainerDiagnostics(
        containerElement
      ),
  });
}

async function waitForVisibleContainer(
  containerElement,
  {
    maxAttempts = 120,
  } = {}
) {
  for (
    let attempt = 0;
    attempt < maxAttempts;
    attempt += 1
  ) {
    const diagnostics =
      getContainerDiagnostics(
        containerElement
      );

    if (
      diagnostics?.connected &&
      !diagnostics.hidden &&
      diagnostics.width > 0 &&
      diagnostics.height > 0 &&
      diagnostics.display !== "none" &&
      diagnostics.visibility !==
        "hidden" &&
      Number(diagnostics.opacity) > 0
    ) {
      return containerElement;
    }

    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }

  console.error(
    LOG_PREFIX,
    "container never became visible",
    getContainerDiagnostics(
      containerElement
    )
  );

  throw new Error(
    "Payment card container is not visible."
  );
}

export async function initializeSquareCard({
  applicationId,
  locationId,
  containerElement,
  loadSquare,
  shouldContinue = () => true,
}) {
  return queueCardLifecycle(
    async () => {
      const missingEnvVars =
        getMissingSquareEnvVars({
          applicationId,
          locationId,
        });

      if (missingEnvVars.length > 0) {
        throw new Error(
          `Square payment form is not configured. Missing environment variable(s): ${missingEnvVars.join(", ")}.`
        );
      }

      if (!containerElement) {
        throw new Error(
          "Payment card container is not mounted."
        );
      }

      await waitForVisibleContainer(
        containerElement
      );

      if (!shouldContinue()) {
        throw new Error(
          "Square card initialization was cancelled."
        );
      }

      const Square = await loadSquare();

      if (!shouldContinue()) {
        throw new Error(
          "Square card initialization was cancelled."
        );
      }

      await destroyActiveSquareCardNow(
        "before payments.card()"
      );

      if (!shouldContinue()) {
        throw new Error(
          "Square card initialization was cancelled."
        );
      }

      logSquareCardDiagnostics({
        Square,
        applicationId,
        locationId,
        containerElement,
      });

      logSquarePaymentsInvocation({
        applicationId,
        locationId,
      });

      const payments =
        await Square.payments(
          applicationId,
          locationId
        );

      await waitForVisibleContainer(
        containerElement
      );

      if (!shouldContinue()) {
        throw new Error(
          "Square card initialization was cancelled."
        );
      }

      logSquareCardDiagnostics({
        Square,
        applicationId,
        locationId,
        containerElement,
      });

      const card =
        await payments.card();

      activeCardInstance = card;

      await waitForVisibleContainer(
        containerElement
      );

      if (!shouldContinue()) {
        await destroyActiveSquareCardNow(
          "cancelled before attach"
        );
        throw new Error(
          "Square card initialization was cancelled."
        );
      }

      await card.attach(
        containerElement
      );

      return card;
    }
  );
}
