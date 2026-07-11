import {
  useEffect,
  useState
} from "react";

import {
  doc,
  onSnapshot
} from "firebase/firestore";

import { db } from "../firebase";

function RecordRow({
  label,
  value,
}) {
  if (!value) {
    return null;
  }

  return (
    <div
      style={{
        borderTop:
          "1px solid #eee",
        paddingTop: "12px",
        marginTop: "12px",
        textAlign: "left",
      }}
    >
      <p
        style={{
          margin: "0 0 6px",
          fontSize: "0.85rem",
          color: "#666",
          textTransform:
            "uppercase",
          letterSpacing:
            "0.04em",
        }}
      >
        {label}
      </p>

      <p
        style={{
          margin: 0,
          fontWeight: "bold",
        }}
      >
        {value}
      </p>
    </div>
  );
}

export default function LeagueRecords({
  leagueId
}) {
  const [records, setRecords] =
    useState(null);

  useEffect(() => {
    const recordsRef = doc(
      db,
      "leagues",
      leagueId,
      "records",
      "allTime"
    );

    const unsubscribe =
      onSnapshot(
        recordsRef,
        (snapshot) => {
          if (snapshot.exists()) {
            setRecords(
              snapshot.data()
            );
          } else {
            setRecords(null);
          }
        },
        (error) => {
          console.error(error);
          setRecords(null);
        }
      );

    return () =>
      unsubscribe();
  }, [leagueId]);

  if (!records) {
    return null;
  }

  const hasRecords =
    records.highestWeeklyScore ||
    records.mostTotalPoints ||
    records.mostWeeksInFirst ||
    records.largestRankJump ||
    records.mostWeeklyMVPs;

  if (!hasRecords) {
    return null;
  }

  return (
    <div
      style={{
        border: "1px solid #ccc",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "20px",
        textAlign: "center",
      }}
    >
      <h2
        style={{
          marginTop: 0,
        }}
      >
        📊 League Records
      </h2>

      <RecordRow
        label="Highest Weekly Score"
        value={
          records.highestWeeklyScore
            ? `${records.highestWeeklyScore.username} — ${records.highestWeeklyScore.points} pts (Week ${records.highestWeeklyScore.week})`
            : null
        }
      />

      <RecordRow
        label="Most Total Points"
        value={
          records.mostTotalPoints
            ? `${records.mostTotalPoints.username} — ${records.mostTotalPoints.points} pts`
            : null
        }
      />

      <RecordRow
        label="Most Weeks in First"
        value={
          records.mostWeeksInFirst
            ? `${records.mostWeeksInFirst.username} — ${records.mostWeeksInFirst.weeks} weeks`
            : null
        }
      />

      <RecordRow
        label="Largest Rank Jump"
        value={
          records.largestRankJump
            ? `${records.largestRankJump.username} — ↑${records.largestRankJump.positions} (Week ${records.largestRankJump.week})`
            : null
        }
      />

      <RecordRow
        label="Most Weekly MVPs"
        value={
          records.mostWeeklyMVPs
            ? `${records.mostWeeklyMVPs.username} — ${records.mostWeeklyMVPs.count}`
            : null
        }
      />
    </div>
  );
}
