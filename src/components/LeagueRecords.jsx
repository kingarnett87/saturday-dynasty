import {
  useEffect,
  useState
} from "react";

import {
  doc,
  onSnapshot
} from "firebase/firestore";

import { db } from "../firebase";
import {
  resolveRecordEntry,
} from "../utils/usernameResolver";

const RECORD_FIELDS = [
  {
    key: "highestWeeklyScore",
    label: "Highest Weekly Score",
    format: (entry) =>
      `${entry.displayName} — ${entry.points} pts (Week ${entry.week})`,
  },
  {
    key: "mostTotalPoints",
    label: "Most Total Points",
    format: (entry) =>
      `${entry.displayName} — ${entry.points} pts`,
  },
  {
    key: "mostWeeksInFirst",
    label: "Most Weeks in First",
    format: (entry) =>
      `${entry.displayName} — ${entry.weeks} weeks`,
  },
  {
    key: "largestRankJump",
    label: "Largest Rank Jump",
    format: (entry) =>
      `${entry.displayName} — ↑${entry.positions} (Week ${entry.week})`,
  },
  {
    key: "mostWeeklyMVPs",
    label: "Most Weekly MVPs",
    format: (entry) =>
      `${entry.displayName} — ${entry.count}`,
  },
];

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
  const [
    resolvedRecords,
    setResolvedRecords,
  ] = useState({});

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

  useEffect(() => {
    if (!records) {
      setResolvedRecords({});
      return;
    }

    let cancelled = false;

    const resolveRecords = async () => {
      const resolved = {};

      await Promise.all(
        RECORD_FIELDS.map(
          async ({
            key,
          }) => {
            resolved[key] =
              await resolveRecordEntry(
                records[key]
              );
          }
        )
      );

      if (!cancelled) {
        setResolvedRecords(
          resolved
        );
      }
    };

    resolveRecords();

    return () => {
      cancelled = true;
    };
  }, [records]);

  if (!records) {
    return null;
  }

  const hasRecords =
    RECORD_FIELDS.some(
      ({ key }) =>
        resolvedRecords[key]
    );

  if (!hasRecords) {
    return (
      <div className="sd-stadium-panel">
        <h2 className="sd-heading sd-heading--md">
          📊 League Records
        </h2>
        <p className="sd-text sd-text--muted">
          Records will appear here once the season gets underway.
        </p>
      </div>
    );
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

      {RECORD_FIELDS.map(
        ({
          key,
          label,
          format,
        }) => (
          <RecordRow
            key={key}
            label={label}
            value={
              resolvedRecords[key]
                ? format(
                    resolvedRecords[
                      key
                    ]
                  )
                : null
            }
          />
        )
      )}
    </div>
  );
}
