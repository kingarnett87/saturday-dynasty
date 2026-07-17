import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  getDocs,
} from "firebase/firestore";

import {
  auth,
  db
} from "../firebase";

import PageNav from "../components/PageNav";
import OwnerApplicationDetailsModal from "../components/owner/OwnerApplicationDetailsModal";

import {
  approveOwnerApplication,
  rejectOwnerApplication,
} from "../utils/ownerApplicationSubmit";
import {
  approveOwnerUpgrade,
  rejectOwnerUpgrade,
} from "../utils/ownerUpgrade";

import { isAdminUser } from "../utils/admin";
import {
  formatAnnouncementDate,
} from "../utils/formatters";

export default function AdminOwnerApplications() {
  console.log(
    "AdminOwnerApplications mounted"
  );

  const [authReady, setAuthReady] =
    useState(false);

  const [isAdmin, setIsAdmin] =
    useState(false);

  const [applications, setApplications] =
    useState([]);

  const [upgradeRequests, setUpgradeRequests] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  const [selectedApplication,
    setSelectedApplication] =
    useState(null);

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        (user) => {
          setIsAdmin(
            isAdminUser(user)
          );
          setAuthReady(true);
        }
      );

    return unsubscribe;
  }, []);

  const loadOwnerData = async () => {
    try {
      setLoading(true);
      setError(null);

      const applicationSnapshot =
        await getDocs(
          collection(
            db,
            "ownerApplications"
          )
        );

      const nextApplications =
        applicationSnapshot?.docs?.map(
          (docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          })
        ) || [];

      setApplications(
        nextApplications
      );

      try {
        const upgradeSnapshot =
          await getDocs(
            collection(
              db,
              "ownerUpgradeRequests"
            )
          );

        const nextUpgrades =
          upgradeSnapshot?.docs?.map(
            (docSnap) => ({
              id: docSnap.id,
              ...docSnap.data(),
            })
          ) || [];

        setUpgradeRequests(
          nextUpgrades
        );
      } catch (upgradeError) {
        console.error(
          "Failed to load upgrade requests:",
          upgradeError
        );
        setUpgradeRequests([]);
      }
    } catch (loadError) {
      console.error(
        "Failed to load owner applications:",
        loadError
      );
      setError(loadError);
      setApplications([]);
      setUpgradeRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authReady || !isAdmin) {
      return;
    }

    loadOwnerData();
  }, [authReady, isAdmin]);

  const approveApplication =
    async (application) => {
      try {
        await approveOwnerApplication(
          application.id
        );

        await loadOwnerData();
      } catch (actionError) {
        console.error(actionError);
        setError(actionError);
      }
    };

  const rejectApplication =
    async (application) => {
      const confirmed = window.confirm(
        "Reject this application and issue a full refund?"
      );

      if (!confirmed) {
        return;
      }

      try {
        await rejectOwnerApplication(
          application.id
        );

        await loadOwnerData();
      } catch (actionError) {
        console.error(actionError);
        setError(actionError);
      }
    };

  const approveUpgradeRequest =
    async (request) => {
      try {
        await approveOwnerUpgrade(
          request.id
        );

        await loadOwnerData();
      } catch (actionError) {
        console.error(actionError);
        setError(actionError);
      }
    };

  const rejectUpgradeRequest =
    async (request) => {
      const confirmed = window.confirm(
        "Reject this upgrade request and issue a refund?"
      );

      if (!confirmed) {
        return;
      }

      try {
        await rejectOwnerUpgrade(
          request.id
        );

        await loadOwnerData();
      } catch (actionError) {
        console.error(actionError);
        setError(actionError);
      }
    };

  if (!authReady) {
    return (
      <div
        style={{
          padding: "2rem",
          textAlign: "center",
        }}
      >
        Loading owner applications...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    );
  }

  if (error) {
    return (
      <div
        style={{
          maxWidth: "1200px",
          margin: "40px auto",
          padding: "2rem",
        }}
      >
        <PageNav />
        <h2>Owner Applications Error</h2>
        <pre>
          {String(
            error?.message ||
              error
          )}
        </pre>
        <button
          onClick={() =>
            loadOwnerData()
          }
          style={{
            marginTop: "1rem",
            padding: "10px 20px",
            cursor: "pointer",
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  const safeApplications =
    applications || [];

  const safeUpgrades =
    upgradeRequests || [];

  const getApplicationStatus = (app) =>
    app.applicationStatus ||
    (app.status === "Pending"
      ? "pending_review"
      : app.status === "Approved"
        ? "approved"
        : app.status === "Rejected"
          ? "rejected"
          : "unknown");

  const getPaymentStatus = (app) =>
    app.paymentStatus ||
    (app.status === "Pending"
      ? "unpaid"
      : "unknown");

  const formatAmountPaid = (app) => {
    const cents =
      Number(app.amountPaid) || 0;

    return `$${(cents / 100).toFixed(2)}`;
  };

  const getUpgradePaymentStatus = (
    request
  ) =>
    request.paymentStatus ||
    (request.status === "Pending"
      ? "unpaid"
      : "unknown");

  const isReviewableUpgrade = (
    request
  ) =>
    getUpgradePaymentStatus(
      request
    ) === "paid" &&
    request.status === "Pending";

  const isReviewableApplication = (app) =>
    getPaymentStatus(app) === "paid" &&
    getApplicationStatus(app) ===
      "pending_review";

  const pendingApplications =
    safeApplications.filter(
      isReviewableApplication
    );

  const approvedApplications =
    safeApplications.filter(
      (app) =>
        getApplicationStatus(app) ===
        "approved"
    );

  const deniedApplications =
    safeApplications.filter(
      (app) =>
        getApplicationStatus(app) ===
        "rejected"
    );

  const pendingUpgradeRequests =
    safeUpgrades.filter(
      (request) =>
        getUpgradePaymentStatus(
          request
        ) === "paid" &&
        request?.status ===
          "Pending"
    );

  const approvedUpgradeRequests =
    safeUpgrades.filter(
      (request) =>
        request?.status ===
        "Approved"
    );

  const rejectedUpgradeRequests =
    safeUpgrades.filter(
      (request) =>
        request?.status ===
        "Rejected"
    );

  const getApplicantName = (app) =>
    app.fullName ||
    app.username ||
    app.email ||
    "Unknown applicant";

  const getSubmittedLabel = (app) =>
    app.submittedAt
      ? formatAnnouncementDate(
          app.submittedAt
        )
      : "—";

  const renderCompactApplicationCard =
    (app) => {
      if (!app?.id) {
        return null;
      }

      return (
        <div
          key={app.id}
          className="sd-admin-app-card sd-admin-app-card--compact"
        >
          <div className="sd-admin-app-card__compact-main">
            <span className="sd-admin-app-card__compact-name">
              {getApplicantName(app)}
            </span>
            <span className="sd-admin-app-card__compact-meta">
              {app.applicationType ||
                app.requestedTier ||
                "—"}
              {" · "}
              {formatAmountPaid(app)}
              {" · "}
              {getApplicationStatus(app)}
              {" · "}
              {getPaymentStatus(app)}
              {" · "}
              {getSubmittedLabel(app)}
            </span>
          </div>

          <button
            type="button"
            className="sd-btn sd-btn--secondary sd-btn--sm"
            onClick={() =>
              setSelectedApplication(
                app
              )
            }
          >
            View
          </button>
        </div>
      );
    };

  const renderApplicationCard =
    (app) => {
      if (!app?.id) {
        return null;
      }

      const experienceLabel =
        app.hasExperience === true ||
        app.hasExperience === "Yes"
          ? "Yes"
          : app.hasExperience ===
                false ||
            app.hasExperience === "No"
            ? "No"
            : "—";

      return (
        <div
          key={app.id}
          className="sd-admin-app-card"
        >
          <h3 className="sd-admin-app-card__title">
            {getApplicantName(app)}
          </h3>

          <div className="sd-admin-app-card__grid">
            <p>
              <strong>Username:</strong>{" "}
              {app.username || "—"}
            </p>
            <p>
              <strong>Email:</strong>{" "}
              {app.email || "—"}
            </p>
            <p>
              <strong>State:</strong>{" "}
              {app.state || "—"}
            </p>
            <p>
              <strong>League Name:</strong>{" "}
              {app.leagueName || "—"}
            </p>
            <p>
              <strong>League Type:</strong>{" "}
              {app.leagueTypeIntent ||
                "—"}
            </p>
            <p>
              <strong>
                Expected Members:
              </strong>{" "}
              {app.expectedMembers ||
                "—"}
            </p>
            <p>
              <strong>Experience:</strong>{" "}
              {experienceLabel}
            </p>
            <p>
              <strong>Requested Tier:</strong>{" "}
              {app.applicationType ||
                app.requestedTier ||
                "—"}
            </p>
            <p>
              <strong>Amount Paid:</strong>{" "}
              {formatAmountPaid(app)}
            </p>
            <p>
              <strong>
                Application Status:
              </strong>{" "}
              {getApplicationStatus(app)}
            </p>
            <p>
              <strong>Payment Status:</strong>{" "}
              {getPaymentStatus(app)}
            </p>
            <p>
              <strong>Status:</strong>{" "}
              {app.status || "Unknown"}
            </p>
            <p>
              <strong>
                Submitted:
              </strong>{" "}
              {getSubmittedLabel(app)}
            </p>
          </div>

          {app.reason &&
            !app.experienceDescription && (
              <p className="sd-admin-app-card__legacy">
                <strong>Reason:</strong>{" "}
                {app.reason}
              </p>
            )}

          <div className="sd-admin-app-card__actions">
            <button
              type="button"
              className="sd-btn sd-btn--secondary"
              onClick={() =>
                setSelectedApplication(
                  app
                )
              }
            >
              View Full Application
            </button>

            {isReviewableApplication(
              app
            ) && (
              <>
                <button
                  type="button"
                  className="sd-btn sd-btn--gold"
                  onClick={() =>
                    approveApplication(
                      app
                    )
                  }
                >
                  Approve
                </button>

                <button
                  type="button"
                  className="sd-btn sd-btn--danger"
                  onClick={() =>
                    rejectApplication(
                      app
                    )
                  }
                >
                  Reject & Refund
                </button>
              </>
            )}
          </div>
        </div>
      );
    };

  const renderCompactUpgradeRequestCard =
    (request) => {
      if (!request?.id) {
        return null;
      }

      return (
        <div
          key={request.id}
          className="sd-admin-app-card sd-admin-app-card--compact"
        >
          <div className="sd-admin-app-card__compact-main">
            <span className="sd-admin-app-card__compact-name">
              {request.username ||
                request.email ||
                "Unknown owner"}
            </span>
            <span className="sd-admin-app-card__compact-meta">
              {request.currentPlan ||
                "Unknown"}
              {" → "}
              {request.requestedPlan ||
                "Unknown"}
              {" · "}
              {formatAmountPaid(request)}
              {" · "}
              {request.status ||
                "Unknown"}
              {" · "}
              {getUpgradePaymentStatus(
                request
              )}
            </span>
          </div>
        </div>
      );
    };

  const renderUpgradeRequestCard =
    (request) => {
      if (!request?.id) {
        return null;
      }

      return (
        <div
          key={request.id}
          style={{
            border:
              "1px solid #ccc",
            borderRadius: "10px",
            padding: "20px",
            marginBottom: "20px",
          }}
        >
          <h3>
            {request.username ||
              request.email ||
              "Unknown owner"}
          </h3>

          <p>
            <strong>Email:</strong>{" "}
            {request.email ||
              "Unknown"}
          </p>

          <p>
            <strong>
              Current Plan:
            </strong>{" "}
            {request.currentPlan ||
              "Unknown"}
          </p>

          <p>
            <strong>
              Requested Plan:
            </strong>{" "}
            {request.requestedPlan ||
              "Unknown"}
          </p>

          <p>
            <strong>
              Amount Paid:
            </strong>{" "}
            {formatAmountPaid(request)}
          </p>

          <p>
            <strong>
              Payment Status:
            </strong>{" "}
            {getUpgradePaymentStatus(
              request
            )}
          </p>

          <p>
            <strong>Status:</strong>{" "}
            {request.status ||
              "Unknown"}
          </p>

          {isReviewableUpgrade(
            request
          ) && (
            <>
              <button
                type="button"
                className="sd-btn sd-btn--gold"
                onClick={() =>
                  approveUpgradeRequest(
                    request
                  )
                }
              >
                Approve
              </button>

              <button
                type="button"
                className="sd-btn sd-btn--danger"
                onClick={() =>
                  rejectUpgradeRequest(
                    request
                  )
                }
                style={{
                  marginLeft:
                    "10px",
                }}
              >
                Reject & Refund
              </button>
            </>
          )}
        </div>
      );
    };

  const renderApplicationSection = ({
    title,
    items,
    isPending = false,
    emptyMessage,
  }) => {
    if (!loading && items.length === 0) {
      return (
        <section className="sd-admin-app-section">
          <h2 className="sd-admin-app-section__title">
            {title} (0)
          </h2>
          <p className="sd-admin-app-section__empty">
            {emptyMessage}
          </p>
        </section>
      );
    }

    if (isPending) {
      return (
        <section className="sd-admin-app-section sd-admin-app-section--pending">
          <h2 className="sd-admin-app-section__title">
            {title} ({items.length})
          </h2>
          {items.map(
            renderApplicationCard
          )}
        </section>
      );
    }

    return (
      <details className="sd-admin-app-section sd-admin-app-section--collapsed">
        <summary className="sd-admin-app-section__summary">
          {title} ({items.length})
        </summary>
        <div className="sd-admin-app-section__body">
          {items.map(
            renderCompactApplicationCard
          )}
        </div>
      </details>
    );
  };

  const renderUpgradeSection = ({
    title,
    items,
    isPending = false,
    emptyMessage,
  }) => {
    if (!loading && items.length === 0) {
      return (
        <section className="sd-admin-app-section">
          <h2 className="sd-admin-app-section__title">
            {title} (0)
          </h2>
          <p className="sd-admin-app-section__empty">
            {emptyMessage}
          </p>
        </section>
      );
    }

    if (isPending) {
      return (
        <section className="sd-admin-app-section sd-admin-app-section--pending">
          <h2 className="sd-admin-app-section__title">
            {title} ({items.length})
          </h2>
          {items.map(
            renderUpgradeRequestCard
          )}
        </section>
      );
    }

    return (
      <details className="sd-admin-app-section sd-admin-app-section--collapsed">
        <summary className="sd-admin-app-section__summary">
          {title} ({items.length})
        </summary>
        <div className="sd-admin-app-section__body">
          {items.map(
            renderCompactUpgradeRequestCard
          )}
        </div>
      </details>
    );
  };

  return (
    <div
      style={{
        maxWidth: "1200px",
        margin: "40px auto",
      }}
    >
      <PageNav />

      <h1>
        👑 Owner Applications
      </h1>

      {loading && (
        <p>Loading applications...</p>
      )}

      {renderApplicationSection({
        title:
          "Pending Owner Applications",
        items: pendingApplications,
        isPending: true,
        emptyMessage:
          "No Pending Applications",
      })}

      {renderApplicationSection({
        title:
          "Approved Owner Applications",
        items: approvedApplications,
        emptyMessage:
          "No Approved Applications",
      })}

      {renderApplicationSection({
        title:
          "Denied Owner Applications",
        items: deniedApplications,
        emptyMessage:
          "No Denied Applications",
      })}

      {renderUpgradeSection({
        title:
          "Pending Owner Plan Upgrade Requests",
        items: pendingUpgradeRequests,
        isPending: true,
        emptyMessage:
          "No Pending Upgrade Requests",
      })}

      {renderUpgradeSection({
        title:
          "Approved Upgrade Requests",
        items: approvedUpgradeRequests,
        emptyMessage:
          "No Approved Upgrade Requests",
      })}

      {renderUpgradeSection({
        title:
          "Rejected Upgrade Requests",
        items: rejectedUpgradeRequests,
        emptyMessage:
          "No Rejected Upgrade Requests",
      })}

      <OwnerApplicationDetailsModal
        application={
          selectedApplication
        }
        onClose={() =>
          setSelectedApplication(null)
        }
      />
    </div>
  );
}
