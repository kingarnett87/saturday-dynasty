import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import {
  collection,
  getDocs,
  doc,
  getDoc
} from "firebase/firestore";

import { auth, db } from "../firebase";
import { useNavigate } from "react-router-dom";

import SeasonCountdown from "../components/SeasonCountdown";

import {
  canCreateLeague
} from "../utils/planPermissions";

export default function Dashboard() {
  const navigate = useNavigate();

  const [leagues, setLeagues] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [userData, setUserData] =
    useState(null);

  useEffect(() => {
    loadUser();
    loadLeagues();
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
        setUserData(
          userDoc.data()
        );
      }
    } catch (error) {
      console.error(error);
    }
  };

  const loadLeagues = async () => {
    try {
      const snapshot = await getDocs(
        collection(db, "leagues")
      );

      const currentEmail =
        auth.currentUser?.email;

      const userLeagues =
        snapshot.docs
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
          .filter((league) =>
            league.members?.includes(
              currentEmail
            )
          );

      setLeagues(userLeagues);
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  const logout = async () => {
    try {
      await signOut(auth);

      navigate("/", { replace: true });
    } catch (error) {
      console.error(error);
    }
  };

  const isAdmin =
    auth.currentUser?.email ===
    "kingarnett87@gmail.com";

  const user = {
    ...userData,
    email:
      auth.currentUser?.email,
  };

  const canCreate =
    canCreateLeague(user);

  const isLeagueOwner =
    userData?.isLeagueOwner ||
    userData?.ownerStatus ===
      "Approved" ||
    false;

  return (
    <div
      style={{
        maxWidth: "1100px",
        margin: "40px auto",
        textAlign: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent:
            "space-between",
          alignItems: "center",
          marginBottom: "30px",
        }}
      >
        <h1>
          🏈 Saturday Dynasty
        </h1>

        <button
          onClick={logout}
          style={{
            padding:
              "10px 20px",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </div>

      <p>
        Logged in as:
        <br />
        <strong>
          {
            auth.currentUser
              ?.email
          }
        </strong>
      </p>

      <SeasonCountdown />

      <div
        style={{
          background: "#f5f5f5",
          padding: "15px",
          borderRadius: "10px",
          marginBottom: "20px",
        }}
      >
        <h3>
          🏆 2026 Season Information
        </h3>

        <p>
          Season Opens:
          <strong>
            {" "}
            August 29, 2026
          </strong>
        </p>

        <p>
          Select 5 Teams:
          SEC • Big Ten • ACC •
          Big 12 • Group of 5
        </p>

        <p>
          Army vs Navy Score
          Prediction serves as
          the season tiebreaker.
        </p>
      </div>

      {isLeagueOwner && (
        <p>
          👑 Approved League
          Owner
        </p>
      )}

      <br />

      <div
        style={{
          display: "flex",
          justifyContent:
            "center",
          gap: "15px",
          flexWrap: "wrap",
        }}
      >
        {!isLeagueOwner &&
          !isAdmin && (
            <button
              onClick={() =>
                navigate(
                  "/owner-application"
                )
              }
              style={{
                padding:
                  "12px 24px",
              }}
            >
              👑 Apply To Become
              League Owner
            </button>
          )}

        {(canCreate ||
          isAdmin) && (
          <button
            onClick={() =>
              navigate(
                "/create-league"
              )
            }
            style={{
              padding:
                "12px 24px",
            }}
          >
            ➕ Create League
          </button>
        )}

        <button
          onClick={() =>
            navigate(
              "/join-league"
            )
          }
          style={{
            padding:
              "12px 24px",
          }}
        >
          🤝 Join League
        </button>

        <button
          onClick={() =>
            navigate(
              "/history"
            )
          }
          style={{
            padding:
              "12px 24px",
          }}
        >
          📈 My History
        </button>

        {isAdmin && (
          <>
            <button
              onClick={() =>
                navigate(
                  "/admin-scoring"
                )
              }
              style={{
                padding:
                  "12px 24px",
              }}
            >
              📊 Admin Scoring
            </button>

            <button
              onClick={() =>
                navigate(
                  "/admin-dashboard"
                )
              }
              style={{
                padding:
                  "12px 24px",
              }}
            >
              👑 Admin Dashboard
            </button>
          </>
        )}
      </div>

      <hr
        style={{
          margin: "30px 0",
        }}
      />

      <h2>
        My Leagues (
        {leagues.length})
      </h2>

      {loading && (
        <p>
          Loading Leagues...
        </p>
      )}

      {!loading &&
        leagues.length ===
          0 && (
          <div>
            <p>
              You have not joined
              any leagues yet.
            </p>

            <p>
              Join a league with a
              league code.
            </p>
          </div>
        )}

      {leagues.map(
        (league) => (
          <div
            key={league.id}
            onClick={() =>
              navigate(
                `/league/${league.id}`
              )
            }
            style={{
              border:
                "1px solid #ccc",
              borderRadius:
                "12px",
              padding:
                "20px",
              margin:
                "20px auto",
              maxWidth:
                "600px",
              cursor:
                "pointer",
            }}
          >
            <h3>
              {
                league.leagueName
              }
            </h3>

            <p>
              <strong>
                League Code:
              </strong>{" "}
              {
                league.leagueCode
              }
            </p>

            <p>
              <strong>
                Owner:
              </strong>{" "}
              {
                league.owner
              }
            </p>

            <p>
              Members:{" "}
              {league
                .members
                ?.length || 0}
            </p>

            <p>
              Click to open
              league →
            </p>
          </div>
        )
      )}
    </div>
  );
}