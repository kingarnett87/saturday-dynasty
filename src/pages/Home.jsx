import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div style={{ textAlign: "center", marginTop: "50px" }}>
      <h1>Saturday Dynasty</h1>

      <h2>The Ultimate College Football Fantasy League</h2>

      <p>
        Draft one team from each Power Conference and compete
        for a National Championship.
      </p>

      <div>
        <Link to="/login">
          <button>Login</button>
        </Link>

        <Link to="/register">
          <button>Sign Up</button>
        </Link>

        <Link to="/create-league">
          <button>Create League</button>
        </Link>
      </div>
    </div>
  );
}