import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  doc,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  FALLBACK_UPCOMING_GAMES,
} from "../utils/gamedaySchedule";
import { useSystemMode } from "./useSystemMode";

export function useUpcomingGames() {
  const { currentWeek } =
    useSystemMode();

  const [snapshotData, setSnapshotData] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  useEffect(() => {
    const ref = doc(
      db,
      "settings",
      "upcomingGames"
    );

    const unsubscribe = onSnapshot(
      ref,
      (snapshot) => {
        setLoading(false);
        setError(null);

        if (!snapshot.exists()) {
          setSnapshotData(null);
          return;
        }

        setSnapshotData(
          snapshot.data()
        );
      },
      (listenerError) => {
        console.warn(
          "[useUpcomingGames] listener error",
          listenerError
        );
        setLoading(false);
        setError(listenerError);
        setSnapshotData(null);
      }
    );

    return () => unsubscribe();
  }, []);

  const week = Number(
    currentWeek || 1
  );

  const schedule = useMemo(() => {
    if (
      snapshotData?.games?.length &&
      Number(snapshotData.week) === week
    ) {
      return {
        games: snapshotData.games,
        rankings:
          snapshotData.rankings ?? {},
        year: snapshotData.year,
        week: snapshotData.week,
        updatedAt:
          snapshotData.updatedAt ??
          null,
        source: "firestore",
      };
    }

    if (
      snapshotData?.games?.length &&
      Number(snapshotData.week) !== week
    ) {
      return {
        games: [],
        rankings:
          snapshotData.rankings ?? {},
        year: snapshotData.year,
        week: snapshotData.week,
        updatedAt:
          snapshotData.updatedAt ??
          null,
        source: "stale",
        requestedWeek: week,
      };
    }

    return {
      games:
        FALLBACK_UPCOMING_GAMES.games,
      rankings:
        FALLBACK_UPCOMING_GAMES.rankings,
      year: FALLBACK_UPCOMING_GAMES.year,
      week: FALLBACK_UPCOMING_GAMES.week,
      updatedAt: null,
      source: "fallback",
    };
  }, [snapshotData, week]);

  return {
    ...schedule,
    loading,
    error,
    isStale:
      schedule.source === "stale",
    isFallback:
      schedule.source === "fallback",
  };
}
