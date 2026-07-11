import {
  useEffect,
  useState
} from "react";

import {
  useNavigate,
  useParams,
  Navigate
} from "react-router-dom";

import {
  doc,
  getDoc
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import LeagueAnnouncements from "../components/LeagueAnnouncements";
import { isAdminUser } from "../utils/planPermissions";

export default function AdminLeagueView() {
  const { leagueId } = useParams();
  const navigate = useNavigate();

  const [league, setLeague] =
    useState(null);
  const [loading, setLoading] =
    useState(true);

  const isAdmin = isAdminUser(
    auth.currentUser
  );

  useEffect(() => {
    loadLeague();
  }, [leagueId]);

  const loadLeague = async () => {
    try {
      const leagueSnap = await getDoc(
        doc(
          db,
          "leagues",
          leagueId
        )
      );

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
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        <PageNav />
        <p>Loading league...</p>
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
        <h2>League Not Found</h2>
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

      <div
        style={{
          background: "#e8f4fd",
          border:
            "1px solid #90caf9",
          borderRadius: "12px",
          padding: "16px",
          marginBottom: "24px",
        }}
      >
        <h2
          style={{
            margin: "0 0 8px",
          }}
        >
          👀 Admin League Viewer
        </h2>

        <p
          style={{
            margin: 0,
            color: "#444",
          }}
        >
          Read-only access. You are
          not added as a league
          member.
        </p>
      </div>

      <h1>
        🏈 {league.leagueName}
      </h1>

      <p>
        <strong>Owner:</strong>{" "}
        {league.owner}
      </p>

      <p>
        <strong>Code:</strong>{" "}
        {league.leagueCode}
      </p>

      <p>
        <strong>Members:</strong>{" "}
        {league.members?.length ||
          0}
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit,minmax(220px,1fr))",
          gap: "15px",
          margin:
            "30px 0",
        }}
      >
        <button
          onClick={() =>
            navigate(
              `/league/${leagueId}/standings?adminView=1`
            )
          }
          style={{
            padding: "14px 20px",
            cursor: "pointer",
          }}
        >
          🏆 Standings
        </button>

        <button
          onClick={() =>
            navigate(
              `/league/${leagueId}/members?adminView=1`
            )
          }
          style={{
            padding: "14px 20px",
            cursor: "pointer",
          }}
        >
          👥 Members & Picks
        </button>

        <button
          onClick={() =>
            navigate(
              `/admin/league/${leagueId}/history`
            )
          }
          style={{
            padding: "14px 20px",
            cursor: "pointer",
          }}
        >
          📈 League History
        </button>
      </div>

      <LeagueAnnouncements
        leagueId={leagueId}
      />

      <button
        onClick={() =>
          navigate(
            "/admin-dashboard"
          )
        }
        style={{
          marginTop: "30px",
          padding: "12px 24px",
          cursor: "pointer",
        }}
      >
        ← Back to Admin Dashboard
      </button>
    </div>
  );
}
