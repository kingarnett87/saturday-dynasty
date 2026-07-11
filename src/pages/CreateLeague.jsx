import { useState, useEffect } from "react";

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

import {
  getPlanLimits,
  canCreateLeague,
  canCreatePublicLeague,
  canCreateBigChallengeLeague,
  isAdminUser
} from "../utils/planPermissions";
import {
  addLeagueActivity,
  getUsernameForUser,
} from "../utils/leagueActivity";
import {
  LEAGUE_TYPE_STANDARD,
  LEAGUE_TYPE_SEASON_LONG,
} from "../utils/leagueTypes";

export default function CreateLeague() {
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
          ownerSnapshot.size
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
          !canCreateLeague(user)
        ) {
          setMessage(
            "You must be an approved League Owner."
          );
          return;
        }

        const limits =
          getPlanLimits(
            userData?.ownerPlan
          );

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

        const leagueCode =
          Math.random()
            .toString(36)
            .substring(2, 8)
            .toUpperCase();

        const leagueRef =
          await addDoc(
            collection(
              db,
              "leagues"
            ),
            {
              leagueName,

              leagueCode,

              owner:
                auth.currentUser
                  .email,

              ownerId:
                auth.currentUser
                  .uid,

              ownerPlan:
                isAdmin
                  ? "Admin"
                  : userData.ownerPlan,

              members: [
                auth.currentUser
                  .email,
              ],

              memberLimit:
                isAdmin
                  ? 999999
                  : limits.maxMembers,

              isPublic:
                isAdmin
                  ? true
                  : canCreatePublicLeague(
                      user
                    ) && isPublic,

              requiresApproval:
                isAdmin
                  ? true
                  : canCreatePublicLeague(
                      user
                    ) && isPublic,

              isAdminLeague:
                isAdmin,

              leagueType:
                leagueFormat,

              entryType:
                "Free",

              createdAt:
                serverTimestamp(),
            }
          );

        await setDoc(
          doc(
            db,
            "leagues",
            leagueRef.id,
            "members",
            auth.currentUser.uid
          ),
          {
            email:
              auth.currentUser.email,
            totalPoints: 0,
          },
          { merge: true }
        );

        const username =
          await getUsernameForUser(
            auth.currentUser.uid,
            auth.currentUser.email
          );

        await addLeagueActivity(
          leagueRef.id,
          "league_created",
          username,
          "Created the league"
        );

        setMessage(
          `League Created Successfully! Code: ${leagueCode}`
        );

        setLeagueName("");

        loadUser();
      } catch (error) {
        console.error(error);

        setMessage(
          error.message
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

  if (!canCreateLeague(user)) {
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
          League Owner Approval Required
        </h1>

        <p>
          You must be an approved
          League Owner before
          creating leagues.
        </p>

        <p>
          Applications are reviewed
          within 24 hours.
        </p>
      </div>
    );
  }

  const limits =
    getPlanLimits(
      userData?.ownerPlan
    );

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
        🏈 Create League
      </h1>

      <h3>
        Current Plan:{" "}
        {isAdmin
          ? "Admin"
          : userData?.ownerPlan}
      </h3>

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
        <input
          type="text"
          placeholder="League Name"
          value={leagueName}
          onChange={(e) =>
            setLeagueName(
              e.target.value
            )
          }
          required
          style={{
            width: "300px",
            padding: "10px",
          }}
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
          Create League
        </button>
      </form>

      <br />

      <h3>{message}</h3>

      <hr />

      <h2>
        Owner Plans
      </h2>

      <p>
        <strong>
          Basic
        </strong>
        <br />
        Free
        <br />
        1 League
        <br />
        10 Members
        <br />
        Private Only
      </p>

      <p>
        <strong>
          Premium
        </strong>
        <br />
        $5 Per Year
        <br />
        5 Leagues
        <br />
        20 Members
        <br />
        Private Only
      </p>

      <p>
        <strong>
          Pro
        </strong>
        <br />
        $25 Per Year
        <br />
        15 Leagues
        <br />
        50 Members
        <br />
        Private Only
      </p>

      <p>
        <strong>
          Elite
        </strong>
        <br />
        $50 Per Year
        <br />
        Unlimited Leagues
        <br />
        Unlimited Members
        <br />
        Public Leagues
        <br />
        Email & Text Invites
      </p>

      <hr />

      <p>
        🚧 Paid Leagues
        Coming Soon
      </p>
    </div>
  );
}