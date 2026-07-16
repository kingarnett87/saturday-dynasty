import { useNavigate } from "react-router-dom";
import Button from "./ui/Button";

export default function PageNav({
  showBack = true,
  showDashboard = true,
}) {
  const navigate = useNavigate();

  return (
    <div
      className="sd-row sd-row--between"
      style={{
        marginBottom: "var(--sd-space-lg)",
      }}
    >
      {showBack ? (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate(-1)}
        >
          ← Back
        </Button>
      ) : (
        <span />
      )}

      {showDashboard && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            navigate("/dashboard")
          }
        >
          🏠 Dashboard
        </Button>
      )}
    </div>
  );
}
