import { useEffect, useState } from "react";

import {
  doc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where
} from "firebase/firestore";

import {
  sendEmailVerification
} from "firebase/auth";

import { auth, db } from "../firebase";

import PageNav from "../components/PageNav";

import {
  getPlanLimits
} from "../utils/planPermissions";

export default function Profile() {
  const [userData, setUserData] =
    useState(null);

  const [message, setMessage] =
    useState("");

  const [username, setUsername] =
    useState("");

  const [city, setCity] =
    useState("");

  const [state, setState] =
    useState("");

  const [leagueCount, setLeagueCount] =
    useState(0);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userDoc = await getDoc(
        doc(
          db,
          "users",
          auth.currentUser.uid
        )
      );

      if (userDoc.exists()) {
        const data =
          userDoc.data();

        setUserData(data);

        setUsername(
          data.username || ""
        );

        setCity(
          data.city || ""
        );

        setState(
          data.state || ""
        );

        const leagueQuery =
          query(
            collection(
              db,
              "leagues"
            ),
            where(
              "owner",
              "==",
              auth.currentUser.email
            )
          );

        const leagueSnapshot =
          await getDocs(
            leagueQuery
          );

        setLeagueCount(
          leagueSnapshot.size
        );
      }
    } catch (error) {
      console.error(error);
    }
  };

  const resendVerification =
    async () => {
      try {
        await sendEmailVerification(
          auth.currentUser
        );

        setMessage(
          "Verification email sent."
        );
      } catch (error) {
        console.error(error);

        setMessage(
          error.message
        );
      }
    };

  const saveProfile =
    async () => {
      try {
        await updateDoc(
          doc(
            db,
            "users",
            auth.currentUser.uid
          ),
          {
            username,
            city,
            state
          }
        );

        setMessage(
          "Profile Updated Successfully"
        );

        loadUser();
      } catch (error) {
        console.error(error);

        setMessage(
          error.message
        );
      }
    };

  if (!userData) {
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "50px"
        }}
      >
        Loading Profile...
      </div>
    );
  }

  const planLimits =
    getPlanLimits(
      userData.ownerPlan
    );

  const maxLeaguesDisplay =
    planLimits.maxLeagues === 999999
      ? "Unlimited"
      : planLimits.maxLeagues;

  const maxMembersDisplay =
    planLimits.maxMembers === 999999
      ? "Unlimited"
      : planLimits.maxMembers;

  return (
    <div
      style={{
        maxWidth: "900px",
        margin: "40px auto",
        textAlign: "center"
      }}
    >
      <PageNav />

      <h1>
        👤 My Profile
      </h1>

      <div
        style={{
          border:
            "1px solid #ccc",
          borderRadius:
            "12px",
          padding: "20px",
          marginBottom:
            "20px"
        }}
      >
        <h2>
          Account Information
        </h2>

        <p>
          Username
        </p>

        <input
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

        <br />
        <br />

        <p>
          <strong>
            Email:
          </strong>{" "}
          {userData.email}
        </p>

        <p>
          City
        </p>

        <input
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

        <br />
        <br />

        <p>
          State
        </p>

        <input
          value={state}
          onChange={(e) =>
            setState(
              e.target.value
            )
          }
          style={{
            width: "300px",
            padding: "10px"
          }}
        />

        <br />
        <br />

        <button
          onClick={
            saveProfile
          }
        >
          Save Changes
        </button>

        <br />
        <br />

        <p>
          <strong>
            Member Since:
          </strong>{" "}
          {userData.createdAt
            ?.toDate()
            ?.toLocaleDateString() ||
            "N/A"}
        </p>
      </div>

      <div
        style={{
          border:
            "1px solid #ccc",
          borderRadius:
            "12px",
          padding: "20px",
          marginBottom:
            "20px"
        }}
      >
        <h2>
          Verification Status
        </h2>

        {auth.currentUser
          ?.emailVerified ? (
          <p
            style={{
              color:
                "green",
              fontWeight:
                "bold"
            }}
          >
            ✅ Email Verified
          </p>
        ) : (
          <>
            <p
              style={{
                color: "red",
                fontWeight:
                  "bold"
              }}
            >
              ❌ Email Not Verified
            </p>

            <button
              onClick={
                resendVerification
              }
            >
              Resend
              Verification
            </button>
          </>
        )}
      </div>

      <div
        style={{
          border:
            "1px solid #ccc",
          borderRadius:
            "12px",
          padding: "20px",
          marginBottom:
            "20px"
        }}
      >
        <h2>
          League Owner Status
        </h2>

        <p>
          <strong>
            Status:
          </strong>{" "}
          {userData.ownerStatus ||
            "None"}
        </p>

        <p>
          <strong>
            Plan:
          </strong>{" "}
          {userData.ownerPlan ||
            "None"}
        </p>

        <p>
          <strong>
            Max Leagues:
          </strong>{" "}
          {maxLeaguesDisplay}
        </p>

        <p>
          <strong>
            Max Members Per League:
          </strong>{" "}
          {maxMembersDisplay}
        </p>

        <p>
          <strong>
            Leagues Created:
          </strong>{" "}
          {leagueCount}
        </p>
      </div>

      <div
        style={{
          border:
            "1px solid #ccc",
          borderRadius:
            "12px",
          padding: "20px"
        }}
      >
        <h2>
          Career Stats
        </h2>

        <p>
          🚧 Coming Soon
        </p>

        <p>
          Championships
        </p>

        <p>
          Lifetime Points
        </p>

        <p>
          Top 10 Finishes
        </p>

        <p>
          Achievement Badges
        </p>

        <hr />

        <button disabled>
          Change Password
          (Coming Soon)
        </button>

        <br />
        <br />

        <button disabled>
          Delete Account
          (Coming Soon)
        </button>
      </div>

      <br />

      <h3>
        {message}
      </h3>
    </div>
  );
}