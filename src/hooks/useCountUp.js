import { useEffect, useState } from "react";

export function useCountUp(
  end,
  {
    duration = 1400,
    enabled = true,
    decimals = 0,
  } = {}
) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setValue(end);
      return;
    }

    const target = Number(end) || 0;
    const startTime = performance.now();

    let frameId = 0;

    const tick = (now) => {
      const progress = Math.min(
        (now - startTime) / duration,
        1
      );
      const eased =
        1 - Math.pow(1 - progress, 3);
      const next =
        target * eased;

      setValue(
        decimals > 0
          ? Number(next.toFixed(decimals))
          : Math.round(next)
      );

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [end, duration, enabled, decimals]);

  return value;
}
