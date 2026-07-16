import Logo from "./Logo";

export default function AppLoading({
  message = "Loading...",
  size = "loading",
}) {
  return (
    <div
      className="sd-app-loading"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <Logo
        size={size}
        glow
        loading
      />
      <p className="sd-app-loading__message">
        {message}
      </p>
    </div>
  );
}
