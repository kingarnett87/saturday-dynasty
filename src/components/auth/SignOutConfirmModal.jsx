import { Button } from "../ui";

export default function SignOutConfirmModal({
  open,
  onCancel,
  onConfirm,
  confirming = false,
}) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="sd-signout-modal__backdrop"
      onClick={onCancel}
      role="presentation"
    >
      <div
        className="sd-signout-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="signout-modal-title"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <h2
          id="signout-modal-title"
          className="sd-signout-modal__title"
        >
          Sign Out?
        </h2>
        <p className="sd-signout-modal__text">
          Are you sure you want to sign
          out?
        </p>
        <div className="sd-signout-modal__actions">
          <Button
            variant="secondary"
            onClick={onCancel}
            disabled={confirming}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            disabled={confirming}
          >
            {confirming
              ? "Signing out..."
              : "Sign Out"}
          </Button>
        </div>
      </div>
    </div>
  );
}
