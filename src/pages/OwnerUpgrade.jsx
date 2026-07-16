import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import OwnerPlanPricingCards from "../components/owner/OwnerPlanPricingCards";
import {
  OWNER_PLAN_UPGRADE_NOTE,
} from "../data/ownerPlans";
import {
  getUpgradeablePlans,
} from "../utils/planPermissions";
import {
  requestOwnerPlanUpgrade,
} from "../utils/ownerUpgrade";

export default function OwnerUpgrade() {
  const [userData, setUserData] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [message, setMessage] =
    useState("");

  const [submitting, setSubmitting] =
    useState(false);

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
        setUserData(
          userDoc.data()
        );
      }
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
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

  const isApprovedOwner =
    userData?.ownerStatus ===
      "Approved" &&
    userData?.isLeagueOwner ===
      true;

  if (!isApprovedOwner) {
    return (
      <Navigate to="/dashboard" />
    );
  }

  const currentPlan =
    userData?.ownerPlan || "None";

  const upgradeablePlans =
    getUpgradeablePlans(
      currentPlan
    );

  const requestUpgrade = async (
    requestedPlan
  ) => {
    setSubmitting(true);
    setMessage("");

    try {
      await requestOwnerPlanUpgrade(
        requestedPlan
      );

      setMessage(
        `Upgrade request submitted for ${requestedPlan}. An admin will review it soon.`
      );
    } catch (error) {
      console.error(error);
      setMessage(
        error.message ||
          "Failed to submit upgrade request."
      );
    }

    setSubmitting(false);
  };

  return (
    <div className="sd-owner-application">
      <PageNav />

      <section className="sd-owner-application__hero">
        <h1 className="sd-owner-application__title">
          Owner Plan Upgrades
        </h1>

        <p className="sd-text">
          Owner plans may only move
          upward. Downgrades are not
          allowed.
        </p>

        <p className="sd-text sd-text--muted">
          <strong>
            Current Plan:
          </strong>{" "}
          {currentPlan}
        </p>
      </section>

      <section className="sd-owner-application__section">
        <h2 className="sd-heading sd-heading--lg">
          Available Plans
        </h2>

        <OwnerPlanPricingCards
          selectedPlan={currentPlan}
        />

        <div className="sd-pricing-upgrade">
          <p className="sd-pricing-upgrade__text">
            {OWNER_PLAN_UPGRADE_NOTE}
          </p>
        </div>

        {upgradeablePlans.length > 0 && (
          <div className="sd-owner-upgrade-actions">
            {upgradeablePlans.map(
              (planId) => (
                <button
                  key={planId}
                  type="button"
                  className="sd-btn sd-btn--gold"
                  onClick={() =>
                    requestUpgrade(
                      planId
                    )
                  }
                  disabled={
                    submitting
                  }
                >
                  Request Upgrade
                  to {planId}
                </button>
              )
            )}
          </div>
        )}

        {message && (
          <p className="sd-owner-application__message">
            {message}
          </p>
        )}
      </section>
    </div>
  );
}
