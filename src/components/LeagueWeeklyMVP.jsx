import {
  useEffect,
  useState
} from "react";

import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot
} from "firebase/firestore";

import { db } from "../firebase";
import WeeklyMVPCard from "./WeeklyMVPCard";
import {
  normalizeWeeklyMvpRecord,
} from "../utils/weeklyMvp";

export default function LeagueWeeklyMVP({
  leagueId
}) {
  const [mvp, setMvp] =
    useState(null);

  useEffect(() => {
    const mvpQuery = query(
      collection(
        db,
        "leagues",
        leagueId,
        "weeklyMVPs"
      ),
      orderBy("week", "desc"),
      limit(1)
    );

    const unsubscribe =
      onSnapshot(
        mvpQuery,
        (snapshot) => {
          if (
            snapshot.empty
          ) {
            setMvp(null);
            return;
          }

          const mvpDoc =
            snapshot.docs[0];

          setMvp(
            normalizeWeeklyMvpRecord({
              id: mvpDoc.id,
              ...mvpDoc.data(),
            })
          );
        },
        (error) => {
          console.error(
            "[MVP] LeagueWeeklyMVP query failed",
            {
              leagueId,
              code: error?.code,
              message:
                error?.message,
            },
            error
          );
          setMvp(null);
        }
      );

    return () =>
      unsubscribe();
  }, [leagueId]);

  if (!mvp) {
    return (
      <p className="sd-text sd-text--muted sd-text--sm">
        No MVP awarded yet.
      </p>
    );
  }

  return (
    <WeeklyMVPCard
      week={mvp.week}
      winners={mvp.winners}
      points={mvp.points}
    />
  );
}
