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
import { formatMemberCapacity } from "../../utils/inviteMembers";

export default function LeagueOverviewPage() {
  const {
    league,
    isOwner,
    isAdminView,
    onInviteMembers,
  } = useOutletContext();

  const memberCount =
    league?.members?.length || 0;
  const memberLimit =
    league?.memberLimit || 75;
  const showInvite =
    isOwner &&
    !isAdminView &&
    !isOfficialLeague(league) &&
    typeof onInviteMembers ===
      "function";

  return (
    <div className="sd-stadium-panel sd-stack sd-stack--lg">
      {showInvite && (
        <div className="sd-row sd-row--center">
          <Button
            variant="gold"
            size="lg"
            onClick={onInviteMembers}
          >
            📨 Invite Members
          </Button>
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
        {!isOfficialLeague(league) && (
          <p className="sd-text sd-text--sm sd-text--muted">
            {formatMemberCapacity(
              memberCount,
              memberLimit
            )}
          </p>
        )}
      </Card>

      {showInvite && (
        <Card title="Grow Your League">
          <p className="sd-text">
            Invite friends with your league code, share link, email, or text
            depending on your owner plan.
          </p>
          <p className="sd-text sd-text--muted sd-text--sm">
            League code:{" "}
            <strong>
              {league.leagueCode}
            </strong>
          </p>
          <Button
            variant="secondary"
            onClick={onInviteMembers}
          >
            Open Invite Options
          </Button>
        </Card>
      )}

      <Card title="Scoring System">
        <OfficialScoringContent />
      </Card>
    </div>
  );
}
