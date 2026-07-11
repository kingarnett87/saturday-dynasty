import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

import {
  collection,
  getDocs,
  updateDoc,
  doc,
} from "firebase/firestore";

import {
  auth,
  db
} from "../firebase";

import PageNav from "../components/PageNav";

import {
  getOwnerPlanFromApplication
} from "../utils/planPermissions";

const ADMIN_EMAIL =
  "kingarnett87@gmail.com";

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

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        (user) => {
          setIsAdmin(
            user?.email ===
              ADMIN_EMAIL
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
        await updateDoc(
          doc(
            db,
            "users",
            application.userId
          ),
          {
            isLeagueOwner: true,
            ownerStatus: "Approved",
            ownerPlan:
              getOwnerPlanFromApplication(
                application.applicationType
              ),
          }
        );

        await updateDoc(
          doc(
            db,
            "ownerApplications",
            application.id
          ),
          {
            status: "Approved",
          }
        );

        await loadOwnerData();
      } catch (actionError) {
        console.error(actionError);
        setError(actionError);
      }
    };

  const rejectApplication =
    async (application) => {
      try {
        await updateDoc(
          doc(
            db,
            "ownerApplications",
            application.id
          ),
          {
            status: "Rejected",
          }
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
        await updateDoc(
          doc(
            db,
            "users",
            request.uid
          ),
          {
            ownerPlan:
              request.requestedPlan,
          }
        );

        await updateDoc(
          doc(
            db,
            "ownerUpgradeRequests",
            request.id
          ),
          {
            status: "Approved",
          }
        );

        await loadOwnerData();
      } catch (actionError) {
        console.error(actionError);
        setError(actionError);
      }
    };

  const rejectUpgradeRequest =
    async (request) => {
      try {
        await updateDoc(
          doc(
            db,
            "ownerUpgradeRequests",
            request.id
          ),
          {
            status: "Rejected",
          }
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

  const pendingApplications =
    safeApplications.filter(
      (app) =>
        app?.status === "Pending"
    );

  const approvedApplications =
    safeApplications.filter(
      (app) =>
        app?.status === "Approved"
    );

  const deniedApplications =
    safeApplications.filter(
      (app) =>
        app?.status === "Rejected"
    );

  const pendingUpgradeRequests =
    safeUpgrades.filter(
      (request) =>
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

  const renderApplicationCard =
    (app) => {
      if (!app?.id) {
        return null;
      }

      return (
        <div
          key={app.id}
          style={{
            border:
              "1px solid #ccc",
            borderRadius: "10px",
            padding: "20px",
            marginBottom: "20px",
          }}
        >
          <h3>
            {app.email ||
              "Unknown applicant"}
          </h3>

          <p>
            <strong>Plan:</strong>{" "}
            {app.applicationType ||
              "Unknown"}
          </p>

          <p>
            <strong>Status:</strong>{" "}
            {app.status ||
              "Unknown"}
          </p>

          <p>
            <strong>Reason:</strong>
          </p>

          <p>
            {app.reason ||
              "No reason provided."}
          </p>

          {app.status ===
            "Pending" && (
            <>
              <button
                onClick={() =>
                  approveApplication(
                    app
                  )
                }
              >
                Approve
              </button>

              <button
                onClick={() =>
                  rejectApplication(
                    app
                  )
                }
                style={{
                  marginLeft:
                    "10px",
                }}
              >
                Reject
              </button>
            </>
          )}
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
            <strong>Status:</strong>{" "}
            {request.status ||
              "Unknown"}
          </p>

          {request.status ===
            "Pending" && (
            <>
              <button
                onClick={() =>
                  approveUpgradeRequest(
                    request
                  )
                }
              >
                Approve
              </button>

              <button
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
                Reject
              </button>
            </>
          )}
        </div>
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

      <h2>
        Pending Owner Applications (
        {pendingApplications.length})
      </h2>

      {!loading &&
        pendingApplications.length ===
          0 && (
          <p>
            No Pending Applications
          </p>
        )}

      {pendingApplications.map(
        renderApplicationCard
      )}

      <hr />

      <h2>
        Approved Owner Applications (
        {approvedApplications.length})
      </h2>

      {!loading &&
        approvedApplications.length ===
          0 && (
          <p>
            No Approved Applications
          </p>
        )}

      {approvedApplications.map(
        renderApplicationCard
      )}

      <hr />

      <h2>
        Denied Owner Applications (
        {deniedApplications.length})
      </h2>

      {!loading &&
        deniedApplications.length ===
          0 && (
          <p>
            No Denied Applications
          </p>
        )}

      {deniedApplications.map(
        renderApplicationCard
      )}

      <hr />

      <h2>
        Pending Owner Plan Upgrade
        Requests (
        {pendingUpgradeRequests.length}
        )
      </h2>

      {!loading &&
        pendingUpgradeRequests.length ===
          0 && (
          <p>
            No Pending Upgrade
            Requests
          </p>
        )}

      {pendingUpgradeRequests.map(
        renderUpgradeRequestCard
      )}

      <hr />

      <h2>
        Approved Upgrade Requests (
        {approvedUpgradeRequests.length}
        )
      </h2>

      {!loading &&
        approvedUpgradeRequests.length ===
          0 && (
          <p>
            No Approved Upgrade
            Requests
          </p>
        )}

      {approvedUpgradeRequests.map(
        renderUpgradeRequestCard
      )}

      <hr />

      <h2>
        Rejected Upgrade Requests (
        {rejectedUpgradeRequests.length}
        )
      </h2>

      {!loading &&
        rejectedUpgradeRequests.length ===
          0 && (
          <p>
            No Rejected Upgrade
            Requests
          </p>
        )}

      {rejectedUpgradeRequests.map(
        renderUpgradeRequestCard
      )}
    </div>
  );
}
