/**
 * Square card styling is temporarily disabled during Web Payments SDK audit.
 * initializeSquareCard.js calls payments.card() with no CardOptions.
 *
 * When re-enabling, compare every selector against:
 * https://developer.squareup.com/reference/sdks/web/payments/objects/CardClassSelectors
 *
 * Suspect properties from prior UnexpectedError investigation:
 * - ".input-container".borderRadius without borderWidth
 * - input.backgroundColor using rgba alpha transparency
 */
export const SQUARE_CARD_DARK_STYLE = {
  ".input-container": {
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: "8px",
  },
  ".input-container.is-focus": {
    borderColor: "#f5c542",
  },
  ".input-container.is-error": {
    borderColor: "#ef4444",
  },
  ".message-text": {
    color: "rgba(255, 255, 255, 0.6)",
  },
  ".message-icon": {
    color: "rgba(255, 255, 255, 0.6)",
  },
  input: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    color: "#ffffff",
    fontSize: "16px",
  },
  "input::placeholder": {
    color: "rgba(255, 255, 255, 0.45)",
  },
  "input.is-error": {
    color: "#ef4444",
  },
};

/**
 * Square-documented safe baseline for dark UI.
 * Uses only documented selectors and includes borderWidth on containers.
 */
export const SQUARE_CARD_DARK_STYLE_SAFE = {
  ".input-container": {
    borderColor: "#444444",
    borderWidth: "1px",
    borderRadius: "8px",
  },
  ".input-container.is-focus": {
    borderColor: "#f5c542",
    borderWidth: "1px",
  },
  ".input-container.is-error": {
    borderColor: "#ef4444",
    borderWidth: "1px",
  },
  input: {
    backgroundColor: "#1a1a1a",
    color: "#ffffff",
    fontSize: "16px",
  },
  "input::placeholder": {
    color: "#888888",
  },
};
