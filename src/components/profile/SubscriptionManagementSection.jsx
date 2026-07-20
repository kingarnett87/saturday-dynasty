import { useCallback, useState } from "react";

import { Button } from "../ui";
import SubscriptionUpgradeModal from "../subscription/SubscriptionUpgradeModal";
import SquarePaymentForm from "../subscription/SquarePaymentForm";
import SandboxPaymentBanner from "../subscription/SandboxPaymentBanner";
import {
  getSubscriptionManagementState,
  isSquareCheckoutEnabled,
} from "../../utils/subscriptionAccess";
import {
  cancelUserSubscription,
  reactivateUserSubscription,
  updateUserPaymentMethod,
} from "../../utils/subscriptionManagement";
import {
  getOwnerDashboardMetrics,
} from "../../utils/subscriptionMetrics";
import {
  handleSquareTokenizeReady,
} from "../../utils/squarePaymentForm";

export default function SubscriptionManagementSection({
  userData,
  authUser,
  leaguesUsed = 0,
  peakMembersUsed = 0,
  onSubscriptionUpdated,
}) {
  const [
    upgradeModalOpen,
    setUpgradeModalOpen,
  ] = useState(false);
  const [
    showPaymentForm,
    setShowPaymentForm,
  ] = useState(false);
  const [tokenizePayment, setTokenizePayment] =
    useState(null);
  const [paymentFormError, setPaymentFormError] =
    useState(null);
  const [busy, setBusy] =
    useState(false);
  const [message, setMessage] =
    useState("");

  const handlePaymentFormError =
    useCallback((errorMessage) => {
      setPaymentFormError(errorMessage);
    }, []);

  const handleTokenizeReady =
    useCallback(
      (tokenizeFn) => {
        if (typeof tokenizeFn === "function") {
          setPaymentFormError(null);
        }

        handleSquareTokenizeReady(
          setTokenizePayment
        )(tokenizeFn);
      },
      []
    );

  const managementState =
    getSubscriptionManagementState(
      userData
    );
  const metrics =
    getOwnerDashboardMetrics(
      userData,
      {
        leaguesUsed,
        peakMembersUsed,
      }
    );
  const checkoutEnabled =
    isSquareCheckoutEnabled();

  const handleCancel = async () => {
    const confirmed = window.confirm(
      "Cancel your subscription? You will keep access until your renewal date, but future renewals will stop."
    );

    if (!confirmed) {
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      await cancelUserSubscription({
        ...userData,
        uid: authUser?.uid,
      });

      setMessage(
        "Your subscription will remain active until your renewal date."
      );
      await onSubscriptionUpdated?.();
    } catch (error) {
      setMessage(
        error?.message ||
          "Failed to cancel subscription."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleReactivate =
    async () => {
      setBusy(true);
      setMessage("");

      try {
        await reactivateUserSubscription(
          {
            ...userData,
            uid: authUser?.uid,
          }
        );

        setMessage(
          "Your subscription has been reactivated."
        );
        await onSubscriptionUpdated?.();
      } catch (error) {
        setMessage(
          error?.message ||
            "Failed to reactivate subscription."
        );
      } finally {
        setBusy(false);
      }
    };

  const handleUpdatePayment =
    async () => {
      if (
        checkoutEnabled &&
        !showPaymentForm
      ) {
        setShowPaymentForm(true);
        return;
      }

      if (!tokenizePayment) {
        setMessage(
          paymentFormError ||
            "Payment form is still loading. Wait for the secure card form above before continuing."
        );
        return;
      }

      setBusy(true);
      setMessage("");

      try {
        const sourceId =
          await tokenizePayment();

        await updateUserPaymentMethod(
          {
            ...userData,
            uid: authUser?.uid,
          },
          sourceId
        );

        setShowPaymentForm(false);
        setMessage(
          "Payment method updated successfully."
        );
        await onSubscriptionUpdated?.();
      } catch (error) {
        setMessage(
          error?.message ||
            "Failed to update payment method."
        );
      } finally {
        setBusy(false);
      }
    };

  return (
    <>
      {managementState ===
        "past_due" && (
        <div className="sd-alert sd-alert--warning">
          Payment Method Requires
          Attention
        </div>
      )}

      {checkoutEnabled &&
        managementState ===
          "past_due" &&
        !showPaymentForm && (
          <SandboxPaymentBanner />
        )}

      <div className="sd-grid sd-grid--2 sd-owner-metrics-grid">
        <div>
          <p className="sd-text sd-text--sm sd-text--muted">
            Current Plan
          </p>
          <p className="sd-text sd-text--lg">
            {metrics.currentPlan}
          </p>
        </div>
        <div>
          <p className="sd-text sd-text--sm sd-text--muted">
            Subscription Status
          </p>
          <p className="sd-text">
            Status:{" "}
            {metrics.subscriptionStatus}
          </p>
        </div>
        <div>
          <p className="sd-text sd-text--sm sd-text--muted">
            Leagues
          </p>
          <p className="sd-text">
            {metrics.leaguesDisplay}
          </p>
        </div>
        <div>
          <p className="sd-text sd-text--sm sd-text--muted">
            Members
          </p>
          <p className="sd-text">
            {metrics.membersDisplay}
          </p>
        </div>
        <div>
          <p className="sd-text sd-text--sm sd-text--muted">
            Renewal Date
          </p>
          <p className="sd-text">
            {metrics.renewalDate}
          </p>
        </div>
      </div>

      {showPaymentForm && (
        <SquarePaymentForm
          onTokenizeReady={
            handleTokenizeReady
          }
          onError={
            handlePaymentFormError
          }
        />
      )}

      <div className="sd-row sd-subscription-management__actions">
        {managementState ===
          "active" && (
          <Button
            variant="danger"
            onClick={handleCancel}
            disabled={busy}
          >
            Cancel Subscription
          </Button>
        )}

        {managementState ===
          "cancelled" && (
          <Button
            variant="primary"
            onClick={
              handleReactivate
            }
            disabled={busy}
          >
            Reactivate Subscription
          </Button>
        )}

        {managementState ===
          "past_due" && (
          <Button
            variant="gold"
            onClick={
              handleUpdatePayment
            }
            disabled={busy}
          >
            Update Payment Method
          </Button>
        )}

        {managementState ===
          "free" && (
          <Button
            variant="gold"
            onClick={() =>
              setUpgradeModalOpen(
                true
              )
            }
          >
            Become a League Owner
          </Button>
        )}
      </div>

      {message && (
        <div className="sd-alert sd-alert--info">
          {message}
        </div>
      )}

      <SubscriptionUpgradeModal
        isOpen={upgradeModalOpen}
        onClose={() =>
          setUpgradeModalOpen(
            false
          )
        }
        userData={userData}
        currentPlan={
          userData?.ownerPlan
        }
        onSubscriptionActivated={
          onSubscriptionUpdated
        }
      />
    </>
  );
}
