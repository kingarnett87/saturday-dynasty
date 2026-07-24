import { useState } from "react";

import {
  sendPasswordResetEmail
} from "firebase/auth";

import { auth } from "../firebase";

import { useNavigate } from "react-router-dom";
import Logo from "../components/common/Logo";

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
    <div className="sd-auth-page">
      <button
        type="button"
        className="sd-auth-back"
        onClick={() =>
          navigate("/login")
        }
      >
        ← Back To Login
      </button>

      <div className="sd-auth-page__brand">
        <Logo
          size="auth"
          glow
          showName
          showTagline
        />
      </div>

      <div className="sd-auth-card">
        <h2>
          Reset Password
        </h2>

        <p className="sd-text sd-text--muted">
          Enter the email address
          associated with your
          Saturday Dynasty account.
        </p>

        {message && (
          <p
            className="sd-alert sd-alert--success"
            style={{ marginBottom: "var(--sd-space-md)" }}
          >
            {message}
          </p>
        )}

        {error && (
          <p
            className="sd-alert sd-alert--error"
            style={{ marginBottom: "var(--sd-space-md)" }}
          >
            {error}
          </p>
        )}

        <form
          onSubmit={
            handleReset
          }
        >
          <label
            className="sd-label"
            htmlFor="forgot-email"
          >
            Email
          </label>

          <input
            id="forgot-email"
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) =>
              setEmail(
                e.target.value
              )
            }
            required
          />

          <button type="submit">
            Send Reset Email
          </button>
        </form>
      </div>
    </div>
  );
}
