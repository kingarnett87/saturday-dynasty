import { useParams } from "react-router-dom";

import LeagueActivityFeed from "../../components/LeagueActivityFeed";

export default function LeagueActivityPage() {
  const { leagueId } = useParams();

  return (
    <div className="sd-stadium-panel sd-stack sd-stack--lg">
      <LeagueActivityFeed
        leagueId={leagueId}
      />
    </div>
  );
}
