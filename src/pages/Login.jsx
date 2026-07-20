import {
  useState,
  useEffect
} from "react";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
} from "firebase/auth";

import {
  useNavigate
} from "react-router-dom";

import { auth } from "../firebase";
import Logo from "../components/common/Logo";
import {
  resolveLoginEmail,
} from "../utils/resolveLoginEmail";

function logFirebaseAuthError(
  label,
  err
) {
  console.error(
    label,
    {
      code: err?.code ?? null,
      message:
        err?.message ?? null,
      customData:
        err?.customData ?? null,
      stack: err?.stack ?? null,
      name: err?.name ?? null,
    },
    err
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
        logFirebaseAuthError(
          "[LOGIN] resolveLoginEmail failure",
          lookupError
        );

        setError(
          lookupError?.message ||
            String(lookupError)
        );
        setSubmitting(false);
        return;
      }

      if (!resolvedEmail) {
        console.log(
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

      console.log(
        "[LOGIN] signInWithEmailAndPassword",
        {
          identifier:
            trimmedIdentifier,
          firestoreResolvedEmail:
            resolvedEmail,
          signInEmail,
          requestUrl: `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${auth.app.options.apiKey}`,
        }
      );

      try {
        await signInWithEmailAndPassword(
          auth,
          signInEmail,
          password
        );

        console.log(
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
          err?.message ||
            String(err)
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
