import { useEffect, useState } from "react";

import { auth, db } from "../firebase";

import {
  collection,
  getDocs,
  query,
  where
} from "firebase/firestore";

import PageNav from "../components/PageNav";
import SeasonCountdown from "../components/SeasonCountdown";

export default function MyHistory() {
  const [history, setHistory] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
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
          Number(b.week)
      );

      setHistory(data);
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  const seasonTotal =
    history.reduce(
      (sum, item) =>
        sum +
        Number(item.points || 0),
      0
    );

  const totalWeeks =
    history.length;

  const averageScore =
    totalWeeks > 0
      ? (
          seasonTotal /
          totalWeeks
        ).toFixed(2)
      : 0;

  const bestWeek =
    history.length > 0
      ? history.reduce(
          (best, current) =>
            Number(
              current.points
            ) >
            Number(
              best.points
            )
              ? current
              : best
        )
      : null;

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

        <h2>
          Loading Season
          Progress...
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

      <SeasonCountdown />

      <h1>
        📈 Season Progress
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
          {totalWeeks}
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
            Week{" "}
            {
              bestWeek.week
            }{" "}
            (
            {
              bestWeek.points
            }{" "}
            pts)
          </p>
        )}
      </div>

      {history.length ===
        0 && (
        <div>
          <h3>
            No scores have
            been recorded yet.
          </h3>

          <p>
            Check back after
            Week 1 to see your
            season progress.
          </p>
        </div>
      )}

      {history.map(
        (item) => (
          <div
            key={item.id}
            style={{
              border:
                "1px solid #ccc",
              borderRadius:
                "10px",
              padding:
                "15px",
              marginBottom:
                "15px",
            }}
          >
            <h3>
              Week{" "}
              {item.week}
            </h3>

            <p>
              <strong>
                {
                  item.team
                }
              </strong>
            </p>

            <p>
              +
              {
                item.points
              }{" "}
              Points
            </p>
          </div>
        )
      )}
    </div>
  );
}