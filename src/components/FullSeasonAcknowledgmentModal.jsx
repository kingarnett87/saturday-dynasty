import { Button } from "./ui";

export default function FullSeasonAcknowledgmentModal({
  onCancel,
  onConfirm,
}) {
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
              ⚠ OFFICIAL FULL SEASON
              PICK 2026
            </h2>
          </div>
        </div>

        <div className="sd-moderation-panel__body">
          <p className="sd-text">
            This is a{" "}
            <strong>
              FULL SEASON
            </strong>{" "}
            league.
          </p>

          <p className="sd-text">
            The teams you select today
            will remain your teams for
            the entire season.
          </p>

          <p className="sd-text">
            You will{" "}
            <strong>NOT</strong> be
            allowed to change:
          </p>

          <ul className="sd-text">
            <li>SEC Team</li>
            <li>Big Ten Team</li>
            <li>ACC Team</li>
            <li>Big 12 Team</li>
            <li>G5 Team</li>
          </ul>

          <p className="sd-text sd-text--muted">
            Choose carefully.
          </p>

          <div className="sd-action-bar">
            <Button
              variant="secondary"
              onClick={onCancel}
            >
              Cancel
            </Button>
            <Button
              variant="gold"
              onClick={onConfirm}
            >
              I Understand
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
