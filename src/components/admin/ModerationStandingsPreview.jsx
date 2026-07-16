import {
  useEffect,
  useState,
} from "react";

import {
  collection,
  getDocs,
} from "firebase/firestore";

import { db } from "../../firebase";
import { Badge } from "../ui";
import {
  buildMemberDisplayRecord,
} from "../../utils/memberDisplay";

export default function ModerationStandingsPreview({
  leagueId,
  leagueOwner,
}) {
  const [standings, setStandings] =
    useState([]);
  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadStandings = async () => {
      setLoading(true);

      try {
        const membersSnapshot =
          await getDocs(
            collection(
              db,
              "leagues",
              leagueId,
              "members"
            )
          );

        const rows = [];

        for (const memberDoc of membersSnapshot.docs) {
          const memberData =
            memberDoc.data();

          rows.push(
            await buildMemberDisplayRecord({
              memberUid: memberDoc.id,
              memberData,
              leagueOwnerEmail:
                leagueOwner,
            })
          );
        }

        rows.sort(
          (a, b) =>
            b.totalPoints -
            a.totalPoints
        );

        if (!cancelled) {
          setStandings(rows);
        }
      } catch (error) {
        console.error(error);

        if (!cancelled) {
          setStandings([]);
        }
      }

      if (!cancelled) {
        setLoading(false);
      }
    };

    loadStandings();

    return () => {
      cancelled = true;
    };
  }, [leagueId, leagueOwner]);

  if (loading) {
    return (
      <p className="sd-text sd-text--muted sd-text--sm">
        Loading standings...
      </p>
    );
  }

  if (standings.length === 0) {
    return (
      <p className="sd-text sd-text--muted sd-text--sm">
        No members found.
      </p>
    );
  }

  return (
    <div className="sd-moderation-standings">
      {standings
        .slice(0, 8)
        .map((player, index) => (
          <div
            key={player.id}
            className="sd-moderation-standings__row"
          >
            <span className="sd-moderation-standings__rank">
              {index + 1}
            </span>
            <span className="sd-moderation-standings__name">
              {player.username}
              {player.isOwner && (
                <Badge
                  variant="gold"
                  className="sd-moderation-standings__owner"
                >
                  Owner
                </Badge>
              )}
            </span>
            <span className="sd-moderation-standings__points">
              {player.totalPoints} pts
            </span>
          </div>
        ))}
    </div>
  );
}
