export const OFFICIAL_LEAGUE_LOOKUP_TIMEOUT_MS = 15000;

export function withTimeout(
  promise,
  timeoutMs = OFFICIAL_LEAGUE_LOOKUP_TIMEOUT_MS,
  label = "Operation"
) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => {
        reject(
          new Error(
            `${label} timed out after ${timeoutMs}ms`
          )
        );
      }, timeoutMs);
    }),
  ]);
}
