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
import {
  formatRelativeTime
} from "../utils/formatters";

function formatActivityLine(item) {
  if (
    item.type ===
      "week_processed" ||
    item.type ===
      "weekly_mvp" ||
    !item.username
  ) {
    return item.message;
  }

  const action =
    item.message.charAt(0)
      .toLowerCase() +
    item.message.slice(1);

  return `${item.username} ${action}`;
}

export default function LeagueActivityFeed({
  leagueId
}) {
  const [activities,
    setActivities] =
    useState([]);

  useEffect(() => {
    const q = query(
      collection(
        db,
        "leagues",
        leagueId,
        "activity"
      ),
      orderBy(
        "createdAt",
        "desc"
      ),
      limit(10)
    );

    const unsubscribe =
      onSnapshot(
        q,
        (snapshot) => {
          setActivities(
            snapshot.docs.map(
              (doc) => ({
                id: doc.id,
                ...doc.data(),
              })
            )
          );
        },
        (error) => {
          console.error(error);
        }
      );

    return () =>
      unsubscribe();
  }, [leagueId]);

  return (
    <div
      style={{
        border: "1px solid #ccc",
        borderRadius: "12px",
        padding: "20px",
        marginTop: "20px",
      }}
    >
      <h2>
        League Activity
      </h2>

      {activities.length ===
        0 && (
        <p>
          No league activity
          yet.
        </p>
      )}

      {activities.map(
        (item) => (
          <div
            key={item.id}
            style={{
              borderBottom:
                "1px solid #eee",
              marginBottom:
                "15px",
              paddingBottom:
                "10px",
              textAlign: "left",
            }}
          >
            <p
              style={{
                margin: "0 0 4px",
              }}
            >
              {formatActivityLine(
                item
              )}
            </p>

            <p
              style={{
                margin: 0,
                fontSize:
                  "0.85rem",
                color: "#666",
              }}
            >
              {formatRelativeTime(
                item.createdAt
              )}
            </p>
          </div>
        )
      )}
    </div>
  );
}
