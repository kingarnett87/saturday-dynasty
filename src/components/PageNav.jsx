import { useNavigate } from "react-router-dom";

export default function PageNav() {
  const navigate = useNavigate();

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        marginBottom: "20px",
      }}
    >
      <button
        onClick={() => navigate(-1)}
        style={{
          padding: "10px 20px",
          cursor: "pointer",
        }}
      >
        ← Back
      </button>

      <button
        onClick={() => navigate("/dashboard")}
        style={{
          padding: "10px 20px",
          cursor: "pointer",
        }}
      >
        🏠 Dashboard
      </button>
    </div>
  );
}