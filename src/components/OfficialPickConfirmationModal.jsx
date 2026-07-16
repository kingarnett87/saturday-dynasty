import { Button } from "./ui";

export default function OfficialPickConfirmationModal({
  picks,
  onBack,
  onConfirm,
  confirming = false,
}) {
  const rows = [
    { label: "SEC", value: picks.secTeam },
    {
      label: "BIG TEN",
      value: picks.bigTenTeam,
    },
    { label: "ACC", value: picks.accTeam },
    {
      label: "BIG 12",
      value: picks.big12Team,
    },
    { label: "G5", value: picks.g5Team },
  ];

  return (
    <div className="sd-moderation-panel__backdrop">
      <div
        className="sd-moderation-panel"
        style={{
          maxWidth: "520px",
        }}
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <div className="sd-moderation-panel__header">
          <div>
            <h2 className="sd-moderation-panel__title">
              ⚠ Official Full Season
              Pick 2026
            </h2>
          </div>
        </div>

        <div className="sd-moderation-panel__body">
          <p className="sd-text">
            This league lasts the entire
            season.
          </p>

          <p className="sd-text">
            Once submitted, your picks
            cannot be changed.
          </p>

          <div
            className="sd-stack"
            style={{
              marginTop: "var(--sd-space-md)",
            }}
          >
            {rows.map((row) => (
              <p
                key={row.label}
                className="sd-text"
                style={{
                  margin: 0,
                }}
              >
                <strong>
                  {row.label}:
                </strong>{" "}
                {row.value || "—"}
              </p>
            ))}
          </div>

          <div className="sd-action-bar">
            <Button
              variant="secondary"
              onClick={onBack}
              disabled={confirming}
            >
              Back
            </Button>
            <Button
              variant="gold"
              onClick={onConfirm}
              disabled={confirming}
            >
              {confirming
                ? "Confirming..."
                : "Confirm My Picks"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
