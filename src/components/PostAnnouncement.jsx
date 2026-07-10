import { useState } from "react";
import {
  addDoc,
  collection,
  serverTimestamp
} from "firebase/firestore";
import { auth, db } from "../firebase";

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
      try {
        await addDoc(
          collection(
            db,
            "leagues",
            leagueId,
            "announcements"
          ),
          {
            message,
            createdBy:
              auth.currentUser.email,
            createdAt:
              serverTimestamp()
          }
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
        marginTop: "20px"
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
          width: "100%"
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