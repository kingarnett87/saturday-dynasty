import { useState } from "react";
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

export default function JoinLeague() {
  const [leagueCode, setLeagueCode] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [league, setLeague] =
    useState(null);

  const navigate = useNavigate();

  const findLeague = async (e) => {
    e.preventDefault();

    try {
      const q = query(
        collection(db, "leagues"),
        where(
          "leagueCode",
          "==",
          leagueCode.toUpperCase()
        )
      );

      const snapshot =
        await getDocs(q);

      if (snapshot.empty) {
        setMessage(
          "League not found."
        );
        setLeague(null);
        return;
      }

      const leagueDoc =
        snapshot.docs[0];

      setLeague({
        id: leagueDoc.id,
        ...leagueDoc.data(),
      });

      setMessage("");
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  const joinLeague = async () => {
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
            auth.currentUser.email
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

      setMessage(
        "Successfully joined league!"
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
        maxWidth: "700px",
        margin: "50px auto",
        textAlign: "center",
      }}
    >
      <PageNav />

      <h1>
        🤝 Join League
      </h1>

      <form onSubmit={findLeague}>
        <input
          type="text"
          placeholder="Enter League Code"
          value={leagueCode}
          onChange={(e) =>
            setLeagueCode(
              e.target.value
            )
          }
          required
          style={{
            width: "300px",
            padding: "10px",
          }}
        />

        <br />
        <br />

        <button type="submit">
          Find League
        </button>
      </form>

      <br />

      {league && (
        <div
          style={{
            border:
              "1px solid #ccc",
            borderRadius:
              "12px",
            padding: "20px",
            marginTop: "20px",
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
              League Type:
            </strong>{" "}
            {league.leagueType ||
              "Free"}
          </p>

          {league.leagueType ===
            "Paid" && (
            <p>
              <strong>
                Entry Fee:
              </strong>{" "}
              $
              {league.entryFee}
            </p>
          )}

          <p>
            <strong>
              Members:
            </strong>{" "}
            {league.members
              ?.length || 0}
            /
            {league.memberLimit ===
            999999
              ? "Unlimited"
              : league.memberLimit}
          </p>

          <br />

          {league.leagueType ===
            "Paid" && (
            <div
              style={{
                background:
                  "#fff3cd",
                padding: "15px",
                borderRadius:
                  "8px",
                marginBottom:
                  "15px",
              }}
            >
              <strong>
                Paid League
              </strong>

              <p>
                Entry Fee: $
                {league.entryFee}
              </p>

              <p>
                Prize Pool
                distribution is
                determined by
                the League Owner.
              </p>
            </div>
          )}

          <button
            onClick={joinLeague}
            style={{
              padding:
                "12px 24px",
              cursor:
                "pointer",
            }}
          >
            Join League
          </button>
        </div>
      )}

      <br />

      <h3>{message}</h3>
    </div>
  );
}