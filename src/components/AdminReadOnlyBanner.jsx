import { useParams } from "react-router-dom";

import AdminLeagueHubBanner from "./admin/AdminLeagueHubBanner";

export default function AdminReadOnlyBanner() {
  const { leagueId } = useParams();

  return (
    <AdminLeagueHubBanner
      leagueId={leagueId}
    />
  );
}
