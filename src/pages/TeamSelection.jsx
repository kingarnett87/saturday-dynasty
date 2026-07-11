import {
  useEffect,
  useState
} from "react";
import { useParams, Navigate } from "react-router-dom";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "firebase/firestore";

import { auth, db } from "../firebase";

import PageNav from "../components/PageNav";
import SeasonCountdown from "../components/SeasonCountdown";
import RosterLockStatus from "../components/RosterLockStatus";
import { useSystemMode } from "../hooks/useSystemMode";

import {
  isRosterEditable,
  isArmyNavyEditable,
  getArmyNavyStatusMessage,
} from "../utils/rosterWindows";
import { isAdminUser } from "../utils/planPermissions";
import {
  addLeagueActivity,
  getUsernameForUser,
} from "../utils/leagueActivity";
import {
  isSeasonLongLeague,
  hasCompleteTeamPicks,
} from "../utils/leagueTypes";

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

  const [loading, setLoading] =
    useState(true);

  const [redirectTo, setRedirectTo] =
    useState(null);

  const [league, setLeague] =
    useState(null);

  const {
    mode,
    isBetaMode,
    armyNavyLocked:
      armyNavyLockedSetting,
    loading: settingsLoading,
  } = useSystemMode();

  useEffect(() => {
    checkAccess();
  }, [leagueId]);

  const checkAccess = async () => {
    try {
      const leagueSnap = await getDoc(
        doc(
          db,
          "leagues",
          leagueId
        )
      );

      if (leagueSnap.exists()) {
        const leagueData = {
          id: leagueSnap.id,
          ...leagueSnap.data(),
        };

        setLeague(leagueData);

        const isAdmin =
          isAdminUser(
            auth.currentUser
          );
        const isMember =
          leagueData.members?.includes(
            auth.currentUser?.email
          );

        if (
          isAdmin &&
          !isMember
        ) {
          setRedirectTo(
            `/admin/league/${leagueId}`
          );
          setLoading(false);
          return;
        }
      }

      await loadMemberData();
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  const loadMemberData = async () => {
    try {
      const memberDoc = await getDoc(
        doc(
          db,
          "leagues",
          leagueId,
          "members",
          auth.currentUser.uid
        )
      );

      if (memberDoc.exists()) {
        const data =
          memberDoc.data();

        setSecTeam(
          data.secTeam || ""
        );
        setBigTenTeam(
          data.bigTenTeam || ""
        );
        setAccTeam(
          data.accTeam || ""
        );
        setBig12Team(
          data.big12Team || ""
        );
        setG5Team(
          data.g5Team || ""
        );

        if (
          data.armyScore != null
        ) {
          setArmyScore(
            String(
              data.armyScore
            )
          );
        }

        if (
          data.navyScore != null
        ) {
          setNavyScore(
            String(
              data.navyScore
            )
          );
        }
      }
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }

    setLoading(false);
  };

  const saveTeams = async () => {
    const isSeasonLong =
      isSeasonLongLeague(league);

    const seasonLongPicksLocked =
      isSeasonLong &&
      hasCompleteTeamPicks({
        secTeam,
        bigTenTeam,
        accTeam,
        big12Team,
        g5Team,
      });

    if (seasonLongPicksLocked) {
      return;
    }

    const rosterOpen =
      isRosterEditable(mode);
    const tiebreakerLocked =
      !isArmyNavyEditable(
        mode,
        new Date(),
        armyNavyLockedSetting
      );

    if (!rosterOpen) {
      setMessage(
        "Roster changes are locked outside the weekly window."
      );
      return;
    }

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
      !tiebreakerLocked &&
      (armyScore === "" ||
        navyScore === "")
    ) {
      setMessage(
        "Please enter Army and Navy scores."
      );
      return;
    }

    const confirmSave =
      window.confirm(
        tiebreakerLocked
          ? "Save your weekly team changes?"
          : "Are you sure you want to save your selections?"
      );

    if (!confirmSave) return;

    try {
      const payload = {
        email:
          auth.currentUser.email,
        secTeam,
        bigTenTeam,
        accTeam,
        big12Team,
        g5Team,
        teamsLocked: false,
      };

      if (!tiebreakerLocked) {
        payload.armyScore =
          Number(armyScore);
        payload.navyScore =
          Number(navyScore);
        payload.predictionTimestamp =
          serverTimestamp();
      }

      await setDoc(
        doc(
          db,
          "leagues",
          leagueId,
          "members",
          auth.currentUser.uid
        ),
        payload,
        { merge: true }
      );

      const username =
        await getUsernameForUser(
          auth.currentUser.uid,
          auth.currentUser.email
        );

      await addLeagueActivity(
        leagueId,
        "pick_update",
        username,
        "Updated team selections"
      );

      if (!tiebreakerLocked) {
        await addLeagueActivity(
          leagueId,
          "army_navy_updated",
          username,
          "Updated Army/Navy prediction"
        );
      }

      setMessage(
        "✅ Teams Saved Successfully!"
      );
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  const rosterOpen =
    isRosterEditable(mode);
  const tiebreakerLocked =
    !isArmyNavyEditable(
      mode,
      new Date(),
      armyNavyLockedSetting
    );
  const armyNavyStatus =
    getArmyNavyStatusMessage(
      mode,
      new Date(),
      armyNavyLockedSetting
    );

  const isSeasonLong =
    isSeasonLongLeague(league);

  const seasonLongPicksLocked =
    isSeasonLong &&
    hasCompleteTeamPicks({
      secTeam,
      bigTenTeam,
      accTeam,
      big12Team,
      g5Team,
    });

  const teamsEditable =
    rosterOpen &&
    !seasonLongPicksLocked;
  const tiebreakerEditable =
    rosterOpen &&
    !tiebreakerLocked;

  const showSaveButton =
    teamsEditable;

  if (redirectTo) {
    return (
      <Navigate
        to={redirectTo}
        replace
      />
    );
  }

  if (loading || settingsLoading) {
    return (
      <div
        style={{
          maxWidth: "800px",
          margin: "40px auto",
          textAlign: "center",
        }}
      >
        <PageNav />
        <p>Loading picks...</p>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: "800px",
        margin: "40px auto",
        textAlign: "center",
      }}
    >
      <PageNav />

      <SeasonCountdown />

      <RosterLockStatus />

      {seasonLongPicksLocked && (
        <div
          style={{
            background: "#fff3e0",
            border:
              "1px solid #ffb74d",
            borderRadius: "12px",
            padding: "14px",
            marginBottom: "20px",
            fontWeight: "bold",
          }}
        >
          🔒 Season-Long League
          Picks Locked
        </div>
      )}

      {isBetaMode && (
        <div
          style={{
            background: "#fff8e1",
            border:
              "1px solid #f0c040",
            borderRadius: "12px",
            padding: "12px",
            marginBottom: "20px",
          }}
        >
          <strong>
            Beta Mode
          </strong>
          {" — "}
          Team picks and Army/Navy
          tiebreaker are always
          editable.
        </div>
      )}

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
          marginBottom: "25px",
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
          Weekly team changes are
          allowed Sunday 3:00 AM ET
          through Tuesday 9:00 PM ET.
        </p>

        <p>
          Army vs Navy score
          prediction serves as the
          season tiebreaker and locks
          at season kickoff.
        </p>
      </div>

      <h3>SEC Team</h3>

      <select
        value={secTeam}
        disabled={
          !teamsEditable
        }
        onChange={(e) =>
          setSecTeam(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px",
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
        disabled={
          !teamsEditable
        }
        onChange={(e) =>
          setBigTenTeam(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px",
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
        disabled={
          !teamsEditable
        }
        onChange={(e) =>
          setAccTeam(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px",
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
        disabled={
          !teamsEditable
        }
        onChange={(e) =>
          setBig12Team(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px",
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
        disabled={
          !teamsEditable
        }
        onChange={(e) =>
          setG5Team(
            e.target.value
          )
        }
        style={{
          width: "300px",
          padding: "10px",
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

      <p
        style={{
          margin: "0 0 16px",
          fontWeight: "bold",
          color: armyNavyStatus.editable
            ? "green"
            : "crimson",
        }}
      >
        {armyNavyStatus.message}
      </p>

      <input
        type="number"
        placeholder="Army Score"
        value={armyScore}
        disabled={
          !tiebreakerEditable
        }
        onChange={(e) =>
          setArmyScore(
            e.target.value
          )
        }
        style={{
          width: "200px",
          padding: "10px",
        }}
      />

      <br />
      <br />

      <input
        type="number"
        placeholder="Navy Score"
        value={navyScore}
        disabled={
          !tiebreakerEditable
        }
        onChange={(e) =>
          setNavyScore(
            e.target.value
          )
        }
        style={{
          width: "200px",
          padding: "10px",
        }}
      />

      <br />
      <br />

      {showSaveButton && (
        <button
          onClick={saveTeams}
          style={{
            padding:
              "12px 30px",
            cursor: "pointer",
          }}
        >
          💾 Save My Dynasty
        </button>
      )}

      {!teamsEditable && (
        <p
          style={{
            color: "#666",
            fontWeight: "bold",
          }}
        >
          Picks are read-only until
          the roster window opens.
        </p>
      )}

      <br />
      <br />

      <h3>{message}</h3>
    </div>
  );
}
