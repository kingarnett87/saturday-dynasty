import { useParams } from "react-router-dom";

import MyHistory from "../MyHistory";

export default function LeagueHistoryPage() {
  const { leagueId } = useParams();

  return (
    <MyHistory
      leagueId={leagueId}
      embedded
    />
  );
}
