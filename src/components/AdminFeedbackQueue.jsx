import {
  useEffect,
  useState
} from "react";

import {
  collection,
  query,
  orderBy,
  onSnapshot,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase";
import {
  formatAnnouncementDate,
} from "../utils/formatters";

export default function AdminFeedbackQueue() {
  const [feedbackItems,
    setFeedbackItems] =
    useState([]);

  useEffect(() => {
    const feedbackQuery = query(
      collection(
        db,
        "feedback"
      ),
      orderBy(
        "createdAt",
        "desc"
      )
    );

    const unsubscribe =
      onSnapshot(
        feedbackQuery,
        (snapshot) => {
          setFeedbackItems(
            snapshot.docs.map(
              (feedbackDoc) => ({
                id: feedbackDoc.id,
                ...feedbackDoc.data(),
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
  }, []);

  const markFeedbackReviewed =
    async (feedbackId) => {
      try {
        await updateDoc(
          doc(
            db,
            "feedback",
            feedbackId
          ),
          {
            reviewed: true,
            reviewedAt:
              serverTimestamp(),
          }
        );
      } catch (error) {
        console.error(error);
        alert(
          "Failed to mark feedback as reviewed."
        );
      }
    };

  const deleteFeedback =
    async (feedbackId) => {
      if (
        !window.confirm(
          "Delete this feedback?"
        )
      ) {
        return;
      }

      try {
        await deleteDoc(
          doc(
            db,
            "feedback",
            feedbackId
          )
        );
      } catch (error) {
        console.error(error);
        alert(
          "Failed to delete feedback."
        );
      }
    };

  const pendingFeedback =
    feedbackItems.filter(
      (item) => !item.reviewed
    );

  const reviewedFeedback =
    feedbackItems.filter(
      (item) => item.reviewed
    );

  const renderFeedbackCard =
    (item) => (
      <div
        key={item.id}
        style={{
          border:
            "1px solid #ccc",
          borderRadius:
            "10px",
          padding:
            "20px",
          marginBottom:
            "20px",
          textAlign: "left",
        }}
      >
        <p
          style={{
            margin: "0 0 6px",
            fontWeight: "bold",
          }}
        >
          {item.username}
        </p>

        <p
          style={{
            margin: "0 0 6px",
            color: "#555",
          }}
        >
          <strong>
            Category:
          </strong>{" "}
          {item.category}
        </p>

        <p
          style={{
            margin: "0 0 6px",
          }}
        >
          {item.message}
        </p>

        <p
          style={{
            margin: "0 0 12px",
            fontSize:
              "0.85rem",
            color: "#666",
          }}
        >
          {formatAnnouncementDate(
            item.createdAt
          )}
        </p>

        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          {!item.reviewed && (
            <button
              onClick={() =>
                markFeedbackReviewed(
                  item.id
                )
              }
              style={{
                padding:
                  "8px 16px",
                cursor:
                  "pointer",
              }}
            >
              Mark Reviewed
            </button>
          )}

          <button
            onClick={() =>
              deleteFeedback(
                item.id
              )
            }
            style={{
              padding:
                "8px 16px",
              cursor:
                "pointer",
            }}
          >
            Delete
          </button>
        </div>
      </div>
    );

  return (
    <div>
      <h3>
        Pending (
        {pendingFeedback.length})
      </h3>

      {pendingFeedback.length ===
        0 && (
        <p>
          No pending feedback.
        </p>
      )}

      {pendingFeedback.map(
        renderFeedbackCard
      )}

      <h3>
        Reviewed (
        {reviewedFeedback.length}
        )
      </h3>

      {reviewedFeedback.length ===
        0 && (
        <p>
          No reviewed feedback.
        </p>
      )}

      {reviewedFeedback.map(
        renderFeedbackCard
      )}
    </div>
  );
}
