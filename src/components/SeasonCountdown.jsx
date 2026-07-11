import {
  useEffect,
  useState
} from "react";

import { useSystemMode } from "../hooks/useSystemMode";

export default function SeasonCountdown() {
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

  return (
    <div
      style={{
        border: "2px solid #ccc",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "25px",
        textAlign: "center",
      }}
    >
      <h2>
        🏈 Season Kickoff Countdown
      </h2>

      <h3>
        {timeLeft.days || 0} Days •{" "}
        {timeLeft.hours || 0} Hours •{" "}
        {timeLeft.minutes || 0} Minutes •{" "}
        {timeLeft.seconds || 0} Seconds
      </h3>

      <p>
        Saturday, August 29,
        2026 • 12:00 PM
      </p>
    </div>
  );
}
