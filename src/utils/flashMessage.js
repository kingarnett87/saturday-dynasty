const FLASH_KEY = "sd-flash-message";

export function setFlashMessage(
  message,
  tone = "info"
) {
  if (!message) {
    return;
  }

  try {
    sessionStorage.setItem(
      FLASH_KEY,
      JSON.stringify({
        message: String(message),
        tone,
      })
    );
  } catch {
    // Ignore storage errors.
  }
}

export function consumeFlashMessage() {
  try {
    const raw =
      sessionStorage.getItem(
        FLASH_KEY
      );

    if (!raw) {
      return null;
    }

    sessionStorage.removeItem(
      FLASH_KEY
    );

    const parsed = JSON.parse(raw);

    if (!parsed?.message) {
      return null;
    }

    return {
      message: parsed.message,
      tone:
        parsed.tone || "info",
    };
  } catch {
    return null;
  }
}
