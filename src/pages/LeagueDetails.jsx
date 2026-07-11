import { useEffect, useState } from "react";

import {
  useParams,
  useNavigate,
  Navigate
} from "react-router-dom";

import {
  doc,
  getDoc
} from "firebase/firestore";

import { auth, db } from "../firebase";

import PageNav from "../components/PageNav";
import SeasonCountdown from "../components/SeasonCountdown";

import PostAnnouncement from "../components/PostAnnouncement";
import LeagueAnnouncements from "../components/LeagueAnnouncements";
import LeagueActivityFeed from "../components/LeagueActivityFeed";
import BigChallengeBadge from "../components/BigChallengeBadge";
import LeagueWeeklyMVP from "../components/LeagueWeeklyMVP";
import LeagueRecords from "../components/LeagueRecords";

import { isAdminUser } from "../utils/planPermissions";
import { isSeasonLongLeague } from "../utils/leagueTypes";

export default function LeagueDetails() {


  const { leagueId } = useParams();

  const navigate = useNavigate();

  const [league, setLeague] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [copyMessage, setCopyMessage] =
    useState("");

  useEffect(() => {
    loadLeague();
  }, []);

  const loadLeague = async () => {
    try {
      const leagueRef = doc(
        db,
        "leagues",
        leagueId
      );

      const leagueSnap =
        await getDoc(leagueRef);

      if (leagueSnap.exists()) {
        setLeague({
          id: leagueSnap.id,
          ...leagueSnap.data(),
        });
      }
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  const copyLeagueCode = async () => {
    try {
      await navigator.clipboard.writeText(
        league.leagueCode
      );

      setCopyMessage(
        "✅ League Code Copied!"
      );

      setTimeout(() => {
        setCopyMessage("");
      }, 3000);
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        <PageNav />

        <h2>
          Loading League...
        </h2>
      </div>
    );
  }

  if (!league) {
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        <PageNav />

        <h2>
          League Not Found
        </h2>
      </div>
    );
  }

  const isAdmin = isAdminUser(
    auth.currentUser
  );

  const isMember =
    league.members?.includes(
      auth.currentUser?.email
    );

  if (
    isAdmin &&
    !isMember
  ) {
    return (
      <Navigate
        to={`/admin/league/${leagueId}`}
        replace
      />
    );
  }

  const isOwner =
    league.owner ===
    auth.currentUser?.email;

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
        🏈 {league.leagueName}
      </h1>

      {isSeasonLongLeague(
        league
      ) && (
        <div
          style={{
            maxWidth: "320px",
            margin: "0 auto 20px",
          }}
        >
          <BigChallengeBadge />
        </div>
      )}

      <p>
        <strong>
          League Code:
        </strong>{" "}
        {league.leagueCode}
      </p>

      <button
        onClick={copyLeagueCode}
        style={{
          padding: "10px 20px",
          cursor: "pointer",
          marginBottom: "15px",
        }}
      >
        📋 Copy League Code
      </button>

      <p>{copyMessage}</p>

      <p>
        <strong>
          Owner:
        </strong>{" "}
        {league.owner}
      </p>

      <p>
        <strong>
          Members:
        </strong>{" "}
        {league.members?.length || 0}
        {league.isAdminLeague
          ? " (Unlimited)"
          : " / 75"}
      </p>

      {league.isAdminLeague && (
        <p
          style={{
            color: "gold",
            fontWeight: "bold",
            fontSize: "18px",
          }}
        >
          👑 Official Saturday Dynasty
          League
        </p>
      )}

      <hr
        style={{
          margin: "30px 0",
        }}
      />

      <div
        style={{
          border:
            "1px solid #ccc",
          borderRadius: "12px",
          padding: "20px",
          marginBottom: "25px",
        }}
      >
        <h2>
          League Dashboard
        </h2>

        <p>
          Select one team from:
        </p>

        <p>
          SEC • Big Ten • ACC •
          Big 12 • Group of 5
        </p>

        <p>
          Army vs Navy score
          prediction serves as the
          season tiebreaker.
        </p>
      </div>

      <div
        style={{
          border:
            "1px solid #ccc",
          borderRadius: "12px",
          padding: "20px",
          marginBottom: "25px",
        }}
      >
        <h2>
          📨 Invite Players
        </h2>

        <p>
          Share this League Code:
        </p>

        <h3>
          {league.leagueCode}
        </h3>

        <p>
          Players must enter the
          League Code manually to
          join.
        </p>
      </div>

      <LeagueWeeklyMVP
        leagueId={leagueId}
      />

      <LeagueRecords
        leagueId={leagueId}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(220px,1fr))",
          gap: "15px",
        }}
      >
        <button
          onClick={() =>
            navigate(
              `/league/${leagueId}/team-selection`
            )
          }
        >
          🏈 My Teams
        </button>

        <button
          onClick={() =>
            navigate(
              `/league/${leagueId}/members`
            )
          }
        >
          👥 Members
        </button>

        <button
          onClick={() =>
            navigate(
              `/league/${leagueId}/standings`
            )
          }
        >
          🏆 Standings
        </button>

        <button
          onClick={() =>
            navigate(
              "/history"
            )
          }
        >
          📈 My History
        </button>

        <button
          onClick={() =>
            navigate(
              "/weekly-results"
            )
          }
        >
          📊 Weekly Results
        </button>

        {isAdmin && (
          <button
            onClick={() =>
              navigate(
                "/admin-scoring"
              )
            }
          >
            👑 Admin Scoring
          </button>
        )}

        {(isOwner || isAdmin) && (
          <button
            onClick={() =>
              navigate(
                `/league/${leagueId}/settings`
              )
            }
          >
            ⚙️ League Settings
          </button>
        )}
      </div>

      <br />
      <PostAnnouncement
  leagueId={leagueId}
  ownerEmail={league.owner}
/>

<LeagueAnnouncements
  leagueId={leagueId}
/>

      <LeagueActivityFeed
        leagueId={leagueId}
      />

      <div
        style={{
          border:
            "1px solid #ccc",
          borderRadius: "12px",
          padding: "20px",
          marginTop: "20px",
        }}
      >
        <h3>
          Scoring System
        </h3>

        <p>
          Win Game = +1
        </p>

        <p>
          Defeat Ranked Team = +2
        </p>

        <p>
          Cover Spread = +1
        </p>

        <p>
          Lose to 10+ Point
          Underdog = -3
        </p>

        <hr />

        <p>
          Maximum 4 points per
          team
        </p>

        <p>
          Maximum 16 points per
          player
        </p>
      </div>
    </div>
  );
}