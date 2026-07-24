import { useEffect, useState } from "react";

import PageNav from "../components/PageNav";
import SeasonCountdown from "../components/SeasonCountdown";
import AppLoading from "../components/common/AppLoading";
import { Button } from "../components/ui";
import { subscribeScoreDataInvalidated } from "../utils/scoreCache";
import { fetchAllCollectionDocsFromServer } from "../utils/firestoreServer";
import {
  getUserFacingError,
} from "../utils/userFacingError";

export default function WeeklyResults() {
  const [scores, setScores] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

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
    setError(null);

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
    } catch (loadError) {
      console.error(loadError);
      setError(
        getUserFacingError(
          loadError,
          "Unable to load weekly results. Please try again."
        )
      );
      setScores([]);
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
        <AppLoading message="Loading weekly results..." />
      )}

      {!loading && error && (
        <div className="sd-stack sd-stack--md">
          <div className="sd-alert sd-alert--error">
            {error}
          </div>
          <Button
            variant="secondary"
            onClick={loadScores}
          >
            Try Again
          </Button>
        </div>
      )}

      {!loading &&
        !error &&
        scores.length === 0 && (
          <p className="sd-text">
            No weekly results posted yet.
            Check back after games are scored.
          </p>
        )}

      {!loading &&
        !error &&
        Object.keys(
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