import {
  useEffect,
  useMemo,
  useState
} from "react";

import {
  useParams,
  Navigate
} from "react-router-dom";

import {
  collection,
  getDocs,
  query,
  where
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import AdminReadOnlyBanner from "../components/AdminReadOnlyBanner";
import {
  formatBreakdown,
  formatMatchup,
} from "../utils/formatters";
import { isAdminUser } from "../utils/planPermissions";

export default function AdminLeagueHistory() {
  const { leagueId } = useParams();

  const [history, setHistory] =
    useState([]);
  const [memberNames, setMemberNames] =
    useState({});
  const [loading, setLoading] =
    useState(true);

  const isAdmin = isAdminUser(
    auth.currentUser
  );

  useEffect(() => {
    if (isAdmin) {
      loadHistory();
    }
  }, [leagueId, isAdmin]);

  const loadHistory = async () => {
    try {
      const membersSnapshot =
        await getDocs(
          collection(
            db,
            "leagues",
            leagueId,
            "members"
          )
        );

      const names = {};

      membersSnapshot.docs.forEach(
        (memberDoc) => {
          const member =
            memberDoc.data();

          names[memberDoc.id] =
            member.username ||
            member.email ||
            memberDoc.id;
        }
      );

      setMemberNames(names);

      const q = query(
        collection(
          db,
          "weeklyScores"
        ),
        where(
          "leagueId",
          "==",
          leagueId
        )
      );

      const snapshot =
        await getDocs(q);

      const data =
        snapshot.docs.map(
          (doc) => ({
            id: doc.id,
            ...doc.data(),
          })
        );

      data.sort(
        (a, b) =>
          Number(a.week) -
            Number(b.week) ||
          (a.team || "")
            .localeCompare(
              b.team || ""
            )
      );

      setHistory(data);
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  const weekGroups = useMemo(() => {
    const groups = new Map();

    for (const item of history) {
      const weekKey =
        String(item.week);

      if (!groups.has(weekKey)) {
        groups.set(weekKey, []);
      }

      groups.get(weekKey).push(item);
    }

    return Array.from(
      groups.entries()
    ).sort(
      ([weekA], [weekB]) =>
        Number(weekA) -
        Number(weekB)
    );
  }, [history]);

  if (!isAdmin) {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  if (loading) {
    return (
      <div
        style={{
          maxWidth: "1000px",
          margin: "40px auto",
          textAlign: "center",
        }}
      >
        <PageNav />
        <AdminReadOnlyBanner />
        <p>
          Loading league history...
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: "1000px",
        margin: "40px auto",
        textAlign: "center",
      }}
    >
      <PageNav />

      <AdminReadOnlyBanner />

      <h1>
        📈 League History
      </h1>

      {history.length === 0 && (
        <p>
          No scored weeks recorded
          for this league yet.
        </p>
      )}

      {weekGroups.map(
        ([week, entries]) => (
          <div
            key={week}
            style={{
              border:
                "1px solid #ccc",
              borderRadius:
                "12px",
              padding:
                "20px",
              marginBottom:
                "20px",
              textAlign: "left",
            }}
          >
            <h3
              style={{
                marginTop: 0,
                textAlign:
                  "center",
              }}
            >
              Week {week}
            </h3>

            {entries.map((item) => {
              const breakdownLines =
                formatBreakdown(
                  item.breakdown
                );

              return (
                <div
                  key={item.id}
                  style={{
                    borderTop:
                      "1px solid #eee",
                    paddingTop:
                      "12px",
                    marginTop:
                      "12px",
                  }}
                >
                  <p
                    style={{
                      margin:
                        "0 0 6px",
                      fontSize:
                        "0.85rem",
                      color: "#666",
                    }}
                  >
                    User:{" "}
                    {memberNames[
                      item.userId
                    ] || item.userId}
                  </p>

                  <p
                    style={{
                      margin:
                        "0 0 6px",
                      fontWeight:
                        "bold",
                    }}
                  >
                    {formatMatchup(
                      item
                    )}
                  </p>

                  <p
                    style={{
                      margin:
                        "0 0 6px",
                    }}
                  >
                    +
                    {item.points}{" "}
                    Points
                  </p>

                  {breakdownLines.length >
                    0 && (
                    <ul
                      style={{
                        margin: 0,
                        paddingLeft:
                          "20px",
                        color: "#444",
                      }}
                    >
                      {breakdownLines.map(
                        (line) => (
                          <li
                            key={
                              line
                            }
                          >
                            {line}
                          </li>
                        )
                      )}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
