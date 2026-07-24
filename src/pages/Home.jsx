import { Link } from "react-router-dom";
import Logo from "../components/common/Logo";

export default function Home() {
  return (
    <div className="sd-auth-page sd-auth-page--landing">
      <div className="sd-auth-page__brand">
        <Logo
          size="auth"
          glow
          showName
          showTagline
        />
      </div>

      <div className="sd-auth-card">
        <h2>
          The Ultimate College Football Fantasy League
        </h2>

        <p className="sd-text sd-text--muted">
          Draft one team from each Power Conference and compete
          for a National Championship.
        </p>

        <div className="sd-stack" style={{ marginTop: "var(--sd-space-md)" }}>
          <Link
            to="/login"
            className="sd-auth-btn"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="sd-auth-btn"
          >
            Create Account
          </Link>

          <Link
            to="/join"
            className="sd-auth-btn"
          >
            Join a League
          </Link>
        </div>
      </div>
    </div>
  );
}
