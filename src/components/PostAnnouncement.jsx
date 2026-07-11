import { useState } from "react";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp
} from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  addLeagueActivity,
} from "../utils/leagueActivity";

export default function PostAnnouncement({
  leagueId,
  ownerEmail
}) {
  const [message, setMessage] =
    useState("");

  const isOwner =
    auth.currentUser?.email ===
    ownerEmail;

  if (!isOwner) return null;

  const postAnnouncement =
    async () => {
      if (!message.trim()) {
        return;
      }

      try {
        let createdByUsername =
          auth.currentUser.email;

        const userDoc = await getDoc(
          doc(
            db,
            "users",
            auth.currentUser.uid
          )
        );

        if (userDoc.exists()) {
          createdByUsername =
            userDoc.data()
              .username ||
            createdByUsername;
        }

        await addDoc(
          collection(
            db,
            "leagues",
            leagueId,
            "announcements"
          ),
          {
            message: message.trim(),
            createdBy:
              auth.currentUser.email,
            createdByUsername,
            createdAt:
              serverTimestamp(),
          }
        );

        await addLeagueActivity(
          leagueId,
          "announcement_posted",
          createdByUsername,
          "Posted an announcement"
        );

        setMessage("");

        alert(
          "Announcement Posted!"
        );
      } catch (error) {
        console.error(error);
      }
    };

  return (
    <div
      style={{
        border:
          "1px solid #ccc",
        borderRadius:
          "12px",
        padding: "20px",
        marginTop: "20px",
      }}
    >
      <h2>
        📢 Post Announcement
      </h2>

      <textarea
        value={message}
        onChange={(e) =>
          setMessage(
            e.target.value
          )
        }
        rows="4"
        style={{
          width: "100%",
        }}
      />

      <br />
      <br />

      <button
        onClick={
          postAnnouncement
        }
      >
        Post
      </button>
    </div>
  );
}
