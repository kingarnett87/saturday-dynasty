import {
  useEffect,
  useState,
} from "react";

import {
  Badge,
  Button,
} from "../ui";
import {
  deleteUserAccount,
  demoteFromOwner,
  loadUserProfile,
  promoteToOwner,
  requireUsernameChange,
  restoreUser,
  suspendUser,
} from "../../utils/userModeration";
import {
  getAccountStatusLabel,
  getAccountTypeLabel,
  SUSPENSION_DURATIONS,
  SUSPENSION_REASONS,
  isUserSuspended,
} from "../../utils/userRoles";
import {
  formatLeagueCreatedDate,
} from "../../utils/leagueModeration";

const OWNER_PLANS = [
  "Basic",
  "Premium",
  "Pro",
  "Elite",
];

export default function UserReviewPanel({
  userId,
  adminEmail,
  adminUsername,
  onClose,
  onUpdated,
}) {
  const [profile, setProfile] =
    useState(null);
  const [loading, setLoading] =
    useState(true);
  const [busy, setBusy] =
    useState(false);
  const [message, setMessage] =
    useState("");
  const [
    suspendReason,
    setSuspendReason,
  ] = useState(
    SUSPENSION_REASONS[0]
  );
  const [
    suspendDuration,
    setSuspendDuration,
  ] = useState("7d");
  const [
    promotePlan,
    setPromotePlan,
  ] = useState("Basic");
  const [
    deleteConfirm,
    setDeleteConfirm,
  ] = useState("");
  const [
    showDeletePrompt,
    setShowDeletePrompt,
  ] = useState(false);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let cancelled = false;

    const loadProfile = async () => {
      setLoading(true);

      try {
        const data =
          await loadUserProfile(
            userId
          );

        if (!cancelled) {
          setProfile(data);
        }
      } catch (error) {
        console.error(error);

        if (!cancelled) {
          setMessage(
            error.message
          );
        }
      }

      if (!cancelled) {
        setLoading(false);
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const runAction = async (
    action
  ) => {
    setBusy(true);
    setMessage("");

    try {
      await action();
      const refreshed =
        await loadUserProfile(
          userId
        );
      setProfile(refreshed);
      onUpdated?.();
      setMessage(
        "Action completed successfully."
      );
    } catch (error) {
      console.error(error);
      setMessage(error.message);
    }

    setBusy(false);
  };

  if (!userId) {
    return null;
  }

  return (
    <div
      className="sd-moderation-panel__backdrop"
      onClick={onClose}
    >
      <div
        className="sd-moderation-panel"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <div className="sd-moderation-panel__header">
          <div>
            <h2 className="sd-moderation-panel__title">
              User Profile Review
            </h2>
            <p className="sd-text sd-text--muted sd-text--sm">
              {profile?.user
                ?.username ||
                "Loading..."}
            </p>
          </div>
          <button
            type="button"
            className="sd-moderation-panel__close"
            onClick={onClose}
            aria-label="Close user review panel"
          >
            ✕
          </button>
        </div>

        <div className="sd-moderation-panel__body">
          {loading && (
            <p className="sd-text sd-text--muted">
              Loading user profile...
            </p>
          )}

          {!loading && profile && (
            <>
              <section className="sd-moderation-panel__section">
                <h3 className="sd-moderation-panel__section-title">
                  Account Info
                </h3>
                <div className="sd-moderation-info-grid">
                  <div>
                    <span className="sd-moderation-info-grid__label">
                      Username
                    </span>
                    <strong>
                      {profile.user
                        .username ||
                        "—"}
                    </strong>
                  </div>
                  <div>
                    <span className="sd-moderation-info-grid__label">
                      Email
                    </span>
                    <strong>
                      {profile.user
                        .email || "—"}
                    </strong>
                  </div>
                  <div>
                    <span className="sd-moderation-info-grid__label">
                      User ID
                    </span>
                    <strong>
                      {profile.user.id}
                    </strong>
                  </div>
                  <div>
                    <span className="sd-moderation-info-grid__label">
                      Join Date
                    </span>
                    <strong>
                      {formatLeagueCreatedDate(
                        profile.user
                          .createdAt
                      )}
                    </strong>
                  </div>
                  <div>
                    <span className="sd-moderation-info-grid__label">
                      Account Type
                    </span>
                    <strong>
                      {getAccountTypeLabel(
                        profile.accountType
                      )}
                    </strong>
                  </div>
                  <div>
                    <span className="sd-moderation-info-grid__label">
                      Status
                    </span>
                    <Badge
                      variant={
                        isUserSuspended(
                          profile.user
                        )
                          ? "warning"
                          : "green"
                      }
                    >
                      {getAccountStatusLabel(
                        profile.user
                      )}
                    </Badge>
                  </div>
                  {profile.user
                    .ownerPlan && (
                    <div>
                      <span className="sd-moderation-info-grid__label">
                        Owner Plan
                      </span>
                      <strong>
                        {
                          profile.user
                            .ownerPlan
                        }
                      </strong>
                    </div>
                  )}
                </div>
              </section>

              <section className="sd-moderation-panel__section">
                <h3 className="sd-moderation-panel__section-title">
                  League Information
                </h3>
                <div className="sd-moderation-info-grid">
                  <div>
                    <span className="sd-moderation-info-grid__label">
                      Leagues Joined
                    </span>
                    <strong>
                      {
                        profile
                          .leaguesJoined
                          .length
                      }
                    </strong>
                  </div>
                  <div>
                    <span className="sd-moderation-info-grid__label">
                      Leagues Owned
                    </span>
                    <strong>
                      {
                        profile
                          .leaguesOwned
                          .length
                      }
                    </strong>
                  </div>
                  <div>
                    <span className="sd-moderation-info-grid__label">
                      Total Points
                    </span>
                    <strong>
                      {
                        profile.totalPoints
                      }
                    </strong>
                  </div>
                  <div>
                    <span className="sd-moderation-info-grid__label">
                      MVP Awards
                    </span>
                    <strong>
                      {
                        profile.mvpAwards
                      }
                    </strong>
                  </div>
                </div>

                {profile.leaguesJoined
                  .length > 0 && (
                  <ul className="sd-text sd-text--sm">
                    {profile.leaguesJoined.map(
                      (league) => (
                        <li
                          key={
                            league.id
                          }
                        >
                          {
                            league.leagueName
                          }
                        </li>
                      )
                    )}
                  </ul>
                )}
              </section>

              <section className="sd-moderation-panel__section">
                <h3 className="sd-moderation-panel__section-title">
                  Admin Actions
                </h3>

                <div className="sd-stack sd-stack--sm">
                  <div className="sd-row">
                    <select
                      className="sd-input"
                      value={promotePlan}
                      onChange={(event) =>
                        setPromotePlan(
                          event.target
                            .value
                        )
                      }
                      disabled={busy}
                    >
                      {OWNER_PLANS.map(
                        (plan) => (
                          <option
                            key={plan}
                            value={plan}
                          >
                            {plan}
                          </option>
                        )
                      )}
                    </select>
                    <Button
                      variant="gold"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        runAction(() =>
                          promoteToOwner(
                            {
                              userId,
                              ownerPlan:
                                promotePlan,
                              adminEmail,
                              adminUsername,
                            }
                          )
                        )
                      }
                    >
                      Promote to Owner
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        runAction(() =>
                          demoteFromOwner(
                            {
                              userId,
                              adminEmail,
                              adminUsername,
                            }
                          )
                        )
                      }
                    >
                      Remove Ownership
                    </Button>
                  </div>

                  <div className="sd-row">
                    <select
                      className="sd-input"
                      value={suspendReason}
                      onChange={(event) =>
                        setSuspendReason(
                          event.target
                            .value
                        )
                      }
                      disabled={busy}
                    >
                      {SUSPENSION_REASONS.map(
                        (reason) => (
                          <option
                            key={reason}
                            value={
                              reason
                            }
                          >
                            {reason}
                          </option>
                        )
                      )}
                    </select>
                    <select
                      className="sd-input"
                      value={
                        suspendDuration
                      }
                      onChange={(event) =>
                        setSuspendDuration(
                          event.target
                            .value
                        )
                      }
                      disabled={busy}
                    >
                      {SUSPENSION_DURATIONS.map(
                        (duration) => (
                          <option
                            key={
                              duration.id
                            }
                            value={
                              duration.id
                            }
                          >
                            {
                              duration.label
                            }
                          </option>
                        )
                      )}
                    </select>
                    <Button
                      variant="warning"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        runAction(() =>
                          suspendUser(
                            {
                              userId,
                              reason:
                                suspendReason,
                              durationId:
                                suspendDuration,
                              adminEmail,
                              adminUsername,
                            }
                          )
                        )
                      }
                    >
                      Suspend User
                    </Button>
                    {isUserSuspended(
                      profile.user
                    ) && (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            () =>
                              restoreUser(
                                {
                                  userId,
                                  adminEmail,
                                  adminUsername,
                                }
                              )
                          )
                        }
                      >
                        Restore User
                      </Button>
                    )}
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      runAction(() =>
                        requireUsernameChange(
                          {
                            userId,
                            adminEmail,
                            adminUsername,
                            reason:
                              "Offensive Username",
                          }
                        )
                      )
                    }
                  >
                    Require Username Change
                  </Button>

                  {!showDeletePrompt ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        setShowDeletePrompt(
                          true
                        )
                      }
                    >
                      Delete User
                    </Button>
                  ) : (
                    <div className="sd-stack sd-stack--sm">
                      <p className="sd-text sd-text--sm">
                        Type{" "}
                        <strong>
                          DELETE USER
                        </strong>{" "}
                        to confirm.
                      </p>
                      <input
                        className="sd-input"
                        value={
                          deleteConfirm
                        }
                        onChange={(
                          event
                        ) =>
                          setDeleteConfirm(
                            event
                              .target
                              .value
                          )
                        }
                        placeholder="DELETE USER"
                        disabled={busy}
                      />
                      <div className="sd-row">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={
                            busy ||
                            deleteConfirm !==
                              "DELETE USER"
                          }
                          onClick={() =>
                            runAction(
                              async () => {
                                await deleteUserAccount(
                                  {
                                    userId,
                                    adminEmail,
                                    adminUsername,
                                  }
                                );
                                onClose();
                              }
                            )
                          }
                        >
                          Confirm Delete
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busy}
                          onClick={() => {
                            setShowDeletePrompt(
                              false
                            );
                            setDeleteConfirm(
                              ""
                            );
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          {message && (
            <div className="sd-alert sd-alert--warning">
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
