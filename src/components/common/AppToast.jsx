export default function AppToast({
  message,
  onDismiss,
  variant = "error",
}) {
  if (!message) {
    return null;
  }

  return (
    <div
      className={`sd-toast sd-toast--${variant}`}
      role="status"
      aria-live="polite"
    >
      <p className="sd-toast__message">
        {message}
      </p>
      {onDismiss && (
        <button
          type="button"
          className="sd-toast__dismiss"
          onClick={onDismiss}
          aria-label="Dismiss"
        >
          ×
        </button>
      )}
    </div>
  );
}
