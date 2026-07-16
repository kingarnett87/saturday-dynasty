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
import Logo from "../components/common/Logo";
import {
  validateUsername,
  USERNAME_HELPER_TEXT,
} from "../utils/usernameValidation";
import {
  OFFENSIVE_LANGUAGE_MESSAGE,
} from "../utils/contentSafety";
import {
  resolvePostAuthDestination,
} from "../utils/onboardingRouting";
import {
  buildNewUserSubscriptionFields,
} from "../utils/subscriptionDefaults";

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

      const usernameValidation =
        validateUsername(
          username
        );

      if (
        !usernameValidation.valid
      ) {
        setError(
          usernameValidation.error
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
            username:
              usernameValidation.trimmed,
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

            ...buildNewUserSubscriptionFields(),

            // Stats
            championships: 0,

            lifetimePoints: 0,

            top10Finishes: 0,

            badges: [],

            officialLeaguePicksConfirmed: false,
            hasCompletedOfficialPicks: false,
            officialLeagueCompleted: false,
            officialLeagueJoined: false,
            officialLeaguePickDate: null,

            createdAt:
              serverTimestamp()
          }
        );

        const destination =
          await resolvePostAuthDestination(
            {
              uid: userCredential
                .user.uid,
              email,
            }
          );

        navigate(destination);
      } catch (err) {
        console.error(err);

        setError(
          err.message
        );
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
          Create Account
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
            maxLength={20}
          />

          <p className="sd-text sd-text--sm sd-text--muted">
            {USERNAME_HELPER_TEXT}
          </p>
          <p className="sd-text sd-text--sm sd-text--muted">
            {OFFENSIVE_LANGUAGE_MESSAGE}
          </p>

          <input
            type="text"
            placeholder="City"
            value={city}
            onChange={(e) =>
              setCity(
                e.target.value
              )
            }
          />

          <select
            value={state}
            onChange={(e) =>
              setState(
                e.target.value
              )
            }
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

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) =>
              setEmail(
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
          />

          <button
            type="submit"
          >
            Create Account
          </button>
        </form>

        <br />

        <p className="sd-text sd-text--muted sd-text--sm">
          Username Rules
          <br />
          6-20 Characters
          <br />
          Letters, Numbers,
          Underscores Only
        </p>
      </div>
    </div>
  );
}