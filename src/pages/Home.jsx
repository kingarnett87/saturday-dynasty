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
          <Link to="/login">
            <button type="button" className="sd-auth-btn">
              Login
            </button>
          </Link>

          <Link to="/register">
            <button type="button" className="sd-auth-btn">
              Sign Up
            </button>
          </Link>

          <Link to="/create-league">
            <button type="button" className="sd-auth-btn">
              Create League
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
