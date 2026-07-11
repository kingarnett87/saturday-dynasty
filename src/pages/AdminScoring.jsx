import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";

import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import { useSystemMode } from "../hooks/useSystemMode";
import {
  importWeekResultsForWeek,
  processLeagueScores,
} from "../utils/adminWeekOperations";

export default function AdminScoring() {
  const [team, setTeam] = useState("");
  const [week, setWeek] = useState("");
  const [points, setPoints] = useState("");
  const [message, setMessage] = useState("");

  const { currentWeek } =
    useSystemMode();

  useEffect(() => {
    if (currentWeek) {
      setWeek(
        String(currentWeek)
      );
    }
  }, [currentWeek]);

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

  const importWeekResults =
    async () => {
      if (!week) {
        setMessage(
          "Please enter a week number to import."
        );
        return;
      }

      const weekNumber =
        Number(week);

      try {
        setMessage(
          "Importing week results..."
        );

        const result =
          await importWeekResultsForWeek(
            weekNumber
          );

        setMessage(
          `Imported ${result.imported} teams. Skipped ${result.skipped} teams.`
        );
      } catch (error) {
        console.error(
          "importWeekResults error:",
          error
        );
        setMessage(error.message);
      }
    };

  const resetBetaScores =
    async () => {
      const confirmation =
        window.prompt(
          "Type RESET to continue."
        );

      if (confirmation !== "RESET") {
        setMessage("Beta reset cancelled.");
        return;
      }

      try {
        setMessage(
          "Resetting beta scores..."
        );

        const teamScoresSnapshot =
          await getDocs(
            collection(
              db,
              "teamScores"
            )
          );

        for (const scoreDoc of teamScoresSnapshot.docs) {
          await deleteDoc(
            scoreDoc.ref
          );
        }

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

        const leaguesSnapshot =
          await getDocs(
            collection(db, "leagues")
          );

        let membersReset = 0;

        for (const league of leaguesSnapshot.docs) {
          const membersSnapshot =
            await getDocs(
              collection(
                db,
                "leagues",
                league.id,
                "members"
              )
            );

          for (const member of membersSnapshot.docs) {
            await updateDoc(
              member.ref,
              {
                totalPoints: 0,
              }
            );

            membersReset += 1;
          }
        }

        setMessage(
          `Beta scores reset successfully.\n\nTeam Scores Deleted: ${teamScoresSnapshot.docs.length}\nWeekly Scores Deleted: ${weeklyScoresSnapshot.docs.length}\nMembers Reset: ${membersReset}`
        );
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

      const weekNumber =
        Number(week) ||
        Number(currentWeek) ||
        1;

      const result =
        await processLeagueScores({
          processedWeek: weekNumber,
        });

      setMessage(
        `Scores Processed Successfully!\n\nProcessed Members: ${result.processedMembers}\nWeekly Scores Created: ${result.weeklyScoresCreated}\nLeagues Processed: ${result.leaguesProcessed}`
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
          importWeekResults
        }
        style={{
          padding:
            "10px 20px",
          marginRight: "10px",
          cursor: "pointer",
        }}
      >
        Import Week Results
      </button>

      <br />
      <br />

      <button
        onClick={
          resetBetaScores
        }
        style={{
          padding:
            "10px 20px",
          cursor: "pointer",
        }}
      >
        🗑 Reset Beta Scores
      </button>

      <br />
      <br />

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

      <h3
        style={{
          whiteSpace: "pre-line",
        }}
      >
        {message}
      </h3>
    </div>
  );
}
