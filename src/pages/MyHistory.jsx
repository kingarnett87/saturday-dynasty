import {
  useEffect,
  useMemo,
  useState
} from "react";

import { auth, db } from "../firebase";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where
} from "firebase/firestore";

import PageNav from "../components/PageNav";
import SeasonCountdown from "../components/SeasonCountdown";
import {
  formatBreakdown,
  formatBreakdownDisplay,
  formatMatchup,
  getBreakdownClass,
  getWeeklyTotalClass,
} from "../utils/formatters";
import {
  normalizeWeeklyMvpRecord,
} from "../utils/weeklyMvp";
import {
  countScoredEligibleWeeks,
  filterEligibleScores,
  formatWeekScoreDisplay,
  isWeeklyPickLeague,
  sumEligibleScorePoints,
} from "../utils/memberJoinScoring";
import { getMaxWeek } from "../utils/seasonConfig";
import { useSystemMode } from "../hooks/useSystemMode";

export default function MyHistory({
  leagueId = null,
  embedded = false,
}) {
  const [history, setHistory] =
    useState([]);

  const [mvpWeeks,
    setMvpWeeks] =
    useState(new Set());

  const [memberData, setMemberData] =
    useState(null);

  const [leagueData, setLeagueData] =
    useState(null);

  const { mode } = useSystemMode();

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    loadHistory();
  }, [leagueId]);

  const loadHistory = async () => {
    try {
      if (leagueId) {
        const [memberSnapshot, leagueSnapshot] =
          await Promise.all([
            getDoc(
              doc(
                db,
                "leagues",
                leagueId,
                "members",
                auth.currentUser.uid
              )
            ),
            getDoc(
              doc(
                db,
                "leagues",
                leagueId
              )
            ),
          ]);

        setMemberData(
          memberSnapshot.exists()
            ? memberSnapshot.data()
            : null
        );
        setLeagueData(
          leagueSnapshot.exists()
            ? {
                id: leagueSnapshot.id,
                ...leagueSnapshot.data(),
              }
            : null
        );
      } else {
        setMemberData(null);
        setLeagueData(null);
      }

      const q = query(
        collection(
          db,
          "weeklyScores"
        ),
        where(
          "userId",
          "==",
          auth.currentUser.uid
        )
      );

      const snapshot =
        await getDocs(q);

      let data =
        snapshot.docs.map(
          (doc) => ({
            id: doc.id,
            ...doc.data(),
          })
        );

      if (leagueId) {
        data = data.filter(
          (item) =>
            item.leagueId === leagueId
        );
      }

      data.sort(
        (a, b) =>
          Number(a.week) -
            Number(b.week) ||
          (a.leagueName || "")
            .localeCompare(
              b.leagueName || ""
            ) ||
          (a.team || "")
            .localeCompare(
              b.team || ""
            )
      );

      setHistory(data);

      const leagueIds = leagueId
        ? [leagueId]
        : [
            ...new Set(
              data
                .map(
                  (item) =>
                    item.leagueId
                )
                .filter(Boolean)
            ),
          ];

      const mvpKeySet =
        new Set();

      await Promise.all(
        leagueIds.map(
          async (leagueId) => {
            try {
              const mvpSnapshot =
                await getDocs(
                  collection(
                    db,
                    "leagues",
                    leagueId,
                    "weeklyMVPs"
                  )
                );

              for (const mvpDoc of mvpSnapshot.docs) {
                const mvpData =
                  normalizeWeeklyMvpRecord(
                    mvpDoc.data()
                  );

                if (!mvpData) {
                  continue;
                }

                const isWinner =
                  mvpData.winners.some(
                    (winner) =>
                      winner.memberId ===
                      auth.currentUser
                        .uid
                  );

                if (isWinner) {
                  mvpKeySet.add(
                    `${leagueId}-${String(mvpData.week)}`
                  );
                }
              }
            } catch (error) {
              console.error(error);
            }
          }
        )
      );

      setMvpWeeks(mvpKeySet);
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

  const seasonTotal =
    leagueData &&
    isWeeklyPickLeague(leagueData) &&
    memberData
      ? sumEligibleScorePoints(
          history,
          memberData
        )
      : history.reduce(
          (sum, item) =>
            sum +
            Number(item.points || 0),
          0
        );

  const uniqueWeeks =
    leagueData &&
    isWeeklyPickLeague(leagueData) &&
    memberData
      ? countScoredEligibleWeeks(
          history,
          memberData,
          leagueData
        )
      : weekGroups.length;

  const weeklyPickTimeline =
    useMemo(() => {
      if (
        !leagueData ||
        !isWeeklyPickLeague(leagueData) ||
        !memberData
      ) {
        return null;
      }

      const maxWeek = getMaxWeek(mode);
      const rows = [];

      for (
        let week = 1;
        week <= maxWeek;
        week += 1
      ) {
        const entries =
          weekGroups.find(
            ([weekKey]) =>
              Number(weekKey) === week
          )?.[1] || [];
        const weekTotal =
          entries.reduce(
            (sum, item) =>
              sum +
              Number(item.points || 0),
            0
          );
        const display =
          formatWeekScoreDisplay(
            weekTotal,
            week,
            memberData,
            leagueData,
            "not-eligible"
          );

        if (
          display === "Not Eligible" ||
          entries.length > 0
        ) {
          rows.push({
            week,
            display,
            entries,
          });
        }
      }

      return rows;
    }, [
      leagueData,
      memberData,
      weekGroups,
      mode,
    ]);

  const averageScore =
    uniqueWeeks > 0
      ? (
          seasonTotal / uniqueWeeks
        ).toFixed(2)
      : 0;

  const bestWeek = useMemo(() => {
    let best = null;

    const sourceGroups =
      leagueData &&
      isWeeklyPickLeague(leagueData) &&
      memberData
        ? Array.from(
            new Map(
              filterEligibleScores(
                history,
                memberData
              ).map((item) => [
                String(item.week),
                [item],
              ])
            ).entries()
          )
        : weekGroups;

    for (const [
      week,
      entries,
    ] of sourceGroups) {
      const weekTotal =
        entries.reduce(
          (sum, item) =>
            sum +
            Number(
              item.points || 0
            ),
          0
        );

      if (
        !best ||
        weekTotal > best.total
      ) {
        best = {
          week,
          total: weekTotal,
        };
      }
    }

    return best;
  }, [
    weekGroups,
    history,
    leagueData,
    memberData,
  ]);

  if (loading) {
    if (embedded) {
      return (
        <div className="sd-stadium-panel">
          <h2 className="sd-heading sd-heading--md">
            Loading season progress...
          </h2>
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

        <h2>
          Loading Season
          Progress...
        </h2>
      </div>
    );
  }

  const content = (
    <>
      {!embedded && <SeasonCountdown />}

      <h1>
        📈 {leagueId ? "League History" : "Season Progress"}
      </h1>

      <div
        style={{
          border:
            "1px solid #ccc",
          borderRadius:
            "12px",
          padding: "20px",
          marginBottom:
            "25px",
        }}
      >
        <h2>
          Season Summary
        </h2>

        <p>
          <strong>
            Total Points:
          </strong>{" "}
          {seasonTotal}
        </p>

        <p>
          <strong>
            Weeks Scored:
          </strong>{" "}
          {uniqueWeeks}
          {weeklyPickTimeline && (
            <>
              {" "}
              (eligible weeks only)
            </>
          )}
        </p>

        <p>
          <strong>
            Average Per Week:
          </strong>{" "}
          {averageScore}
        </p>

        {bestWeek && (
          <p>
            <strong>
              Best Week:
            </strong>{" "}
            Week {bestWeek.week} (
            {bestWeek.total} pts)
          </p>
        )}
      </div>

      {weeklyPickTimeline &&
        weeklyPickTimeline.length >
          0 && (
          <div
            style={{
              border:
                "1px solid #ccc",
              borderRadius:
                "12px",
              padding:
                "20px",
              marginBottom:
                "25px",
              textAlign: "left",
            }}
          >
            <h2>
              Weekly Pick Timeline
            </h2>

            {weeklyPickTimeline.map(
              (row) => (
                <p
                  key={row.week}
                  style={{
                    margin:
                      "6px 0",
                  }}
                >
                  <strong>
                    Week {row.week}
                  </strong>
                  {": "}
                  {typeof row.display ===
                  "number"
                    ? `${row.display} pts`
                    : row.display}
                </p>
              )
            )}
          </div>
        )}

      {history.length === 0 && (
        <div>
          <h3>
            No scores have been
            recorded yet.
          </h3>

          <p>
            Check back after Week
            1 to see your season
            progress.
          </p>
        </div>
      )}

      {weekGroups.map(
        ([week, entries]) => {
          const weekTotal =
            entries.reduce(
              (sum, item) =>
                sum +
                Number(
                  item.points || 0
                ),
              0
            );

          const weekHasMvp =
            entries.some(
              (item) =>
                item.leagueId &&
                mvpWeeks.has(
                  `${item.leagueId}-${String(week)}`
                )
            );

          return (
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

            <div
              className={`sd-weekly-total-card ${getWeeklyTotalClass(
                weekTotal
              )}`}
            >
              🏆 Weekly Total: {weekTotal} Points
              {weekHasMvp && (
                <span
                  style={{
                    marginLeft: "12px",
                    color: "#f57f17",
                    fontWeight: "bold",
                  }}
                >
                  🏆 Weekly MVP
                </span>
              )}
            </div>

            {entries.map((item) => {
              const breakdownLines =
                formatBreakdown(
                  item.breakdown
                );

              const isMvp =
                item.leagueId &&
                mvpWeeks.has(
                  `${item.leagueId}-${String(item.week)}`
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
                  {item.leagueName && (
                    <p
                      style={{
                        margin:
                          "0 0 6px",
                        fontSize:
                          "0.85rem",
                        color: "#666",
                      }}
                    >
                      {
                        item.leagueName
                      }
                    </p>
                  )}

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
                    {isMvp && (
                      <span
                        style={{
                          marginLeft:
                            "8px",
                          color:
                            "#f57f17",
                          fontWeight:
                            "bold",
                        }}
                      >
                        🏆 MVP
                      </span>
                    )}
                  </p>

                  {breakdownLines.length >
                    0 && (
                    <ul className="sd-breakdown-list">
                      {breakdownLines.map(
                        (line) => (
                          <li
                            key={
                              line
                            }
                            className={getBreakdownClass(
                              line
                            )}
                          >
                            {formatBreakdownDisplay(
                              line
                            )}
                          </li>
                        )
                      )}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
          );
        }
      )}
    </>
  );

  if (embedded) {
    return (
      <div className="sd-stadium-panel sd-stack sd-stack--lg">
        {content}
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
      {content}
    </div>
  );
}
