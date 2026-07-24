import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  orderBy,
  limit,
  where,
} from "firebase/firestore";

import { onAuthStateChanged } from "firebase/auth";

import { auth, db } from "../firebase";
import { useNavigate, useLocation } from "react-router-dom";

import AppShell from "../components/layout/AppShell";
import SeasonCountdown from "../components/SeasonCountdown";
import RosterLockStatus from "../components/RosterLockStatus";
import Logo from "../components/common/Logo";
import StadiumHero from "../components/dashboard/StadiumHero";
import RankLeagueCard from "../components/dashboard/RankLeagueCard";
import { Button, Card, Badge, SectionHeader } from "../components/ui";
import { useSystemMode } from "../hooks/useSystemMode";
import { isSeasonLongLeague } from "../utils/leagueTypes";
import { isOfficialLeague } from "../utils/officialLeague";
import { hasConfirmedOfficialPicks } from "../utils/officialLeagueGatekeeper";

import {
  canCreateLeague,
  shouldShowPaywalls,
} from "../utils/planPermissions";
import BetaTesterBadge from "../components/common/BetaTesterBadge";
import PublicLaunchBanner from "../components/dashboard/PublicLaunchBanner";
import { isAdminUser } from "../utils/admin";
import {
  isUserWeeklyMvpWinner,
  normalizeWeeklyMvpRecord,
} from "../utils/weeklyMvp";
import {
  isLeagueActive,
} from "../utils/leagueNameUniqueness";
import {
  isUserLeagueMember,
  normalizeMemberEmail,
} from "../utils/leagueMembership";
import UpcomingGamesBoard from "../components/dashboard/UpcomingGamesBoard";
import MobileOtherLeaguesList from "../components/dashboard/MobileOtherLeaguesList";
import {
  ensureOfficialLeagueMembership,
  getOfficialLeagueMemberPicks,
  FLAGSHIP_REQUIRED_MESSAGE,
} from "../utils/flagshipLeague";
import { buildLeagueSummary } from "../utils/loadUserLeagues";
import {
  consumeFlashMessage,
} from "../utils/flashMessage";
import {
  getUserFacingError,
} from "../utils/userFacingError";

function formatPlacement(rank) {
  if (!rank || rank < 1) {
    return "Unranked";
  }

  const mod100 = rank % 100;
  const mod10 = rank % 10;

  let suffix = "th";

  if (mod100 < 11 || mod100 > 13) {
    if (mod10 === 1) {
      suffix = "st";
    } else if (mod10 === 2) {
      suffix = "nd";
    } else if (mod10 === 3) {
      suffix = "rd";
    }
  }

  return `${rank}${suffix} Place`;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [leagueSummaries,
    setLeagueSummaries] =
    useState([]);

  const [leagueMVPs,
    setLeagueMVPs] =
    useState({});

  const [loading, setLoading] =
    useState(true);

  const [userData, setUserData] =
    useState(null);

  const [officialPicks,
    setOfficialPicks] =
    useState(null);

  const [
    officialPicksLoading,
    setOfficialPicksLoading,
  ] = useState(true);

  const [
    flagshipMessage,
    setFlagshipMessage,
  ] = useState(null);

  const [flashMessage, setFlashMessage] =
    useState(null);

  const [loadError, setLoadError] =
    useState(null);

  const {
    isBetaMode,
  } = useSystemMode();

  useEffect(() => {
    if (isBetaMode) {
      setFlagshipMessage(null);
      sessionStorage.removeItem(
        "flagshipMembershipMessage"
      );
    }
  }, [isBetaMode]);

  useEffect(() => {
    const flash = consumeFlashMessage();

    if (flash) {
      setFlashMessage(flash);
    }
  }, [location.key]);

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        async (currentUser) => {
          if (currentUser) {
            await loadUser(currentUser);
            await Promise.all([
              loadOfficialPicks(
                currentUser
              ),
              loadLeagues(currentUser),
            ]);
          } else {
            setLeagueSummaries([]);
            setOfficialPicks(null);
            setOfficialPicksLoading(
              false
            );
            setLoading(false);
          }
        }
      );

    return () => unsubscribe();
  }, [location.key]);

  const loadUser = async (
    currentUser = auth.currentUser
  ) => {
    if (!currentUser) {
      return null;
    }

    setLoadError(null);

    try {
      const userDoc = await getDoc(
        doc(
          db,
          "users",
          currentUser.uid
        )
      );

      if (userDoc.exists()) {
        const data = userDoc.data();
        setUserData(data);
        return data;
      }

      setUserData(null);
      return null;
    } catch (error) {
      console.error(error);
      setLoadError(
        getUserFacingError(
          error,
          "Unable to load your dashboard. Pull to refresh or try again."
        )
      );
      return null;
    }
  };

  const loadOfficialPicks = async (
    currentUser = auth.currentUser
  ) => {
    if (
      !currentUser ||
      isAdminUser(currentUser)
    ) {
      setOfficialPicks(null);
      setOfficialPicksLoading(
        false
      );
      return;
    }

    setOfficialPicksLoading(true);

    try {
      const userDoc = await getDoc(
        doc(
          db,
          "users",
          currentUser.uid
        )
      );

      const data =
        userDoc.exists()
          ? userDoc.data()
          : null;

      if (
        !hasConfirmedOfficialPicks(
          data
        )
      ) {
        setOfficialPicks(null);
        return;
      }

      const picks =
        await getOfficialLeagueMemberPicks(
          {
            uid: currentUser.uid,
            email:
              currentUser.email,
            officialLeagueId:
              data?.officialLeagueId,
          }
        );

      setOfficialPicks(picks);
    } catch (error) {
      console.error(
        "[Dashboard] official picks load failed",
        error
      );
      setOfficialPicks(null);
    } finally {
      setOfficialPicksLoading(
        false
      );
    }
  };

  const loadLeagues = async (
    currentUser = auth.currentUser
  ) => {
    setLoading(true);
    setLoadError(null);

    try {
      if (!currentUser) {
        setLeagueSummaries([]);
        return;
      }

      if (!isAdminUser(currentUser)) {
        const membership =
          await ensureOfficialLeagueMembership(
            {
              uid: currentUser.uid,
              email:
                currentUser.email,
            }
          );

        if (membership.message) {
          if (!isBetaMode) {
            setFlagshipMessage(
              membership.message
            );
            sessionStorage.setItem(
              "flagshipMembershipMessage",
              membership.message
            );
          }
        } else {
          const storedMessage =
            sessionStorage.getItem(
              "flagshipMembershipMessage"
            );

          if (storedMessage && !isBetaMode) {
            setFlagshipMessage(
              storedMessage
            );
          }
        }
      }

      const [
        allLeaguesSnapshot,
        ownedLeaguesSnapshot,
      ] = await Promise.all([
        getDocs(
          collection(db, "leagues")
        ),
        getDocs(
          query(
            collection(
              db,
              "leagues"
            ),
            where(
              "ownerId",
              "==",
              currentUser.uid
            )
          )
        ),
      ]);

      const leagueMap = new Map();

      for (const leagueDoc of allLeaguesSnapshot.docs) {
        leagueMap.set(
          leagueDoc.id,
          {
            id: leagueDoc.id,
            ...leagueDoc.data(),
          }
        );
      }

      for (const leagueDoc of ownedLeaguesSnapshot.docs) {
        leagueMap.set(
          leagueDoc.id,
          {
            id: leagueDoc.id,
            ...leagueDoc.data(),
          }
        );
      }

      const allLeagues = Array.from(
        leagueMap.values()
      );

      console.log(
        "[Dashboard] leagues found",
        allLeagues.map(
          (league) => ({
            id: league.id,
            leagueName:
              league.leagueName,
            owner: league.owner,
            ownerId:
              league.ownerId,
            members:
              league.members,
            status:
              league.status ??
              null,
          })
        )
      );

      const userLeagues =
        allLeagues.filter(
          (league) =>
            isLeagueActive(league) &&
            isUserLeagueMember(
              league,
              {
                email:
                  currentUser.email,
                uid: currentUser.uid,
              }
            )
        );

      console.log(
        "[Dashboard] user leagues after filter",
        userLeagues.length,
        userLeagues.map(
          (league) => ({
            id: league.id,
            leagueName:
              league.leagueName,
            matchedBy: {
              membersArray:
                league.members?.some(
                  (memberEmail) =>
                    normalizeMemberEmail(
                      memberEmail
                    ) ===
                    normalizeMemberEmail(
                      currentUser.email
                    )
                ),
              ownerEmail:
                normalizeMemberEmail(
                  league.owner
                ) ===
                normalizeMemberEmail(
                  currentUser.email
                ),
              ownerId:
                league.ownerId ===
                currentUser.uid,
            },
          })
        )
      );

      if (
        allLeagues.length > 0 &&
        userLeagues.length === 0
      ) {
        console.warn(
          "[Dashboard] leagues exist in Firestore but none matched current user",
          {
            uid: currentUser.uid,
            email: currentUser.email,
          }
        );
      }

      const summaries = [];

      for (const league of userLeagues) {
        try {
          const summary =
            await buildLeagueSummary(
              league,
              currentUser
            );
          summaries.push(summary);
        } catch (error) {
          console.error(
            "[Dashboard] failed to load league summary",
            {
              leagueId: league.id,
              code: error?.code,
              message:
                error?.message,
            },
            error
          );

          summaries.push({
            id: league.id,
            leagueName:
              league.leagueName ||
              "Unknown League",
            leagueType:
              league.leagueType ||
              "standard",
            placement: 999,
            totalPoints: 0,
            weeklyMvpCount: 0,
            secTeam: null,
            bigTenTeam: null,
            accTeam: null,
            big12Team: null,
            g5Team: null,
            armyScore: null,
            navyScore: null,
          });
        }
      }

      summaries.sort(
        (a, b) =>
          a.placement -
          b.placement
      );

      const mvpMap = {};

      await Promise.all(
        summaries.map(
          async (league) => {
            try {
              const mvpQuery =
                query(
                  collection(
                    db,
                    "leagues",
                    league.id,
                    "weeklyMVPs"
                  ),
                  orderBy(
                    "week",
                    "desc"
                  ),
                  limit(1)
                );

              const mvpSnapshot =
                await getDocs(
                  mvpQuery
                );

              if (
                mvpSnapshot.empty
              ) {
                return;
              }

              const mvpData =
                normalizeWeeklyMvpRecord(
                  mvpSnapshot.docs[0].data()
                );

              if (
                isUserWeeklyMvpWinner(
                  mvpData,
                  currentUser.uid
                )
              ) {
                mvpMap[
                  league.id
                ] = mvpData;
              }
            } catch (error) {
              console.error(
                "[Dashboard] MVP load failed",
                {
                  leagueId:
                    league.id,
                  code: error?.code,
                  message:
                    error?.message,
                }
              );
            }
          }
        )
      );

      setLeagueMVPs(mvpMap);

      setLeagueSummaries(
        summaries
      );
    } catch (error) {
      console.error(
        "[Dashboard] loadLeagues failed",
        error
      );
      setLoadError(
        getUserFacingError(
          error,
          "Unable to load your leagues. Please try again."
        )
      );
      setLeagueSummaries([]);
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = isAdminUser(
    auth.currentUser
  );

  const user = {
    ...userData,
    email:
      auth.currentUser?.email,
  };

  const canCreate =
    canCreateLeague(user);

  const isLeagueOwner =
    userData?.isLeagueOwner ||
    userData?.ownerStatus ===
      "Approved" ||
    false;

  const isApprovedOwner =
    userData?.ownerStatus ===
      "Approved" &&
    userData?.isLeagueOwner ===
      true;

  const ownerPlan =
    userData?.ownerPlan || "None";

  const bestRank =
    leagueSummaries.reduce((best, league) => {
      if (
        league.placement < 999 &&
        (best === null || league.placement < best)
      ) {
        return league.placement;
      }
      return best;
    }, null);

  const totalPoints = leagueSummaries.reduce(
    (sum, league) => sum + (league.totalPoints || 0),
    0
  );

  const totalMvpAwards =
    leagueSummaries.reduce(
      (sum, league) =>
        sum +
        (league.weeklyMvpCount || 0),
      0
    );

  const hasOfficialIdentity =
    !isAdmin &&
    hasConfirmedOfficialPicks(
      userData
    );

  const officialLeagueSummary =
    leagueSummaries.find(
      (league) =>
        league.id ===
        officialPicks?.leagueId
    ) || null;

  const heroRank =
    hasOfficialIdentity &&
    officialLeagueSummary?.placement <
      999
      ? officialLeagueSummary.placement
      : bestRank;

  const heroPoints =
    hasOfficialIdentity &&
    officialLeagueSummary
      ? officialLeagueSummary.totalPoints
      : totalPoints;

  const otherLeagues =
    leagueSummaries.filter(
      (league) =>
        league.id !==
          officialPicks?.leagueId &&
        !isOfficialLeague(league)
    );

  return (
    <AppShell>
      {!isAdmin && (
        <PublicLaunchBanner
          userData={userData}
        />
      )}
      {flashMessage && (
        <div
          className={`sd-alert sd-alert--${
            flashMessage.tone ===
            "success"
              ? "success"
              : flashMessage.tone ===
                  "warning"
                ? "warning"
                : "error"
          }`}
        >
          {flashMessage.message}
        </div>
      )}
      {loadError && (
        <div className="sd-alert sd-alert--error">
          {loadError}
        </div>
      )}
      <StadiumHero
        username={userData?.username}
        uid={auth.currentUser?.uid}
        totalPoints={heroPoints}
        bestRank={heroRank}
        mvpAwards={totalMvpAwards}
        primaryLeague={
          officialLeagueSummary ||
          leagueSummaries[0] ||
          null
        }
        hasOfficialIdentity={
          hasOfficialIdentity
        }
        officialPicks={officialPicks}
        officialPicksLoading={
          officialPicksLoading
        }
        isAdmin={isAdmin}
        loading={loading}
        canCreate={canCreate}
        onCreateLeague={() =>
          navigate("/create-league")
        }
        onUpgrade={() =>
          navigate("/upgrade-plan")
        }
        onLeagues={() => {
          navigate("/leagues");
        }}
        onLeaderboard={() => {
          if (officialPicks?.leagueId) {
            navigate(
              `/league/${officialPicks.leagueId}`
            );
            return;
          }

          if (leagueSummaries.length > 0) {
            navigate(
              `/league/${leagueSummaries[0].id}`
            );
          } else {
            navigate("/join-league");
          }
        }}
        onProfile={() =>
          navigate("/profile")
        }
        onAdminManage={() =>
          navigate("/admin-dashboard")
        }
      />

      <div className="sd-dashboard-mobile-only sd-dashboard-mobile-below">
        <MobileOtherLeaguesList
          leagues={otherLeagues}
          loading={loading}
          onOpenLeague={(leagueId) =>
            navigate(
              `/league/${leagueId}`
            )
          }
        />
        {!isAdmin && (
          <UpcomingGamesBoard
            officialPicks={officialPicks}
            compact
          />
        )}
        <SeasonCountdown compact />
        {!isAdmin && (
        <article className="sd-m-dash-card sd-m-dash-card--season">
          <p className="sd-m-dash-card__title">
            🏆 2026 Season
          </p>
          <p className="sd-m-dash-card__meta">
            5 teams · Max 20 pts/week · Army/Navy
            tiebreaker
          </p>
        </article>
        )}
      </div>

      <div className="sd-stadium-panel sd-stack sd-stack--lg sd-dashboard-desktop-only">
        <SeasonCountdown />
        <RosterLockStatus />

        {flagshipMessage &&
          !isBetaMode && (
          <div className="sd-alert sd-alert--warning">
            {flagshipMessage}
          </div>
        )}

        {!isAdmin && (
        <Card title="🏆 2026 Season Information">
          <p className="sd-text">
            Season Opens:{" "}
            <strong>August 29, 2026</strong>
          </p>
          <p className="sd-text">
            Select 5 Teams: SEC · Big Ten · ACC · Big 12 · Group of 5
          </p>
          <p className="sd-text sd-text--muted">
            Army vs Navy score prediction serves as the season tiebreaker.
          </p>
          <p className="sd-text sd-text--muted sd-text--sm">
            Maximum 4 points per team · Maximum 20 points per player per week
          </p>
        </Card>
        )}

        {isBetaMode && !isAdmin && (
          <BetaTesterBadge />
        )}

        {isLeagueOwner && !isAdmin && !isBetaMode && (
          <Badge variant="gold">
            👑 Approved League Owner
          </Badge>
        )}

        <div className="sd-action-bar">
          {!isApprovedOwner &&
            !isAdmin &&
            shouldShowPaywalls() && (
            <Button
              variant="gold"
              onClick={() =>
                navigate("/owner-application")
              }
            >
              👑 Apply To Become League Owner
            </Button>
          )}

          {isApprovedOwner &&
            !isAdmin &&
            shouldShowPaywalls() && (
            <Card
              title="Manage Owner Plan"
              style={{ minWidth: "260px" }}
            >
              <p className="sd-text">
                Current Plan: <strong>{ownerPlan}</strong>
              </p>
              <Button
                variant="primary"
                onClick={() =>
                  navigate("/upgrade-plan")
                }
              >
                Upgrade Plan
              </Button>
            </Card>
          )}

          {isAdmin && (
            <Button
              variant="gold"
              onClick={() =>
                navigate("/create-league")
              }
            >
              ➕ Create Admin League
            </Button>
          )}

          {canCreate && !isAdmin && (
            <Button
              variant="primary"
              onClick={() =>
                navigate("/create-league")
              }
            >
              ➕ Create League
            </Button>
          )}

          {!isAdmin && (
            <Button
              variant="secondary"
              onClick={() =>
                navigate("/join-league")
              }
            >
              🤝 Join League
            </Button>
          )}

          {!isAdmin && (
            <Button
              variant="secondary"
              onClick={() =>
                navigate("/history")
              }
            >
              📈 My History
            </Button>
          )}

          {!isAdmin && (
            <Button
              variant="ghost"
              onClick={() =>
                navigate("/feedback")
              }
            >
              💬 Submit Feedback
            </Button>
          )}

          {isAdmin && (
            <Button
              variant="secondary"
              onClick={() =>
                navigate("/admin/feedback")
              }
            >
              📋 Feedback Queue
            </Button>
          )}

          {isAdmin && (
            <>
              <Button
                variant="secondary"
                onClick={() =>
                  navigate("/admin-scoring")
                }
              >
                📊 Admin Scoring
              </Button>
              <Button
                variant="gold"
                onClick={() =>
                  navigate("/admin-dashboard")
                }
              >
                👑 Admin Dashboard
              </Button>
            </>
          )}
        </div>

        <hr className="sd-divider" />

        <section id="dashboard-leagues">
          <SectionHeader
            title="My Leagues"
            subtitle="Tap a league to view standings and activity"
            badge={
              <Badge variant="navy">
                {leagueSummaries.length} league
                {leagueSummaries.length !== 1 ? "s" : ""}
              </Badge>
            }
            delay={0.05}
          />

          {loading && (
            <div className="sd-section-loading">
              <Logo
                size="inline"
                loading
              />
              <p className="sd-text sd-text--muted sd-text--sm">
                Loading leagues...
              </p>
            </div>
          )}

          {!loading &&
            leagueSummaries.length === 0 && (
              <Card>
                <p className="sd-text">
                  You have not joined any leagues yet.
                </p>
                <p className="sd-text sd-text--muted">
                  Join a league with a league code.
                </p>
                <Button
                  variant="primary"
                  onClick={() =>
                    navigate("/join-league")
                  }
                  style={{
                    marginTop: "var(--sd-space-md)",
                  }}
                >
                  Join a League
                </Button>
              </Card>
            )}

          <div className="sd-grid sd-grid--2">
            {leagueSummaries.map((league, index) => (
              <RankLeagueCard
                key={league.id}
                league={league}
                index={index}
                placementLabel={formatPlacement(
                  league.placement
                )}
                showBigChallenge={isSeasonLongLeague(
                  league
                )}
                mvpData={
                  leagueMVPs[league.id]
                }
                onOpen={() =>
                  navigate(
                    `/league/${league.id}`
                  )
                }
              />
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}