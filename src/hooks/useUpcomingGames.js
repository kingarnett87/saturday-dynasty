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
import {
  getMinWeek,
  UPCOMING_GAMES_SEASON,
} from "../utils/seasonConfig";
import { parseCurrentWeek } from "../utils/systemMode";
import { useSystemMode } from "./useSystemMode";

export function useUpcomingGames() {
  const { currentWeek, mode } =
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

  const requestedWeek = parseCurrentWeek(
    currentWeek,
    getMinWeek(mode),
    mode
  );

  const requestedYear =
    UPCOMING_GAMES_SEASON;

  const schedule = useMemo(() => {
    if (snapshotData?.games?.length) {
      const snapshotWeek = Number(
        snapshotData.week
      );
      const snapshotYear = Number(
        snapshotData.year
      );
      const weekMatches =
        snapshotWeek === requestedWeek;
      const yearMatches =
        snapshotYear === requestedYear;

      if (weekMatches && yearMatches) {
        return {
          games: snapshotData.games,
          rankings:
            snapshotData.rankings ?? {},
          year: snapshotYear,
          week: snapshotWeek,
          updatedAt:
            snapshotData.updatedAt ??
            null,
          source: "firestore",
        };
      }

      return {
        games: snapshotData.games,
        rankings:
          snapshotData.rankings ?? {},
        year: snapshotYear,
        week: snapshotWeek,
        updatedAt:
          snapshotData.updatedAt ??
          null,
        source: "stale",
        requestedWeek,
        requestedYear,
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
      requestedWeek,
      requestedYear,
    };
  }, [
    snapshotData,
    requestedWeek,
    requestedYear,
  ]);

  return {
    ...schedule,
    displayWeek: requestedWeek,
    loading,
    error,
    isStale:
      schedule.source === "stale",
    isFallback:
      schedule.source === "fallback",
    isLive:
      schedule.source === "firestore",
  };
}
