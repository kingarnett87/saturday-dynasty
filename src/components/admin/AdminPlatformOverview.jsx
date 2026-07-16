import { useEffect, useState } from "react";

import { loadPlatformStats } from "../../utils/userModeration";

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

export default function AdminPlatformOverview({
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
        const data =
          await loadPlatformStats();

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
          Platform Overview
        </h2>
        <p className="sd-text sd-text--muted">
          Loading platform stats...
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
        Platform Overview
      </h2>

      <div className="sd-control-grid">
        <StatCard
          label="Total Users"
          value={stats.totalUsers}
        />
        <StatCard
          label="Total Owners"
          value={stats.totalOwners}
        />
        <StatCard
          label="Total Leagues"
          value={stats.totalLeagues}
        />
        <StatCard
          label="Active Leagues"
          value={stats.activeLeagues}
        />
        <StatCard
          label="Public Leagues"
          value={stats.publicLeagues}
        />
        <StatCard
          label="Pending Owner Applications"
          value={
            stats.pendingOwnerApplications
          }
        />
        <StatCard
          label="Suspended Users"
          value={
            stats.suspendedUsers
          }
        />
        <StatCard
          label="Open Reports"
          value={
            stats.reportedUsers
          }
        />
        <StatCard
          label="Total Revenue"
          value={`$${stats.totalRevenue}`}
        />
      </div>
    </div>
  );
}
