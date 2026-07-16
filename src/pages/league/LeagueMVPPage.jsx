import { useParams } from "react-router-dom";

import LeagueWeeklyMVP from "../../components/LeagueWeeklyMVP";

export default function LeagueMVPPage() {
  const { leagueId } = useParams();

  return (
    <div className="sd-stadium-panel sd-stack sd-stack--lg">
      <LeagueWeeklyMVP
        leagueId={leagueId}
      />
    </div>
  );
}
