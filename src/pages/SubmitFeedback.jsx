import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import {
  FEEDBACK_CATEGORIES,
} from "../utils/feedback";
import {
  assertCleanContent,
  OFFENSIVE_LANGUAGE_MESSAGE,
} from "../utils/contentSafety";
import {
  getUsernameForUser,
} from "../utils/leagueActivity";
import {
  getUserFacingError,
} from "../utils/userFacingError";

export default function SubmitFeedback() {
  const navigate = useNavigate();

  const [category, setCategory] =
    useState(
      FEEDBACK_CATEGORIES[0]
    );

  const [message, setMessage] =
    useState("");

  const [submitting,
    setSubmitting] =
    useState(false);

  const [result, setResult] =
    useState("");

  const submitFeedback =
    async (e) => {
      e.preventDefault();

      if (!message.trim()) {
        setResult(
          "Please enter your feedback."
        );
        return;
      }

      try {
        assertCleanContent(
          message
        );
      } catch (error) {
        setResult(error.message);
        setSubmitting(false);
        return;
      }

      setSubmitting(true);
      setResult("");

      try {
        const username =
          await getUsernameForUser(
            auth.currentUser.uid,
            "Player"
          );

        await addDoc(
          collection(
            db,
            "feedback"
          ),
          {
            uid: auth.currentUser
              .uid,
            username,
            email:
              auth.currentUser
                .email,
            category,
            message:
              message.trim(),
            reviewed: false,
            createdAt:
              serverTimestamp(),
          }
        );

        setResult(
          "Thank you! Your feedback has been submitted."
        );
        setMessage("");

        setTimeout(() => {
          navigate("/dashboard");
        }, 1500);
      } catch (error) {
        console.error(error);
        setResult(
          getUserFacingError(
            error,
            "Failed to submit feedback."
          )
        );
      }

      setSubmitting(false);
    };

  return (
    <div
      style={{
        maxWidth: "700px",
        margin: "50px auto",
        textAlign: "center",
      }}
    >
      <PageNav />

      <h1>
        💬 Submit Feedback
      </h1>

      <p>
        Help us improve Saturday
        Dynasty.
      </p>

      <form
        onSubmit={
          submitFeedback
        }
        style={{
          textAlign: "left",
          marginTop: "24px",
        }}
      >
        <label
          htmlFor="category"
          style={{
            display: "block",
            marginBottom:
              "8px",
            fontWeight: "bold",
          }}
        >
          Category
        </label>

        <select
          id="category"
          value={category}
          onChange={(e) =>
            setCategory(
              e.target.value
            )
          }
          style={{
            width: "100%",
            padding: "10px",
            marginBottom:
              "20px",
          }}
        >
          {FEEDBACK_CATEGORIES.map(
            (item) => (
              <option
                key={item}
                value={item}
              >
                {item}
              </option>
            )
          )}
        </select>

        <label
          htmlFor="message"
          style={{
            display: "block",
            marginBottom:
              "8px",
            fontWeight: "bold",
          }}
        >
          Message
        </label>

        <textarea
          id="message"
          value={message}
          onChange={(e) =>
            setMessage(
              e.target.value
            )
          }
          rows="6"
          required
          style={{
            width: "100%",
            padding: "10px",
            marginBottom:
              "20px",
          }}
          placeholder="Tell us what's on your mind..."
        />

        <p className="sd-text sd-text--sm sd-text--muted">
          {OFFENSIVE_LANGUAGE_MESSAGE}
        </p>

        <button
          type="submit"
          disabled={submitting}
          style={{
            padding:
              "12px 24px",
            cursor: submitting
              ? "not-allowed"
              : "pointer",
          }}
        >
          {submitting
            ? "Submitting..."
            : "Submit Feedback"}
        </button>
      </form>

      {result && (
        <p
          style={{
            marginTop: "20px",
            fontWeight: "bold",
          }}
        >
          {result}
        </p>
      )}
    </div>
  );
}
