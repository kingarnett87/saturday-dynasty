import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "../firebase";
import PageNav from "../components/PageNav";
import {
  getUpgradeablePlans,
} from "../utils/planPermissions";
import {
  requestOwnerPlanUpgrade,
} from "../utils/ownerUpgrade";

const AVAILABLE_PLANS = [
  {
    name: "Basic",
    price: "Free",
    leagues: "1 League",
    members: "10 Members Per League",
  },
  {
    name: "Premium",
    price: "$5 Per Year",
    leagues: "5 Leagues",
    members: "20 Members Per League",
  },
  {
    name: "Pro",
    price: "$25 Per Year",
    leagues: "15 Leagues",
    members: "50 Members Per League",
  },
  {
    name: "Elite",
    price: "$50 Per Year",
    leagues: "Unlimited Standard + 1 Big Challenge",
    members: "Unlimited Members",
  },
];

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
    <div
      style={{
        maxWidth: "900px",
        margin: "40px auto",
        textAlign: "center",
      }}
    >
      <PageNav />

      <h1>
        Owner Plan Upgrades
      </h1>

      <p>
        Owner plans may only move
        upward. Downgrades are not
        allowed.
      </p>

      <hr />

      <h2>
        Current Plan
      </h2>

      <p>
        <strong>
          Current Plan:
        </strong>{" "}
        {currentPlan}
      </p>

      <hr />

      <h2>
        Available Plans
      </h2>

      {AVAILABLE_PLANS.map(
        (plan) => {
          const isCurrent =
            plan.name ===
            currentPlan;
          const canRequest =
            upgradeablePlans.includes(
              plan.name
            );

          return (
            <div
              key={plan.name}
              style={{
                border:
                  "1px solid #ccc",
                borderRadius:
                  "10px",
                padding:
                  "20px",
                marginBottom:
                  "15px",
              }}
            >
              <h3>
                {plan.name}
                {isCurrent &&
                  " (Current)"}
              </h3>

              <p>
                {plan.price}
              </p>

              <p>
                {plan.leagues}
              </p>

              <p>
                {plan.members}
              </p>

              {canRequest && (
                <button
                  onClick={() =>
                    requestUpgrade(
                      plan.name
                    )
                  }
                  disabled={
                    submitting
                  }
                  style={{
                    marginTop:
                      "10px",
                    padding:
                      "10px 20px",
                    cursor:
                      "pointer",
                  }}
                >
                  Request Upgrade
                  to {plan.name}
                </button>
              )}
            </div>
          );
        }
      )}

      {message && (
        <p
          style={{
            marginTop: "20px",
            fontWeight: "bold",
          }}
        >
          {message}
        </p>
      )}
    </div>
  );
}
