import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import {
  doc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  deleteField,
} from "firebase/firestore";

import {
  sendEmailVerification
} from "firebase/auth";

import { auth, db } from "../firebase";

import PageNav from "../components/PageNav";
import AppShell from "../components/layout/AppShell";
import UsernameChangeSection from "../components/profile/UsernameChangeSection";
import { useSignOut } from "../components/auth/SignOutProvider";
import { Button, Card, Badge, StatCard } from "../components/ui";
import Logo from "../components/common/Logo";
import AppLoading from "../components/common/AppLoading";
import {
  getUserFacingError,
} from "../utils/userFacingError";

import {
  getEffectivePlanLimits,
} from "../utils/planPermissions";
import { useAppBetaMode } from "../hooks/useAppBetaMode";
import BetaTesterBadge from "../components/common/BetaTesterBadge";
import SubscriptionManagementSection from "../components/profile/SubscriptionManagementSection";
import {
  getFoundingOwnerPriceLabel,
} from "../utils/subscriptionAccess";
import {
  getPeakMemberCountFromLeagues,
} from "../utils/subscriptionMetrics";
import {
  ensureOfficialLeagueMembership,
} from "../utils/flagshipLeague";
import {
  getPendingUsernameChangeRequest,
} from "../utils/usernameChangeRequests";

export default function Profile() {
  const { requestSignOut } =
    useSignOut();
  const { isBetaMode } =
    useAppBetaMode();

  const [userData, setUserData] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [loadError, setLoadError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [
    pendingUsernameRequest,
    setPendingUsernameRequest,
  ] = useState(null);

  const [city, setCity] =
    useState("");

  const [state, setState] =
    useState("");

  const [leagueCount, setLeagueCount] =
    useState(0);

  const [
    peakMemberCount,
    setPeakMemberCount,
  ] = useState(0);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    setLoading(true);
    setLoadError("");

    try {
      const currentUser =
        auth.currentUser;

      if (!currentUser) {
        setLoadError(
          "You must be signed in to view your profile."
        );
        return;
      }

      await ensureOfficialLeagueMembership(
        {
          uid: currentUser.uid,
          email: currentUser.email,
        }
      );

      const userDoc = await getDoc(
        doc(
          db,
          "users",
          currentUser.uid
        )
      );

      if (!userDoc.exists()) {
        setLoadError(
          "Profile not found. Please try signing out and back in."
        );
        return;
      }

      const data = userDoc.data();

      setUserData(data);
      setCity(data.city || "");
      setState(data.state || "");

      const pendingRequest =
        await getPendingUsernameChangeRequest(
          currentUser.uid
        );
      setPendingUsernameRequest(
        pendingRequest
      );

      const leagueQuery = query(
        collection(db, "leagues"),
        where(
          "owner",
          "==",
          currentUser.email
        )
      );

      const leagueSnapshot =
        await getDocs(leagueQuery);

      setLeagueCount(
        leagueSnapshot.size
      );
      setPeakMemberCount(
        getPeakMemberCountFromLeagues(
          leagueSnapshot.docs
        )
      );
    } catch (error) {
      console.error(error);
      setLoadError(
        error?.message ||
          "Failed to load profile."
      );
    } finally {
      setLoading(false);
    }
  };

  const dismissNotification =
    async () => {
      try {
        await updateDoc(
          doc(
            db,
            "users",
            auth.currentUser.uid
          ),
          {
            usernameChangeNotification:
              deleteField(),
          }
        );

        setUserData((current) => ({
          ...current,
          usernameChangeNotification:
            null,
        }));
      } catch (error) {
        console.error(error);
      }
    };

  const resendVerification =
    async () => {
      try {
        await sendEmailVerification(
          auth.currentUser
        );

        setMessage(
          "Verification email sent."
        );
      } catch (error) {
        console.error(error);

        setMessage(
          getUserFacingError(
            error,
            "Unable to send verification email."
          )
        );
      }
    };

  const saveProfile =
    async () => {
      try {
        await updateDoc(
          doc(
            db,
            "users",
            auth.currentUser.uid
          ),
          {
            city,
            state,
          }
        );

        setMessage(
          "Profile Updated Successfully"
        );

        loadUser();
      } catch (error) {
        console.error(error);

        setMessage(
          getUserFacingError(
            error,
            "Unable to send verification email."
          )
        );
      }
    };

  if (loading) {
    return (
      <AppShell>
        <AppLoading message="Loading profile..." />
      </AppShell>
    );
  }

  if (!userData) {
    return (
      <AppShell className="sd-page--narrow">
        <PageNav />
        <div className="sd-alert sd-alert--warning">
          {loadError ||
            "Unable to load your profile."}
        </div>
      </AppShell>
    );
  }

  const displayUsername =
    userData.username || "Player";

  const scrollToAccountInfo =
    () => {
      const section =
        document.getElementById(
          "account-info"
        );

      if (section) {
        section.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    };

  const planLimits =
    getEffectivePlanLimits(userData);

  const maxLeaguesDisplay =
    planLimits.maxLeagues === 999999
      ? "Unlimited"
      : planLimits.maxLeagues;

  const maxMembersDisplay =
    planLimits.maxMembers === 999999
      ? "Unlimited"
      : planLimits.maxMembers;

  const notification =
    userData.usernameChangeNotification;

  return (
    <AppShell className="sd-page--narrow">
      <div className="sd-profile-page__nav sd-profile-page__nav--desktop">
        <PageNav />
      </div>

      <h1 className="sd-profile-page-title">
        Profile
      </h1>

      <section className="sd-profile-quick">
        <div className="sd-profile-quick__actions">
          <Button
            variant="secondary"
            onClick={
              scrollToAccountInfo
            }
          >
            Edit Profile
          </Button>
          <Button
            variant="danger"
            onClick={requestSignOut}
          >
            Logout
          </Button>
        </div>
      </section>

      {userData.requiresUsernameChange && (
        <div className="sd-alert sd-alert--warning">
          An administrator requires
          you to request a username
          change.
          {userData.usernameChangeReason && (
            <>
              {" "}
              Reason:{" "}
              {userData.usernameChangeReason}
            </>
          )}
        </div>
      )}

      {notification && (
        <div className="sd-alert sd-alert--info">
          <p className="sd-text">
            {notification}
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={
              dismissNotification
            }
            style={{
              marginTop:
                "var(--sd-space-sm)",
            }}
          >
            Dismiss
          </Button>
        </div>
      )}

      <motion.div
        className="sd-hero sd-hero--stadium sd-profile-hero"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="sd-hero__content">
          <div className="sd-hero__logo-wrap">
            <Logo
              size="page"
              glow
            />
          </div>
          <div className="sd-athlete-header">
            <div className="sd-avatar">
            {displayUsername
              .charAt(0)
              .toUpperCase()}
          </div>
          <div>
            <h1 className="sd-heading sd-heading--hero">
              {displayUsername}
            </h1>
            <p className="sd-text sd-text--muted">
              {city}
              {city && state ? ", " : ""}
              {state}
            </p>
            <div
              className="sd-row"
              style={{ marginTop: "var(--sd-space-sm)" }}
            >
              <Badge variant="gold">
                {userData.ownerPlan || "Free Fan"}
              </Badge>
              {isBetaMode && (
                <BetaTesterBadge />
              )}
              {userData.ownerStatus === "Approved" && (
                <Badge variant="green">
                  Approved Owner
                </Badge>
              )}
            </div>
          </div>
        </div>
        </div>
      </motion.div>

      <div className="sd-stadium-panel sd-stack sd-stack--lg">
        <Card title="Achievements">
          <div className="sd-achievement-grid">
            {userData.ownerStatus === "Approved" && (
              <span className="sd-achievement sd-achievement--premium">👑 League Owner</span>
            )}
            {leagueCount > 0 && (
              <span className="sd-achievement sd-achievement--premium">
                🏆 {leagueCount} League{leagueCount !== 1 ? "s" : ""}
              </span>
            )}
            {auth.currentUser?.emailVerified && (
              <span className="sd-achievement sd-achievement--premium">✅ Verified</span>
            )}
            <span className="sd-achievement sd-achievement--premium">
              More achievements unlock as the season progresses
            </span>
          </div>
        </Card>

        <div className="sd-grid sd-grid--4 sd-profile-stats">
          <StatCard
            label="Leagues"
            value={leagueCount}
            icon="🏆"
            delay={0.05}
          />
          <StatCard
            label="Plan"
            value={
              userData.ownerPlan ||
              "Free"
            }
            icon="📋"
            delay={0.1}
            to="/upgrade-plan"
            actionLabel="Manage Plan →"
          />
          <StatCard
            label="Max Leagues"
            value={maxLeaguesDisplay}
            icon="📊"
            delay={0.15}
          />
          <StatCard
            label="Max Members"
            value={maxMembersDisplay}
            icon="👥"
            delay={0.2}
          />
        </div>

        <Card
          title="Account Information"
          id="account-info"
        >
          <UsernameChangeSection
            userData={userData}
            pendingRequest={
              pendingUsernameRequest
            }
            onRequestSubmitted={(
              requestMessage
            ) => {
              setMessage(requestMessage);
              loadUser();
            }}
          />

          <div className="sd-field">
            <label className="sd-label">City</label>
            <input
              className="sd-input"
              value={city}
              onChange={(e) =>
                setCity(e.target.value)
              }
            />
          </div>
          <div className="sd-field">
            <label className="sd-label">State</label>
            <input
              className="sd-input"
              value={state}
              onChange={(e) =>
                setState(e.target.value)
              }
            />
          </div>
          <Button variant="primary" onClick={saveProfile}>
            Save Changes
          </Button>
          <p className="sd-text sd-text--muted sd-text--sm">
            Member Since:{" "}
            {userData.createdAt
              ?.toDate()
              ?.toLocaleDateString() || "N/A"}
          </p>
        </Card>

        <Card title="Verification Status">
          <p className="sd-text sd-text--sm sd-text--muted">
            Account Email:{" "}
            {auth.currentUser?.email}
          </p>
          {auth.currentUser?.emailVerified ? (
            <Badge variant="green">✅ Email Verified</Badge>
          ) : (
            <>
              <Badge variant="warning">❌ Email Not Verified</Badge>
              <Button
                variant="secondary"
                onClick={resendVerification}
                style={{ marginTop: "var(--sd-space-md)" }}
              >
                Resend Verification
              </Button>
            </>
          )}
        </Card>

        <Card title="Owner Membership">
          <SubscriptionManagementSection
            userData={userData}
            authUser={auth.currentUser}
            leaguesUsed={leagueCount}
            peakMembersUsed={
              peakMemberCount
            }
            onSubscriptionUpdated={
              loadUser
            }
          />
          {userData.foundingOwner && (
            <p
              className="sd-text sd-text--sm sd-text--muted"
              style={{
                marginTop:
                  "var(--sd-space-md)",
              }}
            >
              Founding Owner:{" "}
              {getFoundingOwnerPriceLabel(
                userData
              ) || "Active"}
            </p>
          )}
        </Card>

        <Card title="Career Stats">
          <p className="sd-text sd-text--muted">
            Detailed career stats and season history will appear here as the platform grows.
          </p>
          <div className="sd-achievement-grid" style={{ marginTop: "var(--sd-space-md)" }}>
            <span className="sd-achievement">🏆 League Champion</span>
            <span className="sd-achievement">🔥 Streak</span>
            <span className="sd-achievement">⭐ Founder</span>
            <span className="sd-achievement">👑 MVP Leader</span>
          </div>
          <p className="sd-text sd-text--sm sd-text--muted" style={{ marginTop: "var(--sd-space-md)" }}>
            To reset your password, use Forgot Password on the login screen.
            To delete your account, contact{" "}
            <a href="mailto:support@saturdaydynasty.app">
              support@saturdaydynasty.app
            </a>
            .
          </p>
        </Card>

        {message && (
          <div className="sd-alert sd-alert--info">
            {message}
          </div>
        )}
      </div>
    </AppShell>
  );
}
