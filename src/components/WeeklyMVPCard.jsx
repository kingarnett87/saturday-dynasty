export default function WeeklyMVPCard({
  week,
  username,
  points,
  highlight = false,
}) {
  if (!week || !username) {
    return null;
  }

  return (
    <div
      style={{
        border: highlight
          ? "2px solid #f0c040"
          : "1px solid #ccc",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "20px",
        background: highlight
          ? "#fffde7"
          : "#fafafa",
        textAlign: "center",
      }}
    >
      <h3
        style={{
          margin: "0 0 12px",
        }}
      >
        🏆 Week {week} MVP
      </h3>

      <p
        style={{
          margin: "0 0 6px",
          fontWeight: "bold",
          fontSize: "1.1rem",
        }}
      >
        {username}
      </p>

      <p
        style={{
          margin: 0,
          color: "#444",
        }}
      >
        {points} Points
      </p>
    </div>
  );
}
