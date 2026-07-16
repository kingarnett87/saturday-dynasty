import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";

import { db } from "../firebase";

export function useLeague(leagueIdOverride) {
  const { leagueId: routeLeagueId } =
    useParams();
  const leagueId =
    leagueIdOverride || routeLeagueId;

  const [league, setLeague] =
    useState(null);
  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    if (!leagueId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadLeague = async () => {
      setLoading(true);

      try {
        const leagueSnap = await getDoc(
          doc(db, "leagues", leagueId)
        );

        if (cancelled) {
          return;
        }

        if (leagueSnap.exists()) {
          setLeague({
            id: leagueSnap.id,
            ...leagueSnap.data(),
          });
        } else {
          setLeague(null);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setLeague(null);
        }
      }

      if (!cancelled) {
        setLoading(false);
      }
    };

    loadLeague();

    return () => {
      cancelled = true;
    };
  }, [leagueId]);

  return { league, loading, leagueId };
}
