import { Navigate, Outlet, useSearchParams } from "react-router-dom";

import { auth } from "../../firebase";
import { useLeague } from "../../hooks/useLeague";
import { isAdminUser } from "../../utils/admin";
import {
  isLeagueActive,
} from "../../utils/leagueNameUniqueness";
import {
  isLeagueSuspended,
} from "../../utils/leagueModeration";
import {
  isUserLeagueMember,
} from "../../utils/leagueMembership";

import PageNav from "../PageNav";
import AppShell from "../layout/AppShell";
import AppLoading from "../common/AppLoading";
import SeasonCountdown from "../SeasonCountdown";
import AdminReadOnlyBanner from "../AdminReadOnlyBanner";

import LeagueHeader from "./LeagueHeader";
import LeagueNav from "./LeagueNav";
import ChampionshipPrizesBanner from "../dashboard/ChampionshipPrizesBanner";
import { isFlagshipLeague } from "../../utils/flagshipLeague";

export default function LeagueLayout() {
  const { league, loading, leagueId } =
    useLeague();
  const [searchParams] =
    useSearchParams();
  const isAdminView =
    searchParams.get(
      "adminView"
    ) === "1";

  if (loading) {
    return (
      <AppShell>
        <PageNav />
        <AppLoading message="Loading league..." />
      </AppShell>
    );
  }

  if (!league) {
    return (
      <AppShell>
        <PageNav />
        <h2 className="sd-heading sd-heading--lg">
          League Not Found
        </h2>
      </AppShell>
    );
  }

  const isAdmin = isAdminUser(
    auth.currentUser
  );

  if (!isLeagueActive(league)) {
    if (!(isAdmin && isAdminView)) {
      return (
        <AppShell>
          <PageNav />
          <h2 className="sd-heading sd-heading--lg">
            League Not Found
          </h2>
        </AppShell>
      );
    }
  }

  const isMember =
    isUserLeagueMember(
      league,
      {
        email:
          auth.currentUser
            ?.email,
        uid: auth.currentUser
          ?.uid,
      }
    );

  if (
    isAdmin &&
    !isMember &&
    !isAdminView
  ) {
    return (
      <Navigate
        to={`/admin/league/${leagueId}`}
        replace
      />
    );
  }

  const isOwner =
    league.owner ===
    auth.currentUser?.email;

  return (
    <AppShell>
      <PageNav />
      <SeasonCountdown />

      {isAdminView && (
        <AdminReadOnlyBanner />
      )}

      {isLeagueSuspended(league) && (
        <div className="sd-alert sd-alert--warning sd-league-suspended-banner">
          This league is currently suspended pending review.
        </div>
      )}

      <LeagueHeader league={league} />
      <LeagueNav
        leagueId={leagueId}
        isOwner={isOwner}
        isAdminView={isAdminView}
      />

      <div className="sd-league-content">
        {isFlagshipLeague(league) &&
          !isAdmin &&
          !isAdminView && (
            <ChampionshipPrizesBanner />
          )}

        <Outlet
          context={{
            league,
            leagueId,
            isOwner,
            isAdmin,
            isAdminView,
          }}
        />
      </div>
    </AppShell>
  );
}
