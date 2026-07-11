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
  formatAnnouncementDate
} from "../utils/formatters";

export default function LeagueAnnouncements({
  leagueId
}) {
  const [announcements,
    setAnnouncements] =
    useState([]);

  useEffect(() => {
    const q = query(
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

    const unsubscribe =
      onSnapshot(
        q,
        (snapshot) => {
          setAnnouncements(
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
        📢 League Announcements
      </h2>

      {announcements.length === 0 && (
        <p>
          No announcements yet.
        </p>
      )}

      {announcements.map(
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
                margin: "0 0 6px",
                fontSize: "0.85rem",
                color: "#666",
              }}
            >
              <strong>
                {item.createdByUsername ||
                  item.createdBy}
              </strong>
              {" · "}
              {formatAnnouncementDate(
                item.createdAt
              )}
            </p>

            <p
              style={{
                margin: 0,
              }}
            >
              {item.message}
            </p>
          </div>
        )
      )}
    </div>
  );
}
