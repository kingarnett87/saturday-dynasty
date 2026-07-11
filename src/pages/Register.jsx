import React, { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";

import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  serverTimestamp
} from "firebase/firestore";

import { useNavigate } from "react-router-dom";

import { auth, db } from "../firebase";

export default function Register() {
  const navigate = useNavigate();

  const [username, setUsername] =
    useState("");

  const [city, setCity] =
    useState("");

  const [state, setState] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [confirmPassword,
    setConfirmPassword] =
    useState("");

  const [error, setError] =
    useState("");

  const states = [
    "Alabama",
    "Alaska",
    "Arizona",
    "Arkansas",
    "California",
    "Colorado",
    "Connecticut",
    "Delaware",
    "Florida",
    "Georgia",
    "Hawaii",
    "Idaho",
    "Illinois",
    "Indiana",
    "Iowa",
    "Kansas",
    "Kentucky",
    "Louisiana",
    "Maine",
    "Maryland",
    "Massachusetts",
    "Michigan",
    "Minnesota",
    "Mississippi",
    "Missouri",
    "Montana",
    "Nebraska",
    "Nevada",
    "New Hampshire",
    "New Jersey",
    "New Mexico",
    "New York",
    "North Carolina",
    "North Dakota",
    "Ohio",
    "Oklahoma",
    "Oregon",
    "Pennsylvania",
    "Rhode Island",
    "South Carolina",
    "South Dakota",
    "Tennessee",
    "Texas",
    "Utah",
    "Vermont",
    "Virginia",
    "Washington",
    "West Virginia",
    "Wisconsin",
    "Wyoming"
  ];

  const handleRegister =
    async (e) => {
      e.preventDefault();

      setError("");

      if (
        username.length < 6
      ) {
        setError(
          "Username must be at least 6 characters."
        );
        return;
      }

      if (
        username.length > 20
      ) {
        setError(
          "Username must be 20 characters or less."
        );
        return;
      }

      const usernameRegex =
        /^[A-Za-z0-9_]+$/;

      if (
        !usernameRegex.test(
          username
        )
      ) {
        setError(
          "Username may only contain letters, numbers and underscores."
        );
        return;
      }

      if (
        (
          username.match(
            /\d/g
          ) || []
        ).length < 2
      ) {
        setError(
          "Username must contain at least 2 numbers."
        );
        return;
      }

      if (!city.trim()) {
        setError(
          "City is required."
        );
        return;
      }

      if (!state) {
        setError(
          "Please select a state."
        );
        return;
      }

      if (!/\d/.test(password)) {
        setError(
          "Password must contain at least 1 number."
        );
        return;
      }

      if (
        password !==
        confirmPassword
      ) {
        setError(
          "Passwords do not match."
        );
        return;
      }

      try {
        const usernameQuery =
          query(
            collection(
              db,
              "users"
            ),
            where(
              "username",
              "==",
              username
            )
          );

        const usernameSnapshot =
          await getDocs(
            usernameQuery
          );

        if (
          !usernameSnapshot.empty
        ) {
          setError(
            "Username already taken."
          );
          return;
        }

        const userCredential =
          await createUserWithEmailAndPassword(
            auth,
            email,
            password
          );

        await setDoc(
          doc(
            db,
            "users",
            userCredential.user.uid
          ),
          {
            username,
            email,
            city,
            state,

            // Verification
            emailVerified: false,
            ageVerified: true,

            // Legal
            acceptedTerms: true,
            acceptedPrivacyPolicy: true,

            // Account Status
            accountStatus:
              "Active",

            // Owner System
            isLeagueOwner: false,

            ownerStatus:
              "None",

            ownerPlan:
              "None",

            leagueCount: 0,

            subscriptionStatus:
              "None",

            subscriptionStart:
              null,

            subscriptionEnd:
              null,

            // Stats
            championships: 0,

            lifetimePoints: 0,

            top10Finishes: 0,

            badges: [],

            createdAt:
              serverTimestamp()
          }
        );

        navigate(
          "/dashboard"
        );
      } catch (err) {
        console.error(err);

        setError(
          err.message
        );
      }
    };

  return (
    <div
      style={{
        maxWidth: "600px",
        margin: "50px auto",
        textAlign: "center"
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
            "pointer"
        }}
      >
        ← Back To Home
      </button>

      <h1>
        🏈 Create Saturday Dynasty Account
      </h1>

      <p>
        Build Your Dynasty.
        Rule Saturdays.
      </p>

      {error && (
        <p
          style={{
            color: "red"
          }}
        >
          {error}
        </p>
      )}

      <form
        onSubmit={
          handleRegister
        }
      >
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) =>
            setUsername(
              e.target.value
            )
          }
          style={{
            width: "300px",
            padding: "10px"
          }}
        />

        <br /><br />

        <input
          type="text"
          placeholder="City"
          value={city}
          onChange={(e) =>
            setCity(
              e.target.value
            )
          }
          style={{
            width: "300px",
            padding: "10px"
          }}
        />

        <br /><br />

        <select
          value={state}
          onChange={(e) =>
            setState(
              e.target.value
            )
          }
          style={{
            width: "325px",
            padding: "10px"
          }}
        >
          <option value="">
            Select State
          </option>

          {states.map(
            (stateName) => (
              <option
                key={
                  stateName
                }
                value={
                  stateName
                }
              >
                {
                  stateName
                }
              </option>
            )
          )}
        </select>

        <br /><br />

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) =>
            setEmail(
              e.target.value
            )
          }
          style={{
            width: "300px",
            padding: "10px"
          }}
        />

        <br /><br />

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
            width: "300px",
            padding: "10px"
          }}
        />

        <br /><br />

        <input
          type="password"
          placeholder="Confirm Password"
          value={
            confirmPassword
          }
          onChange={(e) =>
            setConfirmPassword(
              e.target.value
            )
          }
          style={{
            width: "300px",
            padding: "10px"
          }}
        />

        <br /><br />

        <button
          type="submit"
          style={{
            padding:
              "10px 20px",
            cursor:
              "pointer"
          }}
        >
          Create Account
        </button>
      </form>

      <br />

      <p>
        Username Rules
        <br />
        6-20 Characters
        <br />
        Letters, Numbers,
        Underscores Only
      </p>
    </div>
  );
}