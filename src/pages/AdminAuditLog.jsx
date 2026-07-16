import {
  useEffect,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import PageNav from "../components/PageNav";
import Logo from "../components/common/Logo";
import { Button } from "../components/ui";
import { isAdminUser } from "../utils/admin";
import {
  fetchAuditLogs,
  formatAuditLogEntry,
} from "../utils/auditLog";
import { auth } from "../firebase";

export default function AdminAuditLog() {
  const navigate = useNavigate();
  const [logs, setLogs] =
    useState([]);
  const [loading, setLoading] =
    useState(true);
  const [message, setMessage] =
    useState("");

  useEffect(() => {
    if (
      !isAdminUser(
        auth.currentUser
      )
    ) {
      setLoading(false);
      return;
    }

    const loadLogs = async () => {
      try {
        const entries =
          await fetchAuditLogs();
        setLogs(entries);
      } catch (error) {
        console.error(error);
        setMessage(error.message);
      }

      setLoading(false);
    };

    loadLogs();
  }, []);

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
            Audit Trail
          </span>
          <h1 className="sd-page-brand__title">
            Admin Audit Log
          </h1>
          <p className="sd-page-brand__subtitle">
            Every admin action is
            recorded here.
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

      {loading && (
        <p className="sd-text sd-text--muted">
          Loading audit log...
        </p>
      )}

      {message && (
        <div className="sd-alert sd-alert--warning">
          {message}
        </div>
      )}

      <div className="sd-stack">
        {!loading &&
          logs.length === 0 && (
            <div className="sd-stadium-panel">
              <p className="sd-text">
                No audit entries yet.
              </p>
            </div>
          )}

        {logs.map((entry) => {
          const formatted =
            formatAuditLogEntry(
              entry
            );

          return (
            <div
              key={entry.id}
              className="sd-moderation-card sd-stadium-panel"
            >
              <p className="sd-text sd-text--muted sd-text--sm">
                {formatted.dateLabel}
              </p>
              <p className="sd-text">
                <strong>
                  Admin:
                </strong>{" "}
                {formatted.adminLabel}
              </p>
              <p className="sd-text">
                <strong>
                  Action:
                </strong>{" "}
                {
                  formatted.actionLabel
                }
              </p>
              <p className="sd-text">
                <strong>
                  Target:
                </strong>{" "}
                {
                  formatted.targetLabel
                }
              </p>
              {formatted.reason && (
                <p className="sd-text">
                  <strong>
                    Reason:
                  </strong>{" "}
                  {formatted.reason}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
