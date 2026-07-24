import React, { useMemo, useState } from "react";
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
import {
  getUserFacingError,
} from "../utils/userFacingError";
import {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
} from "../utils/subscriptionAnalytics";
import {
  buildCoreUserProfileFields,
} from "../utils/userProfileFields";
import {
  AGE_CONFIRMATION_LABEL,
  getAgeEligibility,
  getEarliestDateOfBirthInput,
  getLatestEligibleDateOfBirth,
} from "../utils/ageEligibility";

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

  const [dateOfBirth, setDateOfBirth] =
    useState("");

  const [
    ageConfirmed,
    setAgeConfirmed,
  ] = useState(false);

  const [error, setError] =
    useState("");

  const maxDateOfBirth =
    getLatestEligibleDateOfBirth();
  const minDateOfBirth =
    getEarliestDateOfBirthInput();

  const ageEligibility = useMemo(
    () =>
      getAgeEligibility(
        dateOfBirth
      ),
    [dateOfBirth]
  );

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

      if (!dateOfBirth) {
        setError(
          "Date of birth is required."
        );
        return;
      }

      if (
        !ageEligibility.isEligible
      ) {
        setError(
          ageEligibility.message ||
            "You must be at least 18 years old to create an account."
        );
        return;
      }

      if (!ageConfirmed) {
        setError(
          "Please confirm you meet the minimum age requirement."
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
        const normalizedEmail =
          email
            .trim()
            .toLowerCase();

        const usernameLower =
          usernameValidation.trimmed.toLowerCase();

        console.log(
          "[REGISTER] username uniqueness query start",
          {
            collection: "users",
            field: "usernameLower",
            value: usernameLower,
          }
        );

        const usernameQuery =
          query(
            collection(
              db,
              "users"
            ),
            where(
              "usernameLower",
              "==",
              usernameLower
            )
          );

        let usernameSnapshot;

        try {
          usernameSnapshot =
            await getDocs(
              usernameQuery
            );
        } catch (usernameQueryError) {
          console.error(
            "[REGISTER] username uniqueness query failure",
            {
              collection: "users",
              field: "usernameLower",
              value: usernameLower,
              code:
                usernameQueryError?.code ??
                null,
              message:
                usernameQueryError?.message ??
                String(
                  usernameQueryError
                ),
            },
            usernameQueryError
          );
          throw usernameQueryError;
        }

        console.log(
          "[REGISTER] username uniqueness query success",
          {
            snapshotSize:
              usernameSnapshot.size,
            documentIds:
              usernameSnapshot.docs.map(
                (docSnap) =>
                  docSnap.id
              ),
          }
        );

        if (
          !usernameSnapshot.empty
        ) {
          setError(
            "Username already taken."
          );
          return;
        }

        console.log(
          "[REGISTER] createUserWithEmailAndPassword",
          {
            email: normalizedEmail,
            username:
              usernameValidation.trimmed,
            usernameLower,
          }
        );

        const userCredential =
          await createUserWithEmailAndPassword(
            auth,
            normalizedEmail,
            password
          );

        await setDoc(
          doc(
            db,
            "users",
            userCredential.user.uid
          ),
          {
            ...buildCoreUserProfileFields(
              {
                uid: userCredential
                  .user.uid,
                username:
                  usernameValidation.trimmed,
                email:
                  normalizedEmail,
              }
            ),
            city,
            state,
            dateOfBirth,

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

        await trackSubscriptionEvent(
          SUBSCRIPTION_ANALYTICS_EVENTS.ACCOUNT_CREATED,
          userCredential.user
        );

        const destination =
          await resolvePostAuthDestination(
            {
              uid: userCredential
                .user.uid,
              email:
                normalizedEmail,
            }
          );

        navigate(destination);
      } catch (err) {
        console.error(err);

        setError(
          getUserFacingError(err)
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
          <label
            className="sd-label"
            htmlFor="register-username"
          >
            Username
          </label>

          <input
            id="register-username"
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

          <label
            className="sd-label"
            htmlFor="register-city"
          >
            City
          </label>

          <input
            id="register-city"
            type="text"
            placeholder="City"
            value={city}
            onChange={(e) =>
              setCity(
                e.target.value
              )
            }
          />

          <label
            className="sd-label"
            htmlFor="register-state"
          >
            State
          </label>

          <select
            id="register-state"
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

          <label className="sd-auth-field-label">
            Date of Birth
          </label>
          <input
            type="date"
            value={dateOfBirth}
            min={minDateOfBirth}
            max={maxDateOfBirth}
            onChange={(event) => {
              setDateOfBirth(
                event.target.value
              );
              setAgeConfirmed(false);
            }}
            required
          />

          <p
            className={`sd-text sd-text--sm ${
              dateOfBirth &&
              !ageEligibility.isEligible
                ? "sd-text--danger"
                : "sd-text--muted"
            }`}
          >
            {dateOfBirth
              ? ageEligibility.message
              : "You must be at least 18 years old to create an account."}
          </p>

          <label className="sd-auth-checkbox">
            <input
              type="checkbox"
              checked={ageConfirmed}
              disabled={
                !ageEligibility.isEligible
              }
              onChange={(event) =>
                setAgeConfirmed(
                  event.target
                    .checked
                )
              }
            />
            <span>
              {AGE_CONFIRMATION_LABEL}
            </span>
          </label>

          <label
            className="sd-label"
            htmlFor="register-email"
          >
            Email
          </label>

          <input
            id="register-email"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) =>
              setEmail(
                e.target.value
              )
            }
          />

          <label
            className="sd-label"
            htmlFor="register-password"
          >
            Password
          </label>

          <input
            id="register-password"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) =>
              setPassword(
                e.target.value
              )
            }
          />

          <label
            className="sd-label"
            htmlFor="register-confirm-password"
          >
            Confirm Password
          </label>

          <input
            id="register-confirm-password"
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
            disabled={
              !ageEligibility.isEligible ||
              !ageConfirmed
            }
          >
            Create Account
          </button>
        </form>

        <br />

        <p className="sd-text sd-text--muted sd-text--sm">
          Username Rules
          <br />
          4-20 Characters
          <br />
          At Least 1 Number
          <br />
          Letters, Numbers,
          Underscores Only
        </p>
      </div>
    </div>
  );
}