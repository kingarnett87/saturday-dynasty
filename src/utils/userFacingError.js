const AUTH_ERROR_MESSAGES = {
  "invalid-credential":
    "Incorrect username or password.",
  "invalid-login-credentials":
    "Incorrect username or password.",
  "user-not-found":
    "Incorrect username or password.",
  "wrong-password":
    "Incorrect username or password.",
  "email-already-in-use":
    "An account with this email already exists.",
  "weak-password":
    "Choose a stronger password and try again.",
  "too-many-requests":
    "Too many attempts. Wait a moment and try again.",
  "network-request-failed":
    "Network error. Check your connection and try again.",
  "user-disabled":
    "This account has been disabled.",
  "operation-not-allowed":
    "Sign-in is temporarily unavailable. Please try again later.",
};

const GENERIC_MESSAGE =
  "Something went wrong. Please try again.";

function normalizeCode(error) {
  return String(error?.code || "")
    .replace(/^auth\//, "")
    .replace(/^functions\//, "")
    .trim();
}

function isInternalMessage(message) {
  const lower = String(
    message || ""
  ).toLowerCase();

  return (
    !lower ||
    lower === "internal" ||
    lower.includes("firebase") ||
    lower.includes("firestore") ||
    lower.includes("square") ||
    lower.includes("https://") ||
    lower.includes("permission denied") ||
    lower.includes("missing or insufficient permissions")
  );
}

export function getAuthErrorMessage(
  error,
  fallback = GENERIC_MESSAGE
) {
  const code = normalizeCode(error);

  if (AUTH_ERROR_MESSAGES[code]) {
    return AUTH_ERROR_MESSAGES[code];
  }

  if (
    isInternalMessage(
      error?.message
    )
  ) {
    return fallback;
  }

  return fallback;
}

export function getUserFacingError(
  error,
  fallback = GENERIC_MESSAGE
) {
  const code = normalizeCode(error);

  if (
    code.startsWith("auth/") ||
    AUTH_ERROR_MESSAGES[code]
  ) {
    return getAuthErrorMessage(
      error,
      fallback
    );
  }

  if (
    code === "permission-denied" ||
    code === "unauthenticated"
  ) {
    return "You do not have permission to complete this action.";
  }

  if (code === "not-found") {
    return "The requested item could not be found.";
  }

  if (
    code === "failed-precondition" &&
    error?.message &&
    !isInternalMessage(error.message)
  ) {
    return error.message;
  }

  if (
    isInternalMessage(
      error?.message
    )
  ) {
    return fallback;
  }

  if (
    typeof error?.message ===
      "string" &&
    error.message.length <= 180
  ) {
    return error.message;
  }

  return fallback;
}
