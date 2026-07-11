import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
  setDoc,
  arrayUnion
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import {
  addLeagueActivity,
  getUsernameForUser,
} from "../utils/leagueActivity";

export default function PublicLeagues() {
  const navigate = useNavigate();

  const [leagues, setLeagues] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    loadPublicLeagues();
  }, []);

  const loadPublicLeagues =
    async () => {
      try {
        const snapshot =
          await getDocs(
            query(
              collection(
                db,
                "leagues"
              ),
              where(
                "isPublic",
                "==",
                true
              )
            )
          );

        const publicLeagues =
          snapshot.docs
            .map((leagueDoc) => ({
              id: leagueDoc.id,
              ...leagueDoc.data(),
            }))
            .filter(
              (league) =>
                league.isPublic ===
                true
            );

        publicLeagues.sort(
          (a, b) =>
            a.leagueName.localeCompare(
              b.leagueName
            )
        );

        setLeagues(
          publicLeagues
        );
      } catch (error) {
        console.error(error);
        setMessage(
          error.message
        );
      }

      setLoading(false);
    };

  const joinLeague = async (
    league
  ) => {
    try {
      const memberCount =
        league.members?.length || 0;

      const memberLimit =
        league.memberLimit || 75;

      if (
        memberCount >= memberLimit
      ) {
        setMessage(
          "This league is full."
        );
        return;
      }

      if (
        league.members?.includes(
          auth.currentUser.email
        )
      ) {
        setMessage(
          "You are already a member of this league."
        );
        return;
      }

      await updateDoc(
        doc(
          db,
          "leagues",
          league.id
        ),
        {
          members: arrayUnion(
            auth.currentUser
              .email
          ),
        }
      );

      await setDoc(
        doc(
          db,
          "leagues",
          league.id,
          "members",
          auth.currentUser.uid
        ),
        {
          email:
            auth.currentUser.email,
          totalPoints: 0,
        },
        { merge: true }
      );

      const username =
        await getUsernameForUser(
          auth.currentUser.uid,
          auth.currentUser.email
        );

      await addLeagueActivity(
        league.id,
        "member_joined",
        username,
        "Joined the league"
      );

      setMessage(
        `Successfully joined ${league.leagueName}!`
      );

      setTimeout(() => {
        navigate(
          `/league/${league.id}`
        );
      }, 1000);
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  return (
    <div
      style={{
        maxWidth: "900px",
        margin: "50px auto",
        textAlign: "center",
      }}
    >
      <PageNav />

      <h1>
        🌐 Public Leagues
      </h1>

      <p>
        Browse and join public
        leagues.
      </p>

      {loading && (
        <p>
          Loading public
          leagues...
        </p>
      )}

      {!loading &&
        leagues.length === 0 && (
          <p>
            No public leagues
            available.
          </p>
        )}

      {leagues.map((league) => (
        <div
          key={league.id}
          style={{
            border:
              "1px solid #ccc",
            borderRadius:
              "12px",
            padding: "20px",
            margin:
              "20px auto",
            maxWidth:
              "600px",
            textAlign:
              "left",
          }}
        >
          <h2>
            {league.leagueName}
          </h2>

          <p>
            <strong>
              Owner:
            </strong>{" "}
            {league.owner}
          </p>

          <p>
            <strong>
              Member Count:
            </strong>{" "}
            {league.members
              ?.length || 0}
            /
            {league.memberLimit ===
            999999
              ? "Unlimited"
              : league.memberLimit}
          </p>

          <button
            onClick={() =>
              joinLeague(league)
            }
            style={{
              padding:
                "12px 24px",
              cursor:
                "pointer",
            }}
          >
            Join
          </button>
        </div>
      ))}

      <br />

      <h3>{message}</h3>
    </div>
  );
}
