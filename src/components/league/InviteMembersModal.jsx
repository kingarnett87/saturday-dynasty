import {
  useMemo,
  useState,
} from "react";

import { Button, Badge } from "../ui";
import SubscriptionUpgradeModal from "../subscription/SubscriptionUpgradeModal";
import { useAuth } from "../../context/AuthContext";
import {
  getInviteFeatureAccess,
  shouldShowPaywalls,
} from "../../utils/planPermissions";
import {
  buildInvitationMessage,
  buildInviteLink,
  buildSmsInvitationBody,
  copyToClipboard,
  formatMemberCapacity,
  isLeagueAtCapacity,
  isNativeShareSupported,
  parseEmailList,
  parsePhoneList,
  sendLeagueInvites,
  shareInvitation,
} from "../../utils/inviteMembers";

function InviteFeatureSection({
  title,
  tierLabel = null,
  locked = false,
  requiredPlan = null,
  onUpgrade,
  children,
  description,
}) {
  return (
    <section
      className={`sd-invite-feature ${
        locked
          ? "sd-invite-feature--locked"
          : ""
      }`}
    >
      <div className="sd-invite-feature__header">
        <h3 className="sd-invite-feature__title">
          {title}
        </h3>
        {tierLabel && (
          <Badge variant="navy">
            {tierLabel}
          </Badge>
        )}
      </div>

      {description && (
        <p className="sd-text sd-text--sm sd-text--muted">
          {description}
        </p>
      )}

      {locked ? (
        <div className="sd-invite-feature__locked">
          <p className="sd-text sd-text--sm">
            Upgrade to{" "}
            <strong>
              {requiredPlan}
            </strong>{" "}
            to unlock this invitation
            option.
          </p>
          <Button
            variant="gold"
            size="sm"
            onClick={onUpgrade}
          >
            Upgrade to {requiredPlan}
          </Button>
        </div>
      ) : (
        children
      )}
    </section>
  );
}

export default function InviteMembersModal({
  isOpen,
  onClose,
  league,
}) {
  const { userDoc } = useAuth();
  const [
    upgradeModalOpen,
    setUpgradeModalOpen,
  ] = useState(false);
  const [personalMessage, setPersonalMessage] =
    useState("");
  const [emailInput, setEmailInput] =
    useState("");
  const [phoneInput, setPhoneInput] =
    useState("");
  const [statusMessage, setStatusMessage] =
    useState("");
  const [errorMessage, setErrorMessage] =
    useState("");
  const [busy, setBusy] =
    useState(false);

  const inviteAccess =
    getInviteFeatureAccess(userDoc);
  const showPaywalls =
    shouldShowPaywalls();
  const memberCount =
    league?.members?.length || 0;
  const memberLimit =
    league?.memberLimit || 75;
  const atCapacity =
    isLeagueAtCapacity(
      memberCount,
      memberLimit
    );

  const ownerName =
    league?.ownerUsername ||
    league?.owner?.split("@")[0] ||
    "League Owner";

  const joinLink = useMemo(
    () =>
      buildInviteLink(
        league?.leagueCode
      ),
    [league?.leagueCode]
  );

  const invitationMessage =
    useMemo(
      () =>
        buildInvitationMessage({
          leagueName:
            league?.leagueName ||
            "Saturday Dynasty League",
          ownerName,
          leagueCode:
            league?.leagueCode ||
            "",
          joinLink:
            inviteAccess.canCopyInviteLink
              ? joinLink
              : "",
          personalMessage,
        }),
      [
        league?.leagueName,
        league?.leagueCode,
        ownerName,
        joinLink,
        inviteAccess.canCopyInviteLink,
        personalMessage,
      ]
    );

  const currentPlan =
    userDoc?.ownerPlan ||
    "None";

  const openUpgrade = (plan) => {
    setUpgradeModalOpen(true);
  };

  const runCopy = async (
    value,
    successMessage
  ) => {
    try {
      setErrorMessage("");
      await copyToClipboard(value);
      setStatusMessage(successMessage);
    } catch (error) {
      console.error(error);
      setErrorMessage(
        "Unable to copy to clipboard."
      );
    }
  };

  const handleNativeShare = async () => {
    if (
      !inviteAccess.canNativeShare
    ) {
      openUpgrade("Premium");
      return;
    }

    try {
      setBusy(true);
      setErrorMessage("");
      await shareInvitation({
        title: `Join ${league?.leagueName}`,
        text: invitationMessage,
        url: joinLink,
      });
      setStatusMessage(
        "Invitation shared."
      );
    } catch (error) {
      if (
        error?.name !== "AbortError"
      ) {
        setErrorMessage(
          error.message ||
            "Unable to share invitation."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSendInvites = async ({
    emails = [],
    phones = [],
  }) => {
    if (atCapacity) {
      setErrorMessage(
        "This league is at member capacity."
      );
      return;
    }

    if (
      emails.length === 0 &&
      phones.length === 0
    ) {
      setErrorMessage(
        "Enter at least one email address or phone number."
      );
      return;
    }

    setBusy(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      const result =
        await sendLeagueInvites({
          leagueId: league.id,
          emails,
          phoneNumbers: phones,
          personalMessage,
        });

      const parts = [];

      if (result?.emailsSent) {
        parts.push(
          `${result.emailsSent} email invite${result.emailsSent === 1 ? "" : "s"} sent`
        );
      }

      if (result?.smsSent) {
        parts.push(
          `${result.smsSent} text invite${result.smsSent === 1 ? "" : "s"} sent`
        );
      }

      setStatusMessage(
        parts.join(" · ") ||
          "Invitations sent."
      );

      if (emails.length) {
        setEmailInput("");
      }

      if (phones.length) {
        setPhoneInput("");
      }
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error.message ||
          "Unable to send invitations."
      );
    } finally {
      setBusy(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <>
      <div
        className="sd-moderation-panel__backdrop sd-invite-modal__backdrop"
        role="presentation"
        onClick={onClose}
      >
        <div
          className="sd-moderation-panel sd-invite-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-members-title"
          onClick={(event) =>
            event.stopPropagation()
          }
        >
          <div className="sd-moderation-panel__header">
            <div>
              <h2
                id="invite-members-title"
                className="sd-moderation-panel__title"
              >
                Invite Members
              </h2>
              <p className="sd-text sd-text--sm sd-text--muted">
                {formatMemberCapacity(
                  memberCount,
                  memberLimit
                )}
              </p>
            </div>
            <button
              type="button"
              className="sd-moderation-panel__close"
              onClick={onClose}
              aria-label="Close"
            >
              ×
            </button>
          </div>

          <div className="sd-moderation-panel__body sd-invite-modal__body">
            {atCapacity && (
              <div className="sd-alert sd-alert--warning">
                This league is full.
                Upgrade your plan or
                remove members before
                sending new invitations.
              </div>
            )}

            <InviteFeatureSection
              title="League Code"
              tierLabel="Basic"
              description="Share your league code so players can join manually."
            >
              <div className="sd-invite-code">
                <span className="sd-invite-code__value">
                  {league?.leagueCode}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    runCopy(
                      league?.leagueCode,
                      "League code copied."
                    )
                  }
                >
                  Copy Code
                </Button>
              </div>
            </InviteFeatureSection>

            <InviteFeatureSection
              title="Invitation Message"
              tierLabel="Basic"
              description="Copy a pre-written message with your league details."
            >
              <textarea
                className="sd-textarea sd-invite-message-preview"
                readOnly
                rows={6}
                value={
                  invitationMessage
                }
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  runCopy(
                    invitationMessage,
                    "Invitation message copied."
                  )
                }
              >
                Copy Message
              </Button>
            </InviteFeatureSection>

            <InviteFeatureSection
              title="Share Invitation"
              tierLabel="Premium"
              locked={
                showPaywalls &&
                !inviteAccess.canNativeShare
              }
              requiredPlan="Premium"
              onUpgrade={() =>
                openUpgrade("Premium")
              }
              description="Use your device's native share sheet when available."
            >
              <Button
                variant="primary"
                size="sm"
                disabled={
                  busy ||
                  !isNativeShareSupported()
                }
                onClick={
                  handleNativeShare
                }
              >
                Share Invitation
              </Button>
              {!isNativeShareSupported() && (
                <p className="sd-text sd-text--xs sd-text--muted">
                  Native sharing is not
                  supported in this
                  browser.
                </p>
              )}
            </InviteFeatureSection>

            <InviteFeatureSection
              title="Invite Link"
              tierLabel="Premium"
              locked={
                showPaywalls &&
                !inviteAccess.canCopyInviteLink
              }
              requiredPlan="Premium"
              onUpgrade={() =>
                openUpgrade("Premium")
              }
              description="Copy a direct link that pre-fills the league code on the join page."
            >
              <div className="sd-invite-code">
                <span className="sd-invite-code__value sd-invite-code__value--link">
                  {joinLink}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    runCopy(
                      joinLink,
                      "Invite link copied."
                    )
                  }
                >
                  Copy Link
                </Button>
              </div>
            </InviteFeatureSection>

            <InviteFeatureSection
              title="Email Invitations"
              tierLabel="Pro"
              locked={
                showPaywalls &&
                !inviteAccess.canSendEmailInvites
              }
              requiredPlan="Pro"
              onUpgrade={() =>
                openUpgrade("Pro")
              }
              description="Send invitations to one or more email addresses."
            >
              <div className="sd-field">
                <label className="sd-label">
                  Email addresses
                </label>
                <textarea
                  className="sd-textarea"
                  rows={3}
                  placeholder="player1@email.com, player2@email.com"
                  value={emailInput}
                  onChange={(event) =>
                    setEmailInput(
                      event.target
                        .value
                    )
                  }
                />
              </div>
              <div className="sd-field">
                <label className="sd-label">
                  Personal message
                  (optional)
                </label>
                <textarea
                  className="sd-textarea"
                  rows={3}
                  placeholder="Add a note for your invitees..."
                  value={personalMessage}
                  onChange={(event) =>
                    setPersonalMessage(
                      event.target
                        .value
                    )
                  }
                />
              </div>
              <Button
                variant="gold"
                size="sm"
                disabled={busy || atCapacity}
                onClick={() =>
                  handleSendInvites({
                    emails:
                      parseEmailList(
                        emailInput
                      ),
                  })
                }
              >
                Send Email Invites
              </Button>
            </InviteFeatureSection>

            <InviteFeatureSection
              title="Text Invitations"
              tierLabel="Elite"
              locked={
                showPaywalls &&
                !inviteAccess.canSendTextInvites
              }
              requiredPlan="Elite"
              onUpgrade={() =>
                openUpgrade("Elite")
              }
              description="Send SMS invitations to one or more phone numbers."
            >
              <div className="sd-field">
                <label className="sd-label">
                  Phone numbers
                </label>
                <textarea
                  className="sd-textarea"
                  rows={3}
                  placeholder="5551234567, 5559876543"
                  value={phoneInput}
                  onChange={(event) =>
                    setPhoneInput(
                      event.target
                        .value
                    )
                  }
                />
              </div>
              <p className="sd-text sd-text--xs sd-text--muted">
                Preview:{" "}
                {buildSmsInvitationBody(
                  {
                    leagueName:
                      league?.leagueName,
                    ownerName,
                    leagueCode:
                      league?.leagueCode,
                    joinLink,
                    personalMessage,
                  }
                )}
              </p>
              <Button
                variant="gold"
                size="sm"
                disabled={busy || atCapacity}
                onClick={() =>
                  handleSendInvites({
                    phones:
                      parsePhoneList(
                        phoneInput
                      ),
                  })
                }
              >
                Send Text Invites
              </Button>
            </InviteFeatureSection>

            {statusMessage && (
              <div className="sd-alert sd-alert--success">
                {statusMessage}
              </div>
            )}

            {errorMessage && (
              <div className="sd-alert sd-alert--warning">
                {errorMessage}
              </div>
            )}
          </div>
        </div>
      </div>

      <SubscriptionUpgradeModal
        isOpen={upgradeModalOpen}
        onClose={() =>
          setUpgradeModalOpen(false)
        }
        userData={userDoc}
        currentPlan={currentPlan}
      />
    </>
  );
}
