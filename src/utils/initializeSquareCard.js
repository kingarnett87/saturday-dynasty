import { APP_CONFIG } from "../config/appConfig";
import { SQUARE_CARD_DARK_STYLE } from "../config/squareCardStyles";

const LOG_PREFIX = "[initializeSquareCard]";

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

function logContainerState(
  containerElement,
  label
) {
  console.log(
    LOG_PREFIX,
    label,
    {
      isConnected:
        containerElement?.isConnected ??
        false,
      hidden:
        containerElement?.hidden ??
        null,
      offsetWidth:
        containerElement?.offsetWidth ??
        0,
      offsetHeight:
        containerElement?.offsetHeight ??
        0,
      id: containerElement?.id ?? null,
    }
  );
}

async function waitForVisibleContainer(
  containerElement,
  {
    maxAttempts = 60,
  } = {}
) {
  for (
    let attempt = 0;
    attempt < maxAttempts;
    attempt += 1
  ) {
    if (
      containerElement?.isConnected &&
      containerElement.offsetWidth > 0 &&
      containerElement.offsetHeight > 0
    ) {
      return containerElement;
    }

    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  }

  return containerElement;
}

async function attachCardWithTimeout(
  card,
  containerElement,
  timeoutMs = 20000
) {
  let timeoutId;

  const timeoutPromise =
    new Promise((_, reject) => {
      timeoutId = window.setTimeout(
        () => {
          reject(
            new Error(
              "Square card.attach() timed out. Refresh the page and try again."
            )
          );
        },
        timeoutMs
      );
    });

  try {
    await Promise.race([
      card.attach(
        containerElement
      ),
      timeoutPromise,
    ]);
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function initializeSquareCard({
  applicationId,
  locationId,
  containerElement,
  loadSquare,
}) {
  console.log(
    LOG_PREFIX,
    "Step 0: initializeSquareCard called"
  );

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

  logContainerState(
    containerElement,
    "Step 0b: card container before SDK load"
  );

  console.log(
    LOG_PREFIX,
    "Step 1: loading Square SDK..."
  );

  const Square = await loadSquare();

  console.log(
    LOG_PREFIX,
    "Step 1 complete: Square SDK loaded",
    {
      squareSdkLoaded: Boolean(Square),
      windowSquareExists: Boolean(
        window.Square
      ),
    }
  );

  console.log(
    LOG_PREFIX,
    "Step 2: calling Square.payments(applicationId, locationId)..."
  );

  let payments;

  try {
    payments = await Square.payments(
      applicationId,
      locationId
    );
  } catch (error) {
    console.error(
      LOG_PREFIX,
      "Step 2 failed: Square.payments() threw",
      error
    );
    throw error;
  }

  console.log(
    LOG_PREFIX,
    "Step 2 complete: payments instance created",
    {
      paymentsCreated: Boolean(payments),
    }
  );

  console.log(
    LOG_PREFIX,
    "Step 3: calling payments.card()..."
  );

  let card;

  try {
    card = await payments.card({
      style: SQUARE_CARD_DARK_STYLE,
    });
  } catch (error) {
    console.error(
      LOG_PREFIX,
      "Step 3 failed: payments.card() threw",
      error
    );
    throw error;
  }

  console.log(
    LOG_PREFIX,
    "Step 3 complete: card element created",
    {
      cardCreated: Boolean(card),
    }
  );

  logContainerState(
    containerElement,
    "Step 4a: card container before attach"
  );

  await waitForVisibleContainer(
    containerElement
  );

  logContainerState(
    containerElement,
    "Step 4a-b: card container after layout wait"
  );

  console.log(
    LOG_PREFIX,
    "Step 4b: card.attach() starting..."
  );

  try {
    await attachCardWithTimeout(
      card,
      containerElement
    );
  } catch (error) {
    console.error(
      LOG_PREFIX,
      "Step 4 failed: card.attach() threw",
      error
    );
    throw error;
  }

  console.log(
    LOG_PREFIX,
    "Step 4 complete: card.attach() finished successfully"
  );

  return card;
}
