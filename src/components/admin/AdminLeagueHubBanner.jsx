import { Link } from "react-router-dom";

export default function AdminLeagueHubBanner({
  leagueId,
  showModerationLink = true,
}) {
  return (
    <div className="sd-admin-league-banner">
      <p className="sd-admin-league-banner__title">
        👀 Admin League View
      </p>
      <p className="sd-admin-league-banner__text">
        Read-only access from the League Moderation Center.
        You are not added as a league member.
      </p>
      <div className="sd-admin-league-banner__links">
        {showModerationLink && (
          <Link to="/admin/manage">
            ← League Moderation Center
          </Link>
        )}
        <Link to={`/admin/league/${leagueId}`}>
          Admin League Hub
        </Link>
      </div>
    </div>
  );
}
