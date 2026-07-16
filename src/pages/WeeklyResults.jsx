import { useEffect, useState } from "react";

import PageNav from "../components/PageNav";
import SeasonCountdown from "../components/SeasonCountdown";
import { subscribeScoreDataInvalidated } from "../utils/scoreCache";
import { fetchAllCollectionDocsFromServer } from "../utils/firestoreServer";

export default function WeeklyResults() {
  const [scores, setScores] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    loadScores();

    return subscribeScoreDataInvalidated(
      () => {
        loadScores();
      }
    );
  }, []);

  const loadScores = async () => {
    setLoading(true);

    try {
      const docs =
        await fetchAllCollectionDocsFromServer(
          "teamScores"
        );

      const data = docs.map(
        (scoreDoc) => ({
          id: scoreDoc.id,
          ...scoreDoc.data(),
        })
      );

      data.sort(
        (a, b) =>
          Number(a.week) -
          Number(b.week)
      );

      setScores(data);
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  const groupedScores =
    scores.reduce(
      (acc, score) => {
        if (!acc[score.week]) {
          acc[score.week] = [];
        }

        acc[score.week].push(
          score
        );

        return acc;
      },
      {}
    );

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
        📊 Weekly Results
      </h1>

      <p>
        Official Saturday Dynasty
        scoring updates.
      </p>

      {loading && (
        <h3>
          Loading Results...
        </h3>
      )}

      {!loading &&
        scores.length ===
          0 && (
          <h3>
            No weekly results
            posted yet.
          </h3>
        )}

      {Object.keys(
        groupedScores
      ).map((week) => (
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
          }}
        >
          <h2>
            Week {week}
          </h2>

          {groupedScores[
            week
          ].map(
            (score) => (
              <div
                key={
                  score.id
                }
                style={{
                  padding:
                    "10px",
                }}
              >
                <strong>
                  {
                    score.team
                  }
                </strong>

                <br />

                +
                {
                  score.points
                }{" "}
                Points
              </div>
            )
          )}
        </div>
      ))}
    </div>
  );
}