/**
 * React setState treats function values as updaters. Wrap tokenize
 * callbacks so the async tokenize function is stored as state.
 */
export function handleSquareTokenizeReady(
  setTokenizePayment
) {
  return (tokenizeFn) => {
    if (typeof tokenizeFn === "function") {
      setTokenizePayment(() => tokenizeFn);
      return;
    }

    setTokenizePayment(null);
  };
}
