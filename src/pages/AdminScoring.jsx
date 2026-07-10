import { useState } from "react";
import { Navigate } from "react-router-dom";

import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";

export default function AdminScoring() {
  const [team, setTeam] = useState("");
  const [week, setWeek] = useState("");
  const [points, setPoints] = useState("");
  const [message, setMessage] = useState("");

  if (
    auth.currentUser?.email !==
    "kingarnett87@gmail.com"
  ) {
    return <Navigate to="/dashboard" />;
  }

  const saveScore = async () => {
    if (!team || !week || !points) {
      setMessage(
        "Please fill out all fields"
      );
      return;
    }

    try {
      await addDoc(
        collection(db, "teamScores"),
        {
          team,
          week: Number(week),
          points: Number(points),
        }
      );

      setMessage("Score Saved");

      setTeam("");
      setWeek("");
      setPoints("");
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  const processScores = async () => {
    try {
      setMessage(
        "Processing Scores..."
      );

      const leaguesSnapshot =
        await getDocs(
          collection(db, "leagues")
        );

      const scoreSnapshot =
        await getDocs(
          collection(db, "teamScores")
        );

      const scores =
        scoreSnapshot.docs.map(
          (doc) => doc.data()
        );

      const weeklyScoresSnapshot =
        await getDocs(
          collection(
            db,
            "weeklyScores"
          )
        );

      for (const weeklyScoreDoc of weeklyScoresSnapshot.docs) {
        await deleteDoc(
          weeklyScoreDoc.ref
        );
      }

      for (const league of leaguesSnapshot.docs) {
        const leagueId = league.id;

        const membersSnapshot =
          await getDocs(
            collection(
              db,
              "leagues",
              leagueId,
              "members"
            )
          );

        for (const member of membersSnapshot.docs) {
          const memberData =
            member.data();

          let totalPoints = 0;

          const teams = [
            memberData.secTeam,
            memberData.bigTenTeam,
            memberData.accTeam,
            memberData.big12Team,
            memberData.g5Team,
          ];

          for (const score of scores) {
            if (
              teams.includes(
                score.team
              )
            ) {
              totalPoints +=
                Number(
                  score.points
                ) || 0;

              await addDoc(
                collection(
                  db,
                  "weeklyScores"
                ),
                {
                  userId:
                    member.id,
                  leagueId,
                  week: score.week,
                  team: score.team,
                  points:
                    score.points,
                }
              );
            }
          }

          await updateDoc(
            doc(
              db,
              "leagues",
              leagueId,
              "members",
              member.id
            ),
            {
              totalPoints,
            }
          );
        }
      }

      setMessage(
        "Scores Processed Successfully!"
      );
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
        🏈 Admin Scoring
      </h1>

      <p>
        Add weekly scores and
        process standings.
      </p>

      <br />

      <input
        type="text"
        placeholder="Team Name"
        value={team}
        onChange={(e) =>
          setTeam(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px",
        }}
      />

      <br />
      <br />

      <input
        type="number"
        placeholder="Week Number"
        value={week}
        onChange={(e) =>
          setWeek(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px",
        }}
      />

      <br />
      <br />

      <input
        type="number"
        placeholder="Points"
        value={points}
        onChange={(e) =>
          setPoints(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px",
        }}
      />

      <br />
      <br />

      <button
        onClick={saveScore}
        style={{
          padding:
            "10px 20px",
          marginRight: "10px",
          cursor: "pointer",
        }}
      >
        Save Score
      </button>

      <button
        onClick={
          processScores
        }
        style={{
          padding:
            "10px 20px",
          cursor: "pointer",
        }}
      >
        ⚡ Process Scores
      </button>

      <br />
      <br />

      <h3>{message}</h3>
    </div>
  );
}