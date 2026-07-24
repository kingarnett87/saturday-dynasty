import {
  useState,
  useEffect
} from "react";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
} from "firebase/auth";

import {
  useNavigate,
  useLocation,
} from "react-router-dom";

import { auth } from "../firebase";
import Logo from "../components/common/Logo";
import {
  resolveLoginEmail,
} from "../utils/resolveLoginEmail";
import {
  savePendingLeagueInvite,
} from "../utils/pendingLeagueInvite";
import {
  devLog,
  logError,
} from "../utils/logger";
import {
  getAuthErrorMessage,
  getUserFacingError,
} from "../utils/userFacingError";

function logFirebaseAuthError(
  label,
  err
) {
  logError(label, err);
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
  const location = useLocation();

  useEffect(() => {
    const returnPath =
      location.state?.from;

    if (
      typeof returnPath === "string" &&
      returnPath.includes("code=")
    ) {
      try {
        const params =
          new URLSearchParams(
            returnPath.split("?")[1] ||
              ""
          );
        const code =
          params.get("code");

        if (code) {
          savePendingLeagueInvite({
            code,
            source: "login_return",
          });
        }
      } catch {
        // Ignore malformed return paths.
      }
    }
  }, [location.state]);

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

      devLog(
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
        logFirebaseAuthError(
          "[LOGIN] resolveLoginEmail failure",
          lookupError
        );

        setError(
          getUserFacingError(
            lookupError,
            "Unable to sign in right now. Please try again."
          )
        );
        setSubmitting(false);
        return;
      }

      if (!resolvedEmail) {
        devLog(
          "[LOGIN] username not found",
          {
            identifier:
              trimmedIdentifier,
          }
        );

        setError(
          "Username not found."
        );
        setSubmitting(false);
        return;
      }

      const signInEmail =
        resolvedEmail;

      devLog(
        "[LOGIN] signInWithEmailAndPassword",
        {
          identifier:
            trimmedIdentifier,
          signInEmail,
        }
      );

      try {
        await signInWithEmailAndPassword(
          auth,
          signInEmail,
          password
        );

        devLog(
          "[LOGIN] loginSuccess",
          {
            identifier:
              trimmedIdentifier,
            signInEmail,
          }
        );
      } catch (err) {
        logFirebaseAuthError(
          "[LOGIN] signInWithEmailAndPassword failure",
          err
        );

        setError(
          getAuthErrorMessage(err)
        );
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

          <label
            className="sd-label"
            htmlFor="login-password"
          >
            Password
          </label>

          <input
            id="login-password"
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
