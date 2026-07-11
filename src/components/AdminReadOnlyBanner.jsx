import {
  Link,
  useParams
} from "react-router-dom";

export default function AdminReadOnlyBanner() {
  const { leagueId } = useParams();

  return (
    <div
      style={{
        background: "#e8f4fd",
        border:
          "1px solid #90caf9",
        borderRadius: "12px",
        padding: "14px 20px",
        marginBottom: "20px",
        textAlign: "center",
      }}
    >
      <p
        style={{
          margin: "0 0 8px",
          fontWeight: "bold",
        }}
      >
        👀 Admin Read-Only View
      </p>

      <p
        style={{
          margin: 0,
        }}
      >
        <Link
          to={`/admin/league/${leagueId}`}
        >
          ← Back to Admin League
          Viewer
        </Link>
      </p>
    </div>
  );
}
