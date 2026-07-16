import { useEffect, useState } from "react";

import { Button } from "../ui";
import {
  loadPendingUsernameChangeRequests,
  reviewUsernameChangeRequest,
} from "../../utils/usernameChangeRequests";

function formatSubmittedAt(
  timestamp
) {
  if (!timestamp?.toDate) {
    return "—";
  }

  return timestamp
    .toDate()
    .toLocaleString();
}

export default function AdminUsernameChangeRequests() {
  const [requests, setRequests] =
    useState([]);
  const [loading, setLoading] =
    useState(true);
  const [actionId, setActionId] =
    useState("");
  const [message, setMessage] =
    useState("");
  const [loadError, setLoadError] =
    useState("");

  const loadRequests = async () => {
    setLoading(true);
    setLoadError("");

    try {
      const pending =
        await loadPendingUsernameChangeRequests();
      setRequests(pending);
    } catch (error) {
      console.error(error);
      setLoadError(
        error?.message ||
          "Failed to load username change requests."
      );
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleReview = async (
    requestId,
    action
  ) => {
    let rejectionReason = "";

    if (action === "reject") {
      rejectionReason =
        window.prompt(
          "Rejection reason (optional):",
          "Request denied."
        ) ?? "Request denied.";

      if (rejectionReason === null) {
        return;
      }
    }

    setActionId(requestId);
    setMessage("");

    try {
      await reviewUsernameChangeRequest({
        requestId,
        action,
        rejectionReason,
      });

      setMessage(
        action === "approve"
          ? "Username change approved."
          : "Username change rejected."
      );

      await loadRequests();
    } catch (error) {
      console.error(error);
      setMessage(
        error?.message ||
          "Failed to review request."
      );
    } finally {
      setActionId("");
    }
  };

  return (
    <div className="sd-admin-username-requests">
      {loadError && (
        <div className="sd-alert sd-alert--warning">
          {loadError}
        </div>
      )}

      {loading && (
        <p className="sd-text sd-text--muted">
          Loading requests...
        </p>
      )}

      {!loading &&
        !loadError &&
        requests.length === 0 && (
          <p className="sd-text sd-text--muted">
            No pending username change
            requests.
          </p>
        )}

      {!loading &&
        requests.length > 0 && (
          <div className="sd-admin-username-requests__table-wrap">
            <table className="sd-admin-username-requests__table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Current</th>
                  <th>Requested</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map(
                  (request) => (
                    <tr
                      key={request.id}
                    >
                      <td>
                        {request.email ||
                          request.userId ||
                          "—"}
                      </td>
                      <td>
                        {
                          request.currentUsername
                        }
                      </td>
                      <td>
                        {
                          request.requestedUsername
                        }
                      </td>
                      <td>
                        {formatSubmittedAt(
                          request.submittedAt
                        )}
                      </td>
                      <td>
                        {request.status}
                      </td>
                      <td>
                        <div className="sd-row">
                          <Button
                            variant="gold"
                            size="sm"
                            onClick={() =>
                              handleReview(
                                request.id,
                                "approve"
                              )
                            }
                            disabled={
                              actionId ===
                              request.id
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              handleReview(
                                request.id,
                                "reject"
                              )
                            }
                            disabled={
                              actionId ===
                              request.id
                            }
                          >
                            Reject
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}

      {message && (
        <p className="sd-text sd-text--sm">
          {message}
        </p>
      )}
    </div>
  );
}
