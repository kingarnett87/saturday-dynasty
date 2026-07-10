import { useState } from "react";

import {
  sendPasswordResetEmail
} from "firebase/auth";

import { auth } from "../firebase";

import { useNavigate } from "react-router-dom";

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const handleReset =
    async (e) => {
      e.preventDefault();

      setMessage("");
      setError("");

      try {
        await sendPasswordResetEmail(
          auth,
          email
        );

        setMessage(
          "Password reset email sent. Check your inbox."
        );
      } catch (err) {
        console.error(err);

        if (
          err.code ===
          "auth/user-not-found"
        ) {
          setError(
            "No account found with that email."
          );
        } else if (
          err.code ===
          "auth/invalid-email"
        ) {
          setError(
            "Invalid email address."
          );
        } else {
          setError(
            "Unable to send reset email."
          );
        }
      }
    };

  return (
    <div
      style={{
        maxWidth: "600px",
        margin: "50px auto",
        textAlign: "center",
      }}
    >
      <button
        onClick={() =>
          navigate("/login")
        }
        style={{
          padding: "10px 20px",
          marginBottom: "20px",
          cursor: "pointer",
        }}
      >
        ← Back To Login
      </button>

      <h1>
        🔐 Reset Password
      </h1>

      <p>
        Enter the email address
        associated with your
        Saturday Dynasty account.
      </p>

      {message && (
        <p
          style={{
            color: "green",
            fontWeight: "bold",
          }}
        >
          {message}
        </p>
      )}

      {error && (
        <p
          style={{
            color: "red",
            fontWeight: "bold",
          }}
        >
          {error}
        </p>
      )}

      <form
        onSubmit={
          handleReset
        }
      >
        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) =>
            setEmail(
              e.target.value
            )
          }
          style={{
            width: "300px",
            padding: "10px",
          }}
          required
        />

        <br />
        <br />

        <button
          type="submit"
          style={{
            padding: "10px 25px",
            cursor: "pointer",
          }}
        >
          Send Reset Email
        </button>
      </form>
    </div>
  );
}