import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
  setDoc,
  arrayUnion
} from "firebase/firestore";

import { auth, db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import PageNav from "../components/PageNav";
import AppShell from "../components/layout/AppShell";
import Logo from "../components/common/Logo";
import AppLoading from "../components/common/AppLoading";
import { Button, Badge } from "../components/ui";
import OfficialLeagueBadge from "../components/OfficialLeagueBadge";
import OfficialLeagueLabel from "../components/OfficialLeagueLabel";
import { isOfficialLeague } from "../utils/officialLeague";
import {
  addLeagueActivity,
  getUsernameForUser,
} from "../utils/leagueActivity";
import {
  isLeagueActive,
} from "../utils/leagueNameUniqueness";
import {
  getLeagueHomePath,
  isUserLeagueMember,
  resolveLeagueMemberAction,
} from "../utils/leagueMembership";

export default function PublicLeagues() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser =
    user ?? auth.currentUser;

  const [leagues, setLeagues] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    loadPublicLeagues();
  }, []);

  const loadPublicLeagues =
    async () => {
      try {
        const snapshot =
          await getDocs(
            query(
              collection(
                db,
                "leagues"
              ),
              where(
                "isPublic",
                "==",
                true
              )
            )
          );

        const publicLeagues =
          snapshot.docs
            .map((leagueDoc) => ({
              id: leagueDoc.id,
              ...leagueDoc.data(),
            }))
            .filter(
              (league) =>
                isLeagueActive(
                  league
                ) &&
                league.isPublic ===
                true
            );

        publicLeagues.sort(
          (a, b) =>
            a.leagueName.localeCompare(
              b.leagueName
            )
        );

        setLeagues(
          publicLeagues
        );
      } catch (error) {
        console.error(error);
        setMessage(
          error.message
        );
      }

      setLoading(false);
    };

  const joinLeague = async (
    league
  ) => {
    if (!currentUser) {
      return;
    }

    if (
      isUserLeagueMember(
        league,
        {
          email: currentUser.email,
          uid: currentUser.uid,
        }
      )
    ) {
      navigate(
        getLeagueHomePath(league.id)
      );
      return;
    }

    try {
      const memberCount =
        league.members?.length || 0;

      const memberLimit =
        league.memberLimit || 75;

      if (
        memberCount >= memberLimit
      ) {
        setMessage(
          "This league is full."
        );
        return;
      }

      await updateDoc(
        doc(
          db,
          "leagues",
          league.id
        ),
        {
          members: arrayUnion(
            currentUser.email
          ),
        }
      );

      await setDoc(
        doc(
          db,
          "leagues",
          league.id,
          "members",
          currentUser.uid
        ),
        {
          email:
            currentUser.email,
          username:
            await getUsernameForUser(
              currentUser.uid,
              "Player"
            ),
          totalPoints: 0,
        },
        { merge: true }
      );

      const username =
        await getUsernameForUser(
          currentUser.uid,
          "Player"
        );

      await addLeagueActivity(
        league.id,
        "member_joined",
        username,
        "Joined the league"
      );

      setMessage(
        `Successfully joined ${league.leagueName}!`
      );

      setTimeout(() => {
        navigate(
          getLeagueHomePath(league.id)
        );
      }, 1000);
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }
  };

  return (
    <AppShell>
      <PageNav />

      <motion.div
        className="sd-page-brand"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Logo
          size="page"
          glow
        />
        <div>
          <span className="sd-gameday-strip">
            Open Leagues
          </span>
          <h1 className="sd-page-brand__title">
            Public Leagues
          </h1>
          <p className="sd-page-brand__subtitle">
            Browse and join public leagues.
          </p>
        </div>
      </motion.div>

      {loading && (
        <AppLoading message="Loading public leagues..." />
      )}

      {!loading &&
        leagues.length === 0 && (
          <p className="sd-text sd-text--muted">
            No public leagues available.
          </p>
        )}

      <div className="sd-stack">
        {leagues.map((league, index) => {
          const leagueAction =
            resolveLeagueMemberAction(
              league,
              {
                email:
                  currentUser?.email,
                uid: currentUser?.uid,
              }
            );

          return (
          <motion.div
            key={league.id}
            className="sd-league-tile"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06 }}
            whileHover={{ y: -4 }}
          >
            <div className="sd-league-tile__header">
              <h2 className="sd-league-tile__title">
                <span>{league.leagueName}</span>
                {isOfficialLeague(league) && (
                  <>
                    {" "}
                    <OfficialLeagueBadge />
                  </>
                )}
              </h2>
              <div className="sd-row">
                {leagueAction.isMember && (
                  <Badge variant="green">
                    ✓ Member
                  </Badge>
                )}
                <Badge variant="navy">
                  {league.members?.length || 0}
                  /
                  {league.memberLimit === 999999
                    ? "∞"
                    : league.memberLimit}
                </Badge>
              </div>
            </div>

            <p className="sd-league-tile__meta">
              {isOfficialLeague(league) ? (
                <OfficialLeagueLabel />
              ) : (
                <>
                  <strong>Owner:</strong>{" "}
                  {league.ownerUsername ||
                    "League Owner"}
                </>
              )}
            </p>

            <Button
              variant={
                leagueAction.isMember
                  ? "secondary"
                  : "gold"
              }
              onClick={() =>
                joinLeague(league)
              }
              style={{ marginTop: "var(--sd-space-md)" }}
            >
              {leagueAction.buttonLabel}
            </Button>
          </motion.div>
          );
        })}
      </div>

      {message && (
        <div
          className="sd-alert sd-alert--info"
          style={{ marginTop: "var(--sd-space-lg)" }}
        >
          {message}
        </div>
      )}
    </AppShell>
  );
}
