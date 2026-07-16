import { useParams } from "react-router-dom";

import LeagueRecords from "../../components/LeagueRecords";

export default function LeagueRecordsPage() {
  const { leagueId } = useParams();

  return (
    <div className="sd-stadium-panel sd-stack sd-stack--lg">
      <LeagueRecords
        leagueId={leagueId}
      />
    </div>
  );
}
