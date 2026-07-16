import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import PageNav from "../components/PageNav";
import Logo from "../components/common/Logo";
import {
  Badge,
  Button,
} from "../components/ui";
import { isAdminUser } from "../utils/admin";
import {
  dismissReport,
  filterReports,
  loadAllReports,
  REPORT_STATUS_OPEN,
  suspendFromReport,
  warnFromReport,
} from "../utils/reportsCenter";
import {
  SUSPENSION_DURATIONS,
} from "../utils/userRoles";
import {
  formatAnnouncementDate,
} from "../utils/formatters";
import { auth } from "../firebase";

const REPORT_FILTERS = [
  { id: "all", label: "All" },
  {
    id: REPORT_STATUS_OPEN,
    label: "Open",
  },
  {
    id: "dismissed",
    label: "Dismissed",
  },
  {
    id: "warned",
    label: "Warned",
  },
  {
    id: "actioned",
    label: "Actioned",
  },
];

export default function AdminReports() {
  const navigate = useNavigate();
  const [reports, setReports] =
    useState([]);
  const [loading, setLoading] =
    useState(true);
  const [activeFilter,
    setActiveFilter] =
    useState("all");
  const [message, setMessage] =
    useState("");
  const [busyId, setBusyId] =
    useState(null);

  useEffect(() => {
    if (
      !isAdminUser(
        auth.currentUser
      )
    ) {
      setLoading(false);
      return;
    }

    const loadReports = async () => {
      try {
        const entries =
          await loadAllReports();
        setReports(entries);
      } catch (error) {
        console.error(error);
        setMessage(error.message);
      }

      setLoading(false);
    };

    loadReports();
  }, []);

  const filteredReports =
    useMemo(
      () =>
        filterReports(
          reports,
          activeFilter
        ),
      [reports, activeFilter]
    );

  const runReportAction = async (
    report,
    action
  ) => {
    const actionKey = `${report.id}-${action}`;
    setBusyId(actionKey);
    setMessage("");

    try {
      const adminEmail =
        auth.currentUser?.email;
      const adminUsername =
        auth.currentUser
          ?.displayName || null;

      if (action === "dismiss") {
        await dismissReport({
          leagueId:
            report.leagueId,
          reportId: report.id,
          adminEmail,
          adminUsername,
        });
      }

      if (action === "warn") {
        await warnFromReport({
          leagueId:
            report.leagueId,
          reportId: report.id,
          targetUserId:
            report.targetUserId ||
            null,
          adminEmail,
          adminUsername,
          notes:
            report.message ||
            report.reason ||
            "",
        });
      }

      if (action === "suspend") {
        if (!report.targetUserId) {
          throw new Error(
            "Report is missing target user ID."
          );
        }

        await suspendFromReport({
          leagueId:
            report.leagueId,
          reportId: report.id,
          targetUserId:
            report.targetUserId,
          reason:
            report.message ||
            report.reason ||
            "Reported behavior",
          durationId: "7d",
          adminEmail,
          adminUsername,
        });
      }

      const refreshed =
        await loadAllReports();
      setReports(refreshed);
      setMessage(
        "Report action completed."
      );
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }

    setBusyId(null);
  };

  if (
    !isAdminUser(
      auth.currentUser
    )
  ) {
    return (
      <div
        style={{
          textAlign: "center",
          marginTop: "50px",
        }}
      >
        <PageNav />
        <h1>Access Denied</h1>
      </div>
    );
  }

  return (
    <div className="sd-admin-page">
      <PageNav showDashboard={false} />

      <div className="sd-page-brand">
        <Logo
          size="page"
          glow
        />
        <div>
          <span className="sd-gameday-strip">
            Reports
          </span>
          <h1 className="sd-page-brand__title">
            Reports Center
          </h1>
          <p className="sd-page-brand__subtitle">
            Review user and league
            reports from across the
            platform.
          </p>
        </div>
      </div>

      <div className="sd-action-bar">
        <Button
          variant="secondary"
          onClick={() =>
            navigate(
              "/admin-dashboard"
            )
          }
        >
          ← Admin Dashboard
        </Button>
        <Button
          variant="secondary"
          onClick={() =>
            navigate("/admin/users")
          }
        >
          User Management
        </Button>
      </div>

      <div className="sd-moderation-toolbar sd-stadium-panel">
        <div className="sd-moderation-tabs">
          {REPORT_FILTERS.map(
            (filter) => (
              <button
                key={filter.id}
                type="button"
                className={`sd-moderation-tab ${
                  activeFilter ===
                  filter.id
                    ? "sd-moderation-tab--active"
                    : ""
                }`}
                onClick={() =>
                  setActiveFilter(
                    filter.id
                  )
                }
              >
                {filter.label}
              </button>
            )
          )}
        </div>
      </div>

      {loading && (
        <p className="sd-text sd-text--muted">
          Loading reports...
        </p>
      )}

      {message && (
        <div className="sd-alert sd-alert--warning">
          {message}
        </div>
      )}

      <div className="sd-stack">
        {!loading &&
          filteredReports.length ===
            0 && (
            <div className="sd-stadium-panel">
              <p className="sd-text">
                No reports in this
                filter.
              </p>
            </div>
          )}

        {filteredReports.map(
          (report) => {
            const status =
              report.status ||
              REPORT_STATUS_OPEN;

            return (
              <div
                key={`${report.leagueId}-${report.id}`}
                className="sd-moderation-card sd-stadium-panel"
              >
                <div className="sd-moderation-card__header">
                  <h3 className="sd-moderation-card__title">
                    Report
                  </h3>
                  <Badge
                    variant={
                      status ===
                      REPORT_STATUS_OPEN
                        ? "warning"
                        : "navy"
                    }
                  >
                    {status}
                  </Badge>
                </div>

                <div className="sd-moderation-card__meta">
                  <p>
                    <strong>
                      League:
                    </strong>{" "}
                    {report.leagueId}
                  </p>
                  <p>
                    <strong>
                      Reporter:
                    </strong>{" "}
                    {report.submittedBy ||
                      "Unknown"}
                  </p>
                  <p>
                    <strong>
                      Reason:
                    </strong>{" "}
                    {report.message ||
                      report.reason ||
                      "—"}
                  </p>
                  <p>
                    <strong>
                      Date:
                    </strong>{" "}
                    {formatAnnouncementDate(
                      report.createdAt
                    )}
                  </p>
                </div>

                {status ===
                  REPORT_STATUS_OPEN && (
                  <div className="sd-moderation-card__actions">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={
                        busyId !==
                        null
                      }
                      onClick={() =>
                        runReportAction(
                          report,
                          "dismiss"
                        )
                      }
                    >
                      Dismiss
                    </Button>
                    <Button
                      variant="gold"
                      size="sm"
                      disabled={
                        busyId !==
                        null
                      }
                      onClick={() =>
                        runReportAction(
                          report,
                          "warn"
                        )
                      }
                    >
                      Warn
                    </Button>
                    <Button
                      variant="warning"
                      size="sm"
                      disabled={
                        busyId !==
                          null ||
                        !report.targetUserId
                      }
                      onClick={() =>
                        runReportAction(
                          report,
                          "suspend"
                        )
                      }
                    >
                      Suspend (
                      {
                        SUSPENSION_DURATIONS.find(
                          (
                            item
                          ) =>
                            item.id ===
                            "7d"
                        )?.label
                      }
                      )
                    </Button>
                  </div>
                )}
              </div>
            );
          }
        )}
      </div>
    </div>
  );
}
