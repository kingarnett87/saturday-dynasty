import { useState } from "react";
import { useOutletContext } from "react-router-dom";

import { Button, Card } from "../../components/ui";
import BigChallengeBadge from "../../components/BigChallengeBadge";
import OfficialLeagueBadge from "../../components/OfficialLeagueBadge";
import { isSeasonLongLeague } from "../../utils/leagueTypes";
import { isOfficialLeague } from "../../utils/officialLeague";
import OfficialScoringContent from "../../components/OfficialScoringContent";
import {
  FLAGSHIP_LEAGUE_DESCRIPTION,
  isFlagshipLeague,
} from "../../utils/flagshipLeague";

export default function LeagueOverviewPage() {
  const { league } = useOutletContext();
  const [copyMessage, setCopyMessage] =
    useState("");

  const copyLeagueCode = async () => {
    try {
      await navigator.clipboard.writeText(
        league.leagueCode
      );

      setCopyMessage(
        "✅ League Code Copied!"
      );

      setTimeout(() => {
        setCopyMessage("");
      }, 3000);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="sd-stadium-panel sd-stack sd-stack--lg">
      <div
        className="sd-row"
        style={{
          justifyContent: "center",
        }}
      >
        <Button
          variant="secondary"
          size="sm"
          onClick={copyLeagueCode}
        >
          📋 Copy Code
        </Button>
      </div>

      {copyMessage && (
        <div className="sd-alert sd-alert--success">
          {copyMessage}
        </div>
      )}

      <div className="sd-row">
        {isSeasonLongLeague(league) && (
          <BigChallengeBadge />
        )}
        {isOfficialLeague(league) && (
          <OfficialLeagueBadge />
        )}
      </div>

      {isFlagshipLeague(league) && (
        <Card title="About This League">
          <p
            className="sd-text"
            style={{
              whiteSpace: "pre-line",
            }}
          >
            {league.leagueDescription ||
              FLAGSHIP_LEAGUE_DESCRIPTION}
          </p>
        </Card>
      )}

      <Card title="League Dashboard">
        <p className="sd-text">
          Select one team from SEC · Big Ten · ACC · Big 12 · Group of 5
        </p>
        <p className="sd-text sd-text--muted">
          Army vs Navy score prediction serves as the season tiebreaker.
        </p>
      </Card>

      <Card title="📨 Invite Players">
        <p className="sd-text">
          Share this league code with players:
        </p>
        <p className="sd-heading sd-heading--md">
          {league.leagueCode}
        </p>
        <p className="sd-text sd-text--muted sd-text--sm">
          Players must enter the league code manually to join.
        </p>
      </Card>

      <Card title="Scoring System">
        <OfficialScoringContent />
      </Card>
    </div>
  );
}
