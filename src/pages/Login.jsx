import {
  useState,
  useEffect
} from "react";

import {
  signInWithEmailAndPassword
} from "firebase/auth";

import {
  useNavigate
} from "react-router-dom";

import { auth } from "../firebase";

export default function Login() {
  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [error, setError] =
    useState("");

  const navigate =
    useNavigate();

  useEffect(() => {
    if (auth.currentUser) {
      navigate("/dashboard");
    }
  }, []);

  const handleLogin =
    async (e) => {
      e.preventDefault();

      setError("");

      try {
        await signInWithEmailAndPassword(
          auth,
          email,
          password
        );

        navigate(
          "/dashboard"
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
          navigate("/")
        }
        style={{
          padding:
            "10px 20px",
          marginBottom:
            "20px",
          cursor:
            "pointer",
        }}
      >
        ← Back To Home
      </button>

      <h1>
        🏈 Saturday Dynasty
      </h1>

      <h2>
        Login
      </h2>

      <p>
        Build Your Dynasty.
        Rule Saturdays.
      </p>

      {error && (
        <p
          style={{
            color: "red",
            fontWeight:
              "bold",
          }}
        >
          {error}
        </p>
      )}

      <form
        onSubmit={
          handleLogin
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
            width:
              "300px",
            padding:
              "10px",
          }}
        />

        <br />
        <br />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) =>
            setPassword(
              e.target.value
            )
          }
          style={{
            width:
              "300px",
            padding:
              "10px",
          }}
        />

        <br />
        <br />

        <button
          type="submit"
          style={{
            padding:
              "10px 25px",
            cursor:
              "pointer",
          }}
        >
          Login
        </button>
      </form>

      <br />

      <button
        onClick={() =>
          alert(
            "Forgot Password page coming soon."
          )
        }
        style={{
          border: "none",
          background:
            "transparent",
          cursor:
            "pointer",
          textDecoration:
            "underline",
        }}
      >
        Forgot Password?
      </button>

      <br />
      <br />

      <p>
        Don't have an account?
      </p>

      <button
        onClick={() =>
          navigate(
            "/register"
          )
        }
        style={{
          padding:
            "10px 20px",
          cursor:
            "pointer",
        }}
      >
        Create Account
      </button>
    </div>
  );
}