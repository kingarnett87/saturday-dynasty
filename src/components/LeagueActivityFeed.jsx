import {
  useEffect,
  useState
} from "react";
import { motion } from "framer-motion";

import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot
} from "firebase/firestore";

import { db } from "../firebase";
import {
  resolveActivityDisplayLine,
} from "../utils/usernameResolver";
import {
  formatRelativeTime
} from "../utils/formatters";

function getActivityIcon(type) {
  if (type === "weekly_mvp") return "🏆";
  if (type === "rank_change") return "📈";
  if (type === "week_processed") return "✅";
  if (type === "announcement") return "📢";
  return "🏈";
}

export default function LeagueActivityFeed({
  leagueId
}) {
  const [activities, setActivities] =
    useState([]);
  const [
    displayLines,
    setDisplayLines,
  ] = useState({});

  useEffect(() => {
    const q = query(
      collection(
        db,
        "leagues",
        leagueId,
        "activity"
      ),
      orderBy("createdAt", "desc"),
      limit(10)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setActivities(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
        );
      },
      (error) => {
        console.error(error);
      }
    );

    return () => unsubscribe();
  }, [leagueId]);

  useEffect(() => {
    if (
      activities.length === 0
    ) {
      setDisplayLines({});
      return;
    }

    let cancelled = false;

    const resolveLines = async () => {
      const lines = {};

      await Promise.all(
        activities.map(
          async (item) => {
            lines[item.id] =
              await resolveActivityDisplayLine(
                item
              );
          }
        )
      );

      if (!cancelled) {
        setDisplayLines(lines);
      }
    };

    resolveLines();

    return () => {
      cancelled = true;
    };
  }, [activities]);

  return (
    <div className="sd-card">
      <h2 className="sd-heading sd-heading--md">
        League Activity
      </h2>

      {activities.length === 0 && (
        <p className="sd-text sd-text--muted">
          No league activity yet.
        </p>
      )}

      <div className="sd-feed">
        {activities.map((item, index) => (
          <motion.div
            key={item.id}
            className="sd-feed-item"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.3,
              delay: index * 0.05,
            }}
          >
            <p className="sd-feed-item__text">
              {getActivityIcon(item.type)}{" "}
              {displayLines[item.id] ||
                "Loading activity..."}
            </p>
            <p className="sd-feed-item__time">
              {formatRelativeTime(item.createdAt)}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
