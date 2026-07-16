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
  onSnapshot,
  getDocs,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  formatAnnouncementDate
} from "../utils/formatters";
import {
  sanitizePublicLabel,
} from "../utils/publicDisplay";

function AnnouncementItem({
  item,
  index,
}) {
  try {
    const author =
      sanitizePublicLabel(
        item?.createdByUsername ||
          item?.createdBy
      );

    const message =
      item?.message ||
      "Announcement unavailable.";

    const dateLabel =
      formatAnnouncementDate(
        item?.createdAt
      );

    return (
      <motion.div
        className="sd-announcement"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.3,
          delay: index * 0.05,
        }}
      >
        <p className="sd-announcement__meta">
          <strong>{author}</strong>
          {" · "}
          {dateLabel}
        </p>
        <p className="sd-announcement__message">
          {message}
        </p>
      </motion.div>
    );
  } catch (error) {
    console.error(
      "[Announcements] item render error",
      error,
      item
    );

    return (
      <div className="sd-announcement sd-announcement--error">
        <p className="sd-text sd-text--muted">
          Unable to display this announcement.
        </p>
      </div>
    );
  }
}

export default function LeagueAnnouncements({
  leagueId,
}) {
  const [announcements, setAnnouncements] =
    useState([]);
  const [loading, setLoading] =
    useState(true);
  const [queryError, setQueryError] =
    useState("");

  useEffect(() => {
    console.log(
      "[Announcements] mounted"
    );
    console.log(
      "[Announcements] leagueId",
      leagueId
    );

    if (!leagueId) {
      setLoading(false);
      setQueryError(
        "League ID is missing."
      );
      return undefined;
    }

    let unsubscribe = () => {};
    let isActive = true;

    const applySnapshot = (
      snapshot
    ) => {
      if (!isActive) {
        return;
      }

      console.log(
        "[Announcements] snapshot size",
        snapshot.size
      );

      const items =
        snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

      items.sort((a, b) => {
        const aTime =
          a?.createdAt?.toMillis?.() ||
          a?.createdAt?.seconds ||
          0;
        const bTime =
          b?.createdAt?.toMillis?.() ||
          b?.createdAt?.seconds ||
          0;
        return bTime - aTime;
      });

      setAnnouncements(items);
      setQueryError("");
      setLoading(false);
    };

    const handleError = async (
      error
    ) => {
      console.error(
        "[Announcements] onSnapshot error",
        error
      );

      if (!isActive) {
        return;
      }

      try {
        const fallbackSnapshot =
          await getDocs(
            collection(
              db,
              "leagues",
              leagueId,
              "announcements"
            )
          );

        console.log(
          "[Announcements] fallback snapshot size",
          fallbackSnapshot.size
        );

        applySnapshot(
          fallbackSnapshot
        );
      } catch (fallbackError) {
        console.error(
          "[Announcements] fallback query error",
          fallbackError
        );
        setAnnouncements([]);
        setQueryError(
          fallbackError?.message ||
            error?.message ||
            "Failed to load announcements."
        );
        setLoading(false);
      }
    };

    try {
      const orderedQuery = query(
        collection(
          db,
          "leagues",
          leagueId,
          "announcements"
        ),
        orderBy(
          "createdAt",
          "desc"
        ),
        limit(10)
      );

      unsubscribe = onSnapshot(
        orderedQuery,
        applySnapshot,
        handleError
      );
    } catch (error) {
      console.error(
        "[Announcements] query setup error",
        error
      );
      handleError(error);
    }

    return () => {
      isActive = false;
      unsubscribe();
    };
  }, [leagueId]);

  const safeAnnouncements =
    announcements || [];

  return (
    <div className="sd-card">
      <h2 className="sd-heading sd-heading--md">
        📢 League Announcements
      </h2>

      {loading && (
        <p className="sd-text sd-text--muted">
          Loading announcements...
        </p>
      )}

      {!loading && queryError && (
        <div className="sd-alert sd-alert--warning">
          <p className="sd-text sd-text--sm">
            {queryError}
          </p>
        </div>
      )}

      {!loading &&
        safeAnnouncements.length ===
          0 && (
          <p className="sd-text sd-text--muted">
            No announcements yet.
          </p>
        )}

      {safeAnnouncements.map(
        (item, index) => (
          <AnnouncementItem
            key={
              item?.id ||
              `announcement-${index}`
            }
            item={item}
            index={index}
          />
        )
      )}
    </div>
  );
}
