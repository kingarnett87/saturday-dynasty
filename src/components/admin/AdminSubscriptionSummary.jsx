import { useEffect, useState } from "react";

import { collection, getDocs } from "firebase/firestore";

import { db } from "../../firebase";
import { loadSubscriptionStats } from "../../utils/subscriptionAdminStats";

function StatCard({
  label,
  value,
}) {
  return (
    <div className="sd-status-card">
      <p className="sd-status-card__label">
        {label}
      </p>
      <p className="sd-status-card__value">
        {value}
      </p>
    </div>
  );
}

export default function AdminSubscriptionSummary({
  refreshKey = 0,
}) {
  const [stats, setStats] =
    useState(null);
  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadStats = async () => {
      setLoading(true);

      try {
        const snapshot =
          await getDocs(
            collection(db, "users")
          );
        const users =
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
        const data =
          loadSubscriptionStats(
            users
          );

        if (!cancelled) {
          setStats(data);
        }
      } catch (error) {
        console.error(error);
      }

      if (!cancelled) {
        setLoading(false);
      }
    };

    loadStats();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  if (loading) {
    return (
      <div className="sd-card">
        <h2 className="sd-heading sd-heading--md">
          Subscription Summary
        </h2>
        <p className="sd-text sd-text--muted">
          Loading subscription stats...
        </p>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <div className="sd-card sd-card--gold">
      <h2 className="sd-heading sd-heading--md">
        Subscription Summary
      </h2>

      <div className="sd-control-grid sd-admin-subscription-grid">
        <StatCard
          label="Total Users"
          value={stats.totalUsers}
        />
        <StatCard
          label="Free Users"
          value={stats.freeUsers}
        />
        <StatCard
          label="Basic Owners"
          value={stats.basicOwners}
        />
        <StatCard
          label="Premium Owners"
          value={stats.premiumOwners}
        />
        <StatCard
          label="Pro Owners"
          value={stats.proOwners}
        />
        <StatCard
          label="Elite Owners"
          value={stats.eliteOwners}
        />
        <StatCard
          label="Monthly Signups"
          value={stats.monthlySignups}
        />
        <StatCard
          label="Annual Revenue"
          value={`$${stats.annualRevenue}`}
        />
        <StatCard
          label="Pending Cancellations"
          value={
            stats.pendingCancellations
          }
        />
      </div>
    </div>
  );
}
