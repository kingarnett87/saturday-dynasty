const isDev =
  import.meta.env.DEV;

export function devLog(
  ...args
) {
  if (isDev) {
    console.log(...args);
  }
}

export function devWarn(
  ...args
) {
  if (isDev) {
    console.warn(...args);
  }
}

export function logError(
  label,
  error,
  context = {}
) {
  console.error(label, {
    message: error?.message ?? null,
    code: error?.code ?? null,
    ...context,
  });
}
