import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import OwnerPlanPricingCards from "../components/owner/OwnerPlanPricingCards";
import { OWNER_PLAN_UPGRADE_NOTE } from "../data/ownerPlans";

import {
  getPlanLimits,
  canCreateLeague,
  canCreatePublicLeague,
  canCreateBigChallengeLeague,
  getEffectivePlanLimits,
} from "../utils/planPermissions";
import { useAppBetaMode } from "../hooks/useAppBetaMode";
import SubscriptionUpgradeModal from "../components/subscription/SubscriptionUpgradeModal";
import BetaTesterBadge from "../components/common/BetaTesterBadge";
import { isAdminUser } from "../utils/admin";
import {
  addLeagueActivity,
  getUsernameForUser,
} from "../utils/leagueActivity";
import {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
} from "../utils/subscriptionAnalytics";
import {
  getUserFacingError,
} from "../utils/userFacingError";
import {
  LEAGUE_TYPE_STANDARD,
  LEAGUE_TYPE_SEASON_LONG,
} from "../utils/leagueTypes";
import {
  buildLeagueNameFields,
  assertLeagueNameAvailable,
  isLeagueActive,
} from "../utils/leagueNameUniqueness";
import {
  getFlagshipLeagueFields,
  syncFlagshipLeagueSetting,
  isFlagshipLeague,
} from "../utils/flagshipLeague";
import LeagueNameField from "../components/LeagueNameField";
import {
  createMemberJoinPayload,
} from "../utils/memberJoinMetadata";
import { useSystemMode } from "../hooks/useSystemMode";

export default function CreateLeague() {
  const navigate = useNavigate();
  const { currentWeek, mode } =
    useSystemMode();
  const { isBetaMode } =
    useAppBetaMode();
  const [leagueName, setLeagueName] =
    useState("");

  const [isPublic, setIsPublic] =
    useState(false);

  const [leagueFormat,
    setLeagueFormat] =
    useState(
      LEAGUE_TYPE_STANDARD
    );

  const [message, setMessage] =
    useState("");

  const [userData, setUserData] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [leagueCount, setLeagueCount] =
    useState(0);

  const [
    showUpgradeModal,
    setShowUpgradeModal,
  ] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userDoc = await getDoc(
        doc(
          db,
          "users",
          auth.currentUser.uid
        )
      );

      if (userDoc.exists()) {
        const user =
          userDoc.data();

        setUserData(user);

        const ownerQuery =
          query(
            collection(db, "leagues"),
            where(
              "owner",
              "==",
              auth.currentUser.email
            )
          );

        const ownerSnapshot =
          await getDocs(
            ownerQuery
          );

        setLeagueCount(
          ownerSnapshot.docs.filter(
            (leagueDoc) =>
              isLeagueActive(
                leagueDoc.data()
              )
          ).length
        );
      }
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  const createLeague =
    async (e) => {
      e.preventDefault();

      try {
        const user = {
          ...userData,
          email:
            auth.currentUser
              ?.email,
        };

        const isAdmin =
          isAdminUser(user);

        if (
          !canCreateLeague(
            user,
            leagueCount
          )
        ) {
          setShowUpgradeModal(true);
          return;
        }

        const limits =
          getEffectivePlanLimits(user);

        if (
          !isAdmin &&
          leagueCount >=
            limits.maxLeagues
        ) {
          const maxLeaguesDisplay =
            limits.maxLeagues ===
            999999
              ? "Unlimited"
              : limits.maxLeagues;

          setMessage(
            `You have reached your ${userData.ownerPlan} plan limit of ${maxLeaguesDisplay} leagues.`
          );
          return;
        }

        if (
          leagueFormat ===
            LEAGUE_TYPE_SEASON_LONG &&
          userData?.ownerPlan ===
            "Elite" &&
          !isAdmin
        ) {
          let bigChallengeCount = 0;

          try {
            const ownerLeaguesSnapshot =
              await getDocs(
                query(
                  collection(
                    db,
                    "leagues"
                  ),
                  where(
                    "ownerId",
                    "==",
                    auth.currentUser.uid
                  )
                )
              );

            bigChallengeCount =
              ownerLeaguesSnapshot.docs.filter(
                (leagueDoc) =>
                  isLeagueActive(
                    leagueDoc.data()
                  ) &&
                  leagueDoc.data()
                    .leagueType ===
                    LEAGUE_TYPE_SEASON_LONG
              ).length;
          } catch {
            const ownerLeaguesSnapshot =
              await getDocs(
                query(
                  collection(
                    db,
                    "leagues"
                  ),
                  where(
                    "owner",
                    "==",
                    auth.currentUser.email
                  )
                )
              );

            bigChallengeCount =
              ownerLeaguesSnapshot.docs.filter(
                (leagueDoc) =>
                  isLeagueActive(
                    leagueDoc.data()
                  ) &&
                  leagueDoc.data()
                    .leagueType ===
                    LEAGUE_TYPE_SEASON_LONG
              ).length;
          }

          if (
            !canCreateBigChallengeLeague(
              user,
              bigChallengeCount
            )
          ) {
            setMessage(
              "Elite owners may only create one Big Challenge league."
            );
            return;
          }
        }

        const nameValidationOptions =
          {
            bypassReservedNames:
              isAdmin,
          };

        const trimmedLeagueName =
          await assertLeagueNameAvailable(
            leagueName,
            null,
            nameValidationOptions
          );

        const leagueCode =
          Math.random()
            .toString(36)
            .substring(2, 8)
            .toUpperCase();

        const ownerEmail =
          auth.currentUser.email;
        const ownerUid =
          auth.currentUser.uid;
        const ownerUsername =
          await getUsernameForUser(
            ownerUid,
            "Player"
          );

        const leaguePayload = {
          ...buildLeagueNameFields(
            trimmedLeagueName,
            nameValidationOptions
          ),

          leagueCode,

          owner: ownerEmail,

          ownerId: ownerUid,

          ownerUsername,

          ownerEmail,

          ownerPlan:
            isAdmin
              ? "Admin"
              : userData.ownerPlan,

          members: [
            ownerEmail,
          ],

          memberLimit:
            isAdmin
              ? 999999
              : limits.maxMembers,

          isPublic:
            canCreatePublicLeague(
              user
            ) && isPublic,

          requiresApproval:
            canCreatePublicLeague(
              user
            ) && isPublic,

          createdByAdmin:
            isAdmin,

          isAdminLeague:
            isAdmin,

          leagueType:
            leagueFormat,

          ...getFlagshipLeagueFields(
            trimmedLeagueName
          ),

          entryType:
            "Free",

          createdAt:
            serverTimestamp(),
        };

        console.log(
          "[CreateLeague] writing league document",
          leaguePayload
        );

        const leagueRef =
          await addDoc(
            collection(
              db,
              "leagues"
            ),
            leaguePayload
          );

        console.log(
          "[CreateLeague] league created",
          {
            leagueId: leagueRef.id,
            path: `leagues/${leagueRef.id}`,
            owner: ownerEmail,
            ownerId: ownerUid,
            members:
              leaguePayload.members,
          }
        );

        const memberDocPath = `leagues/${leagueRef.id}/members/${ownerUid}`;
        const memberPayload = {
          email: ownerEmail,
          username:
            await getUsernameForUser(
              ownerUid,
              "Player"
            ),
          totalPoints: 0,
          ...createMemberJoinPayload({
            currentWeek,
            mode,
            firstEligibleWeek: 1,
          }),
        };

        await setDoc(
          doc(
            db,
            "leagues",
            leagueRef.id,
            "members",
            ownerUid
          ),
          memberPayload,
          { merge: true }
        );

        console.log(
          "[CreateLeague] member document created",
          {
            path: memberDocPath,
            ...memberPayload,
          }
        );

        const username =
          ownerUsername;

        await addLeagueActivity(
          leagueRef.id,
          "league_created",
          username,
          "Created the league"
        );

        if (
          isFlagshipLeague({
            leagueName:
              trimmedLeagueName,
          })
        ) {
          await syncFlagshipLeagueSetting(
            leagueRef.id
          );
        }

        setMessage(
          `League Created Successfully! Code: ${leagueCode}`
        );

        await trackSubscriptionEvent(
          SUBSCRIPTION_ANALYTICS_EVENTS.CREATE_LEAGUE,
          {
            ...userData,
            uid: ownerUid,
          }
        );

        setLeagueName("");

        loadUser();

        navigate(
          `/league/${leagueRef.id}/overview`,
          { replace: true }
        );
      } catch (error) {
        console.error(error);

        setMessage(
          getUserFacingError(
            error,
            "Unable to create your league. Please try again."
          )
        );
      }
    };

  if (loading) {
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        Loading...
      </div>
    );
  }

  const user = {
    ...userData,
    email:
      auth.currentUser?.email,
  };

  const isAdmin =
    isAdminUser(user);

  const blockedFromCreating =
    !isAdmin &&
    !canCreateLeague(
      user,
      leagueCount
    );

  if (blockedFromCreating) {
    return (
      <div
        style={{
          maxWidth: "700px",
          margin: "50px auto",
          textAlign: "center",
        }}
      >
        <PageNav />

        <h1>
          Become a League Owner
        </h1>

        <p>
          Create and manage your own
          Saturday Dynasty leagues.
          Upgrade to an owner plan to
          get started.
        </p>

        <SubscriptionUpgradeModal
          isOpen
          onClose={() =>
            navigate("/dashboard")
          }
          userData={userData}
          currentPlan={
            userData?.ownerPlan ||
            null
          }
        />
      </div>
    );
  }

  const limits =
    getEffectivePlanLimits({
      ...userData,
      email:
        auth.currentUser?.email,
    });

  const maxLeaguesDisplay =
    limits.maxLeagues === 999999
      ? "Unlimited"
      : limits.maxLeagues;

  const maxMembersDisplay =
    limits.maxMembers === 999999
      ? "Unlimited"
      : limits.maxMembers;

  return (
    <div
      style={{
        maxWidth: "700px",
        margin: "50px auto",
        textAlign: "center",
      }}
    >
      <PageNav />

      <h1>
        {isAdmin
          ? "🛡 Create Admin League"
          : "🏈 Create League"}
      </h1>

      {isBetaMode && !isAdmin && (
        <div
          style={{
            marginBottom: "16px",
          }}
        >
          <BetaTesterBadge />
        </div>
      )}

      {isAdmin && (
        <p
          style={{
            color: "#b8860b",
            fontWeight: "bold",
          }}
        >
          Admin override active — no owner
          approval, plan limits, Big
          Challenge restrictions, or
          reserved-name limits apply.
        </p>
      )}

      <h3>
        Current Plan:{" "}
        {isAdmin
          ? "Admin (Unlimited)"
          : userData?.ownerPlan}
      </h3>

      {isAdmin && (
        <p>
          Unlimited standard and Big
          Challenge leagues · Unlimited
          members per league
        </p>
      )}

      {!isAdmin && (
        <>
          <p>
            Leagues Used:{" "}
            {leagueCount} /{" "}
            {maxLeaguesDisplay}
          </p>

          <p>
            Member Limit Per League:{" "}
            {maxMembersDisplay}
          </p>
        </>
      )}

      <form
        onSubmit={
          createLeague
        }
      >
        <LeagueNameField
          value={leagueName}
          onChange={(event) =>
            setLeagueName(
              event.target.value
            )
          }
        />

        <br />
        <br />

        <h3>
          League Type
        </h3>

        <label
          style={{
            display: "block",
            marginBottom: "8px",
          }}
        >
          <input
            type="radio"
            name="leagueFormat"
            value={
              LEAGUE_TYPE_STANDARD
            }
            checked={
              leagueFormat ===
              LEAGUE_TYPE_STANDARD
            }
            onChange={() =>
              setLeagueFormat(
                LEAGUE_TYPE_STANDARD
              )
            }
          />{" "}
          Standard
        </label>

        <label
          style={{
            display: "block",
            marginBottom:
              "16px",
          }}
        >
          <input
            type="radio"
            name="leagueFormat"
            value={
              LEAGUE_TYPE_SEASON_LONG
            }
            checked={
              leagueFormat ===
              LEAGUE_TYPE_SEASON_LONG
            }
            onChange={() =>
              setLeagueFormat(
                LEAGUE_TYPE_SEASON_LONG
              )
            }
          />{" "}
          Big Challenge (Season
          Long)
        </label>

        {canCreatePublicLeague(
          user
        ) && (
          <>
            <label>
              <input
                type="checkbox"
                checked={
                  isPublic
                }
                onChange={(e) =>
                  setIsPublic(
                    e.target
                      .checked
                  )
                }
              />{" "}
              Public League
            </label>

            <br />
            <br />
          </>
        )}

        <button
          type="submit"
        >
          {isAdmin
            ? "Create Admin League"
            : "Create League"}
        </button>
      </form>

      <br />

      <h3 className="sd-owner-application__message" style={{ whiteSpace: "pre-line" }}>
        {message}
      </h3>

      {!isAdmin && !isBetaMode && (
        <>
          <hr />

          <OwnerPlanPricingCards />

          <div className="sd-pricing-upgrade">
            <p className="sd-pricing-upgrade__text">
              {OWNER_PLAN_UPGRADE_NOTE}
            </p>
          </div>
        </>
      )}

      <SubscriptionUpgradeModal
        isOpen={showUpgradeModal}
        onClose={() =>
          setShowUpgradeModal(false)
        }
        userData={userData}
        currentPlan={
          userData?.ownerPlan || null
        }
      />
    </div>
  );
}