import { Button } from "../ui";
import ChampionshipPrizesContent from "./ChampionshipPrizesContent";

export default function ChampionshipPrizesModal({
  onClose,
}) {
  return (
    <div
      className="sd-moderation-panel__backdrop"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="sd-moderation-panel sd-championship-prizes-modal"
        onClick={(event) =>
          event.stopPropagation()
        }
        role="dialog"
        aria-labelledby="championship-prizes-modal-title"
        aria-modal="true"
      >
        <div className="sd-moderation-panel__header">
          <div>
            <h2
              id="championship-prizes-modal-title"
              className="sd-moderation-panel__title"
            >
              Championship Prizes
            </h2>
          </div>
          <button
            type="button"
            className="sd-moderation-panel__close"
            onClick={onClose}
            aria-label="Close championship prizes"
          >
            ×
          </button>
        </div>

        <div className="sd-moderation-panel__body">
          <ChampionshipPrizesContent
            compact
          />

          <div className="sd-action-bar">
            <Button
              variant="gold"
              onClick={onClose}
            >
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
