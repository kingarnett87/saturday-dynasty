import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "../ui";
import {
  isUsernameLocked,
} from "../../utils/usernameChangeAccess";
import {
  submitUsernameChangeRequest,
} from "../../utils/usernameChangeRequests";
import {
  USERNAME_HELPER_TEXT,
  validateUsername,
} from "../../utils/usernameValidation";

export default function UsernameChangeSection({
  userData,
  pendingRequest,
  onRequestSubmitted,
}) {
  const navigate = useNavigate();

  const [requestedUsername,
    setRequestedUsername] =
    useState("");
  const [submitting, setSubmitting] =
    useState(false);
  const [error, setError] =
    useState("");
  const [showRequestForm,
    setShowRequestForm] =
    useState(false);

  const currentUsername =
    userData?.username || "—";
  const locked = isUsernameLocked(
    userData
  );

  const handleSubmitRequest =
    async () => {
      setError("");

      const validation =
        validateUsername(
          requestedUsername
        );

      if (!validation.valid) {
        setError(validation.error);
        return;
      }

      setSubmitting(true);

      try {
        const result =
          await submitUsernameChangeRequest(
            validation.trimmed
          );

        setShowRequestForm(false);
        setRequestedUsername("");
        onRequestSubmitted?.(
          result?.message ||
            "Username change request submitted for admin review."
        );
      } catch (requestError) {
        setError(
          requestError?.message ||
            "Failed to submit username change request."
        );
      } finally {
        setSubmitting(false);
      }
    };

  if (pendingRequest) {
    return (
      <div className="sd-username-change sd-username-change--pending">
        <div className="sd-username-change__header">
          <span className="sd-username-change__label">
            Username
          </span>
          <span className="sd-username-change__status">
            ⏳ Username Change Pending
            Approval
          </span>
        </div>

        <p className="sd-username-change__current">
          Current Username:{" "}
          <strong>
            {currentUsername}
          </strong>
        </p>

        <p className="sd-username-change__meta">
          Requested:{" "}
          <strong>
            {
              pendingRequest.requestedUsername
            }
          </strong>
        </p>

        <p className="sd-username-change__help">
          All username changes require
          admin approval.
        </p>
      </div>
    );
  }

  if (locked) {
    return (
      <div className="sd-username-change sd-username-change--locked">
        <div className="sd-username-change__header">
          <span className="sd-username-change__label">
            Username
          </span>
          <span
            className="sd-username-change__lock"
            aria-hidden="true"
          >
            🔒
          </span>
        </div>

        <p className="sd-username-change__current">
          {currentUsername}
        </p>

        <p className="sd-username-change__help">
          Username changes are available
          with a Basic subscription or
          higher.
        </p>

        <Button
          variant="gold"
          onClick={() =>
            navigate("/upgrade-plan")
          }
        >
          Upgrade Account
        </Button>
      </div>
    );
  }

  return (
    <div className="sd-username-change">
      <div className="sd-username-change__header">
        <span className="sd-username-change__label">
          Username
        </span>
        <span className="sd-username-change__status">
          ✏️ Request Username Change
        </span>
      </div>

      <p className="sd-username-change__current">
        Current Username:{" "}
        <strong>
          {currentUsername}
        </strong>
      </p>

      {!showRequestForm ? (
        <Button
          variant="secondary"
          onClick={() =>
            setShowRequestForm(true)
          }
        >
          Request Username Change
        </Button>
      ) : (
        <div className="sd-username-change__form">
          <label
            className="sd-label"
            htmlFor="requested-username"
          >
            New Username
          </label>
          <input
            id="requested-username"
            className="sd-input"
            value={requestedUsername}
            onChange={(event) =>
              setRequestedUsername(
                event.target.value
              )
            }
            placeholder="Enter new username"
            autoComplete="off"
          />
          <p className="sd-text sd-text--muted sd-text--sm">
            {USERNAME_HELPER_TEXT}
          </p>
          {error && (
            <p className="sd-text sd-text--sm sd-username-change__error">
              {error}
            </p>
          )}
          <div className="sd-row">
            <Button
              variant="primary"
              onClick={
                handleSubmitRequest
              }
              disabled={submitting}
            >
              {submitting
                ? "Submitting..."
                : "Submit Request"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowRequestForm(
                  false
                );
                setError("");
              }}
              disabled={submitting}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      <p className="sd-username-change__help">
        All username changes require
        admin approval.
      </p>
    </div>
  );
}
