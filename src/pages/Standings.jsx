import { useEffect, useState } from "react";
import {
  useParams,
  useSearchParams
} from "react-router-dom";
import {
  collection,
  getDocs,
  doc,
  getDoc
} from "firebase/firestore";

import { db } from "../firebase";
import PageNav from "../components/PageNav";
import AdminReadOnlyBanner from "../components/AdminReadOnlyBanner";
import {
  formatRankMovement,
} from "../utils/formatters";

export default function Standings() {
  const { leagueId } = useParams();
  const [searchParams] =
    useSearchParams();
  const isAdminView =
    searchParams.get(
      "adminView"
    ) === "1";

  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStandings();
  }, []);

  const loadStandings = async () => {
    try {
      const leagueDoc = await getDoc(
        doc(db, "leagues", leagueId)
      );

      const leagueOwner =
        leagueDoc.data()?.owner;

      const membersSnapshot = await getDocs(
        collection(
          db,
          "leagues",
          leagueId,
          "members"
        )
      );

      const standingsData = [];

      for (const memberDoc of membersSnapshot.docs) {
        const memberData = memberDoc.data();

        let username =
          memberData.email || "Unknown User";

        let city = "";
        let state = "";

        try {
          const userDoc = await getDoc(
            doc(db, "users", memberDoc.id)
          );

          if (userDoc.exists()) {
            const userData = userDoc.data();

            username =
              userData.username ||
              memberData.email;

            city = userData.city || "";
            state = userData.state || "";
          }
        } catch (error) {
          console.log(error);
        }

        standingsData.push({
          id: memberDoc.id,
          username,
          city,
          state,

          isOwner:
            memberData.email ===
            leagueOwner,

          totalPoints:
            memberData.totalPoints || 0,

          secTeam:
            memberData.secTeam || "",

          bigTenTeam:
            memberData.bigTenTeam || "",

          accTeam:
            memberData.accTeam || "",

          big12Team:
            memberData.big12Team || "",

          g5Team:
            memberData.g5Team || "",

          currentRank:
            memberData.currentRank ??
            null,
          previousRank:
            memberData.previousRank ??
            null,
          rankMovement:
            memberData.rankMovement ??
            0,
        });
      }

      standingsData.sort(
        (a, b) =>
          (a.currentRank ||
            999) -
          (b.currentRank ||
            999) ||
          (b.totalPoints || 0) -
          (a.totalPoints || 0)
      );

      setStandings(standingsData);
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div
        style={{
          maxWidth: "1100px",
          margin: "40px auto",
          textAlign: "center",
        }}
      >
        <PageNav />

        <h2>Loading Standings...</h2>
      </div>
    );
  }

  return (
    <div
      style={{
        maxWidth: "1100px",
        margin: "40px auto",
        textAlign: "center",
      }}
    >
      <PageNav />

      {isAdminView && (
        <AdminReadOnlyBanner />
      )}

      <h1>🏆 League Standings</h1>

      <h3>
        Total Members: {standings.length}
      </h3>

      <br />

      {standings.map((player, index) => {
        const rankLabel =
          player.currentRank ||
          index + 1;

        const movementLabel =
          formatRankMovement(
            player
          );

        return (
        <div
          key={player.id}
          style={{
            border: "1px solid #ccc",
            borderRadius: "12px",
            padding: "20px",
            marginBottom: "20px",
          }}
        >
          <h2>
            #{rankLabel}{" "}
            {player.username}
            {movementLabel && (
              <span
                style={{
                  marginLeft: "10px",
                  fontSize: "18px",
                  color:
                    movementLabel ===
                    "NEW"
                      ? "#1565c0"
                      : movementLabel.startsWith(
                          "↑"
                        )
                      ? "#2e7d32"
                      : movementLabel.startsWith(
                          "↓"
                        )
                      ? "#c62828"
                      : "#666",
                }}
              >
                {movementLabel}
              </span>
            )}

            {player.isOwner && (
              <span
                style={{
                  color: "gold",
                  marginLeft: "10px",
                  fontSize: "18px",
                }}
              >
                👑 League Owner
              </span>
            )}
          </h2>

          <p>
            📍 {player.city}, {player.state}
          </p>

          <h3>
            {player.totalPoints} Points
          </h3>

          <hr />

          <h3>Selected Teams</h3>

          <p>
            <strong>SEC:</strong>{" "}
            {player.secTeam || "-"}
          </p>

          <p>
            <strong>Big Ten:</strong>{" "}
            {player.bigTenTeam || "-"}
          </p>

          <p>
            <strong>ACC:</strong>{" "}
            {player.accTeam || "-"}
          </p>

          <p>
            <strong>Big 12:</strong>{" "}
            {player.big12Team || "-"}
          </p>

          <p>
            <strong>Group of 5:</strong>{" "}
            {player.g5Team || "-"}
          </p>
        </div>
        );
      })}
    </div>
  );
}