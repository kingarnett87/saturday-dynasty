import { useState } from "react";
import { useParams } from "react-router-dom";
import {
  doc,
  setDoc,
  serverTimestamp
} from "firebase/firestore";

import { auth, db } from "../firebase";

import PageNav from "../components/PageNav";
import SeasonCountdown from "../components/SeasonCountdown";

import {
  SEC,
  BIGTEN,
  ACC,
  BIG12,
  G5
} from "../data/teams";

export default function TeamSelection() {
  const { leagueId } = useParams();

  const [secTeam, setSecTeam] =
    useState("");

  const [bigTenTeam, setBigTenTeam] =
    useState("");

  const [accTeam, setAccTeam] =
    useState("");

  const [big12Team, setBig12Team] =
    useState("");

  const [g5Team, setG5Team] =
    useState("");

  const [armyScore, setArmyScore] =
    useState("");

  const [navyScore, setNavyScore] =
    useState("");

  const [message, setMessage] =
    useState("");

  const saveTeams = async () => {
    if (
      !secTeam ||
      !bigTenTeam ||
      !accTeam ||
      !big12Team ||
      !g5Team
    ) {
      setMessage(
        "Please select all 5 teams."
      );
      return;
    }

    if (
      armyScore === "" ||
      navyScore === ""
    ) {
      setMessage(
        "Please enter Army and Navy scores."
      );
      return;
    }

    const confirmSave =
      window.confirm(
        "Are you sure you want to save your selections? Team selections will lock once the season begins."
      );

    if (!confirmSave) return;

    try {
      await setDoc(
        doc(
          db,
          "leagues",
          leagueId,
          "members",
          auth.currentUser.uid
        ),
        {
          email:
            auth.currentUser.email,

          secTeam,
          bigTenTeam,
          accTeam,
          big12Team,
          g5Team,

          armyScore:
            Number(armyScore),

          navyScore:
            Number(navyScore),

          predictionTimestamp:
            serverTimestamp(),

          totalPoints: 0,

          teamsLocked: false
        }
      );

      setMessage(
        "✅ Teams Saved Successfully!"
      );
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  return (
    <div
      style={{
        maxWidth: "800px",
        margin: "40px auto",
        textAlign: "center"
      }}
    >
      <PageNav />

      <SeasonCountdown />

      <h1>
        🏈 Saturday Dynasty
      </h1>

      <h2>
        Select Your Dynasty Teams
      </h2>

      <div
        style={{
          background: "#f5f5f5",
          padding: "20px",
          borderRadius: "12px",
          marginBottom: "25px"
        }}
      >
        <h3>
          ⚠️ Selection Rules
        </h3>

        <p>
          Pick 1 SEC Team
        </p>

        <p>
          Pick 1 Big Ten Team
        </p>

        <p>
          Pick 1 ACC Team
        </p>

        <p>
          Pick 1 Big 12 Team
        </p>

        <p>
          Pick 1 Group of 5 Team
        </p>

        <p>
          Army vs Navy score prediction
          serves as the season
          tiebreaker.
        </p>

        <p
          style={{
            color: "red",
            fontWeight: "bold"
          }}
        >
          Team selections lock at
          kickoff of the 2026 season.
        </p>
      </div>

      <h3>SEC Team</h3>

      <select
        value={secTeam}
        onChange={(e) =>
          setSecTeam(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px"
        }}
      >
        <option value="">
          Select SEC Team
        </option>

        {SEC.map((team) => (
          <option
            key={team}
            value={team}
          >
            {team}
          </option>
        ))}
      </select>

      <br />
      <br />

      <h3>Big Ten Team</h3>

      <select
        value={bigTenTeam}
        onChange={(e) =>
          setBigTenTeam(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px"
        }}
      >
        <option value="">
          Select Big Ten Team
        </option>

        {BIGTEN.map((team) => (
          <option
            key={team}
            value={team}
          >
            {team}
          </option>
        ))}
      </select>

      <br />
      <br />

      <h3>ACC Team</h3>

      <select
        value={accTeam}
        onChange={(e) =>
          setAccTeam(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px"
        }}
      >
        <option value="">
          Select ACC Team
        </option>

        {ACC.map((team) => (
          <option
            key={team}
            value={team}
          >
            {team}
          </option>
        ))}
      </select>

      <br />
      <br />

      <h3>Big 12 Team</h3>

      <select
        value={big12Team}
        onChange={(e) =>
          setBig12Team(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px"
        }}
      >
        <option value="">
          Select Big 12 Team
        </option>

        {BIG12.map((team) => (
          <option
            key={team}
            value={team}
          >
            {team}
          </option>
        ))}
      </select>

      <br />
      <br />

      <h3>Group of 5 Team</h3>

      <select
        value={g5Team}
        onChange={(e) =>
          setG5Team(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px"
        }}
      >
        <option value="">
          Select Group of 5 Team
        </option>

        {G5.map((team) => (
          <option
            key={team}
            value={team}
          >
            {team}
          </option>
        ))}
      </select>

      <br />
      <br />

      <hr />

      <h2>
        🏈 Army vs Navy Tiebreaker
      </h2>

      <p>
        Predict the final score.
      </p>

      <input
        type="number"
        placeholder="Army Score"
        value={armyScore}
        onChange={(e) =>
          setArmyScore(
            e.target.value
          )
        }
        style={{
          width: "200px",
          padding: "10px"
        }}
      />

      <br />
      <br />

      <input
        type="number"
        placeholder="Navy Score"
        value={navyScore}
        onChange={(e) =>
          setNavyScore(
            e.target.value
          )
        }
        style={{
          width: "200px",
          padding: "10px"
        }}
      />

      <br />
      <br />

      <button
        onClick={saveTeams}
        style={{
          padding: "12px 30px",
          cursor: "pointer"
        }}
      >
        💾 Save My Dynasty
      </button>

      <br />
      <br />

      <h3>{message}</h3>
    </div>
  );
}