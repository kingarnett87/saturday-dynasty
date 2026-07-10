import { useEffect, useState } from "react";

import {
  collection,
  query,
  orderBy,
  limit,
  getDocs
} from "firebase/firestore";

import { db } from "../firebase";

export default function LeagueAnnouncements({
  leagueId
}) {
  const [announcements, setAnnouncements] =
    useState([]);

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const loadAnnouncements = async () => {
    try {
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
        limit(5)
      );

      const snapshot =
        await getDocs(q);

      const data =
        snapshot.docs.map(
          (doc) => ({
            id: doc.id,
            ...doc.data(),
          })
        );

      setAnnouncements(data);
    } catch (error) {
      console.error(error);
    }
  };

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
            }}
          >
            <p>
              {item.message}
            </p>
          </div>
        )
      )}
    </div>
  );
}