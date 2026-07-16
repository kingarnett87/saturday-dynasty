import {
  useEffect,
  useState
} from "react";

import { useSystemMode } from "../hooks/useSystemMode";

export default function SeasonCountdown({
  compact = false,
}) {
  const { isBetaMode, loading } =
    useSystemMode();

  const targetDate = new Date(
    "August 29, 2026 12:00:00"
  ).getTime();

  const [timeLeft, setTimeLeft] =
    useState({});

  useEffect(() => {
    if (loading || isBetaMode) {
      return undefined;
    }

    const timer = setInterval(() => {
      const now =
        new Date().getTime();

      const distance =
        targetDate - now;

      if (distance <= 0) {
        setTimeLeft({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
        });

        clearInterval(timer);
        return;
      }

      setTimeLeft({
        days: Math.floor(
          distance /
            (1000 * 60 * 60 * 24)
        ),

        hours: Math.floor(
          (distance %
            (1000 *
              60 *
              60 *
              24)) /
            (1000 * 60 * 60)
        ),

        minutes: Math.floor(
          (distance %
            (1000 *
              60 *
              60)) /
            (1000 * 60)
        ),

        seconds: Math.floor(
          (distance %
            (1000 * 60)) /
            1000
        ),
      });
    }, 1000);

    return () =>
      clearInterval(timer);
  }, [
    loading,
    isBetaMode,
    targetDate,
  ]);

  if (loading || isBetaMode) {
    return null;
  }

  if (compact) {
    return (
      <div className="sd-m-dash-card sd-m-dash-card--season">
        <p className="sd-m-dash-card__title">
          🏈 Season Kickoff
        </p>
        <p className="sd-m-dash-card__meta">
          {timeLeft.days || 0}d{" "}
          {timeLeft.hours || 0}h{" "}
          {timeLeft.minutes || 0}m · Aug 29,
          2026
        </p>
      </div>
    );
  }

  return (
    <div className="sd-card sd-card--gold">
      <h2 className="sd-heading sd-heading--md">
        🏈 Season Kickoff Countdown
      </h2>
      <h3 className="sd-heading sd-heading--sm sd-text--gold">
        {timeLeft.days || 0} Days ·{" "}
        {timeLeft.hours || 0} Hours ·{" "}
        {timeLeft.minutes || 0} Minutes ·{" "}
        {timeLeft.seconds || 0} Seconds
      </h3>
      <p className="sd-text sd-text--muted">
        Saturday, August 29, 2026 · 12:00 PM
      </p>
    </div>
  );
}
