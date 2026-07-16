import { useState } from "react";
import {
  addDoc,
  collection,
  serverTimestamp
} from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  addLeagueActivity,
  getUsernameForUser,
} from "../utils/leagueActivity";
import {
  assertCleanContent,
} from "../utils/contentSafety";
import {
  isLeagueSuspended,
} from "../utils/leagueModeration";

export default function PostAnnouncement({
  leagueId,
  ownerEmail,
  league,
}) {
  const [message, setMessage] =
    useState("");

  const isOwner =
    Boolean(
      ownerEmail &&
        auth.currentUser?.email ===
          ownerEmail
    );

  if (!leagueId) {
    return (
      <div className="sd-alert sd-alert--warning">
        <p className="sd-text sd-text--sm">
          Unable to load announcement form.
        </p>
      </div>
    );
  }

  if (!isOwner) {
    return null;
  }

  if (isLeagueSuspended(league)) {
    return (
      <div className="sd-alert sd-alert--warning">
        Announcements are disabled while this league is suspended.
      </div>
    );
  }

  const postAnnouncement =
    async () => {
      if (!message.trim()) {
        return;
      }

      try {
        assertCleanContent(
          message
        );

        const createdByUsername =
          await getUsernameForUser(
            auth.currentUser?.uid,
            "Owner"
          );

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
              auth.currentUser?.uid ||
              "",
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
        console.error(
          "[Announcements] post error",
          error
        );
      }
    };

  return (
    <div className="sd-card">
      <h2 className="sd-heading sd-heading--md">
        📢 Post Announcement
      </h2>

      <textarea
        className="sd-input"
        value={message}
        onChange={(e) =>
          setMessage(
            e.target.value
          )
        }
        rows="4"
        placeholder="Share an update with your league..."
      />

      <button
        type="button"
        className="sd-btn sd-btn--gold"
        style={{
          marginTop:
            "var(--sd-space-md)",
        }}
        onClick={
          postAnnouncement
        }
      >
        Post
      </button>
    </div>
  );
}
