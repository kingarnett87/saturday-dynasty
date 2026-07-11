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

          setMvp({
            id: mvpDoc.id,
            ...mvpDoc.data(),
          });
        },
        (error) => {
          console.error(error);
          setMvp(null);
        }
      );

    return () =>
      unsubscribe();
  }, [leagueId]);

  if (!mvp) {
    return null;
  }

  return (
    <WeeklyMVPCard
      week={mvp.week}
      username={mvp.username}
      points={mvp.points}
    />
  );
}
