import { useParams, useOutletContext } from "react-router-dom";

import PostAnnouncement from "../../components/PostAnnouncement";
import LeagueAnnouncements from "../../components/LeagueAnnouncements";
import AnnouncementsErrorBoundary from "../../components/owner/AnnouncementsErrorBoundary";
import { SectionHeader } from "../../components/ui";

export default function LeagueAnnouncementsPage() {
  const { leagueId } = useParams();
  const outletContext =
    useOutletContext() || {};
  const league =
    outletContext.league || null;

  return (
    <AnnouncementsErrorBoundary>
      <div className="sd-stadium-panel sd-stack sd-stack--lg">
        <SectionHeader
          title="📢 Announcements"
          subtitle={
            league?.leagueName
              ? league.leagueName
              : "League updates and owner posts"
          }
          delay={0.05}
        />

        <PostAnnouncement
          leagueId={leagueId}
          ownerEmail={league?.owner}
          league={league}
        />

        <LeagueAnnouncements
          leagueId={leagueId}
        />
      </div>
    </AnnouncementsErrorBoundary>
  );
}
