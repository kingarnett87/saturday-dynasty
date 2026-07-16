export const SCORE_DATA_INVALIDATED_EVENT =
  "sd:score-data-invalidated";

export function notifyScoreDataInvalidated(
  reason = "scores-reset"
) {
  if (
    typeof window === "undefined"
  ) {
    return;
  }

  window.dispatchEvent(
    new CustomEvent(
      SCORE_DATA_INVALIDATED_EVENT,
      {
        detail: { reason },
      }
    )
  );
}

export function subscribeScoreDataInvalidated(
  handler
) {
  if (
    typeof window === "undefined"
  ) {
    return () => {};
  }

  window.addEventListener(
    SCORE_DATA_INVALIDATED_EVENT,
    handler
  );

  return () => {
    window.removeEventListener(
      SCORE_DATA_INVALIDATED_EVENT,
      handler
    );
  };
}
