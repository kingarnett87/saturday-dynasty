import {
  useState,
  useEffect
} from "react";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
} from "firebase/auth";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import {
  useNavigate
} from "react-router-dom";

import { auth, db } from "../firebase";
import Logo from "../components/common/Logo";

async function resolveLoginEmail(
  identifier
) {
  const trimmed =
    identifier.trim();

  if (trimmed.includes("@")) {
    return trimmed;
  }

  const usernameSnapshot =
    await getDocs(
      query(
        collection(
          db,
          "users"
        ),
        where(
          "username",
          "==",
          trimmed
        )
      )
    );

  if (
    usernameSnapshot.empty ||
    !usernameSnapshot.docs?.[0]
  ) {
    return null;
  }

  const userData =
    usernameSnapshot.docs[0].data();

  return (
    userData.email ?? null
  );
}

export default function Login() {
  const [identifier,
    setIdentifier] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [error, setError] =
    useState("");

  const [submitting, setSubmitting] =
    useState(false);

  const navigate =
    useNavigate();

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        (currentUser) => {
          if (currentUser) {
            navigate("/dashboard", {
              replace: true,
            });
          }
        }
      );

    return unsubscribe;
  }, [navigate]);

  const handleLogin =
    async (e) => {
      e.preventDefault();

      setError("");

      setSubmitting(true);

      const trimmedIdentifier =
        identifier.trim();

      console.log(
        "[LOGIN] identifier",
        trimmedIdentifier
      );

      if (!trimmedIdentifier) {
        setError(
          "Please enter your username or email."
        );
        setSubmitting(false);
        return;
      }

      let resolvedEmail =
        null;

      try {
        resolvedEmail =
          await resolveLoginEmail(
            trimmedIdentifier
          );
      } catch (lookupError) {
        console.log(
          "[LOGIN] loginFailure",
          {
            identifier:
              trimmedIdentifier,
            resolvedEmail: null,
            code: lookupError?.code,
            message:
              lookupError?.message,
          }
        );

        setError(
          "Unable to login. Please try again."
        );
        setSubmitting(false);
        return;
      }

      if (!resolvedEmail) {
        console.log(
          "[LOGIN] loginFailure",
          {
            identifier:
              trimmedIdentifier,
            resolvedEmail: null,
            message:
              "Username not found.",
          }
        );

        setError(
          "Username not found."
        );
        setSubmitting(false);
        return;
      }

      console.log(
        "[LOGIN] resolvedEmail",
        resolvedEmail
      );

      try {
        await signInWithEmailAndPassword(
          auth,
          resolvedEmail,
          password
        );

        console.log(
          "[LOGIN] loginSuccess",
          {
            identifier:
              trimmedIdentifier,
            resolvedEmail,
          }
        );
      } catch (err) {
        console.log(
          "[LOGIN] loginFailure",
          {
            identifier:
              trimmedIdentifier,
            resolvedEmail,
            code: err?.code,
            message:
              err?.message,
          }
        );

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
          "auth/wrong-password"
        ) {
          setError(
            "Incorrect password."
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
            "Unable to login. Please try again."
          );
        }
      } finally {
        setSubmitting(false);
      }
    };

  return (
    <div className="sd-auth-page">
      <button
        type="button"
        className="sd-auth-back"
        onClick={() =>
          navigate("/")
        }
      >
        ← Back To Home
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
          Login
        </h2>

        <p className="sd-text sd-text--muted">
          Build Your Dynasty.
          Rule Saturdays.
        </p>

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
            handleLogin
          }
        >
          <label
            className="sd-label"
            htmlFor="login-identifier"
          >
            Username or Email
          </label>

          <input
            id="login-identifier"
            type="text"
            placeholder="Enter username or email"
            value={identifier}
            onChange={(e) =>
              setIdentifier(
                e.target.value
              )
            }
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) =>
              setPassword(
                e.target.value
              )
            }
          />

          <button
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? "Logging in..."
              : "Login"}
          </button>
        </form>

        <br />

        <button
          type="button"
          className="sd-auth-link"
          onClick={() =>
            navigate("/forgot-password")
          }
        >
          Forgot Password?
        </button>

        <br />
        <br />

        <p className="sd-text sd-text--muted">
          Don't have an account?
        </p>

        <button
          type="button"
          className="sd-auth-btn"
          onClick={() =>
            navigate(
              "/register"
            )
          }
        >
          Create Account
        </button>
      </div>
    </div>
  );
}
