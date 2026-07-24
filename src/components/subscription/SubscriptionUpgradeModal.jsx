import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "../ui";
import { useAuth } from "../../context/AuthContext";
import OwnerPlanPricingCards from "../owner/OwnerPlanPricingCards";
import SquarePaymentForm from "./SquarePaymentForm";
import SandboxPaymentBanner from "./SandboxPaymentBanner";
import {
  OWNER_PLAN_CARDS,
  FOUNDING_OWNER_CARD,
  SUBSCRIPTION_MODAL_COPY,
} from "../../data/ownerPlans";
import {
  shouldShowPaywalls,
} from "../../utils/planPermissions";
import { useAppBetaMode } from "../../hooks/useAppBetaMode";
import {
  getCheckoutBlockedReason,
  getFoundingOwnerPromo,
  startSquareSubscriptionCheckout,
} from "../../utils/squareBilling";
import {
  isSquareCheckoutEnabled,
} from "../../utils/subscriptionAccess";
import {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
} from "../../utils/subscriptionAnalytics";
import {
  handleSquareTokenizeReady,
} from "../../utils/squarePaymentForm";
import {
  getUserFacingError,
} from "../../utils/userFacingError";

export default function SubscriptionUpgradeModal({
  isOpen,
  onClose,
  userData = null,
  currentPlan = null,
  onSubscriptionActivated = null,
}) {
  const navigate = useNavigate();
  const { refreshUserDoc } = useAuth();
  const { isBetaMode } =
    useAppBetaMode();

  const [selectedPlan, setSelectedPlan] =
    useState(null);
  const [message, setMessage] =
    useState("");
  const [busy, setBusy] =
    useState(false);
  const [tokenizePayment, setTokenizePayment] =
    useState(null);
  const [paymentFormError, setPaymentFormError] =
    useState(null);
  const [showPaymentForm, setShowPaymentForm] =
    useState(false);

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

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    trackSubscriptionEvent(
      SUBSCRIPTION_ANALYTICS_EVENTS.UPGRADE_MODAL_OPENED,
      {
        ...userData,
        uid: userData?.uid,
      }
    );

    return () => {
      trackSubscriptionEvent(
        SUBSCRIPTION_ANALYTICS_EVENTS.UPGRADE_MODAL_CLOSED,
        {
          ...userData,
          uid: userData?.uid,
        }
      );
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setShowPaymentForm(false);
      setSelectedPlan(null);
      setMessage("");
      setTokenizePayment(null);
    }
  }, [isOpen]);

  const handleClose = () => {
    onClose?.();
  };

  if (!isOpen) {
    return null;
  }

  const showPaywalls =
    shouldShowPaywalls();
  const foundingPromo =
    getFoundingOwnerPromo();
  const checkoutEnabled =
    isSquareCheckoutEnabled();

  const handleUpgrade = async () => {
    if (!selectedPlan) {
      setMessage(
        "Select an owner plan to continue."
      );
      return;
    }

    if (isBetaMode) {
      handleClose();
      navigate("/create-league");
      return;
    }

    if (checkoutEnabled) {
      if (!showPaymentForm) {
        setShowPaymentForm(true);
        setMessage("");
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
        const planCard =
          OWNER_PLAN_CARDS.find(
            (plan) =>
              plan.id === selectedPlan
          );
        const sourceId =
          await tokenizePayment();

        await startSquareSubscriptionCheckout(
          {
            tier: planCard?.tier,
            user: {
              ...userData,
              uid: userData?.uid,
            },
            sourceId,
            foundingOwner: false,
          }
        );

        await refreshUserDoc();
        await onSubscriptionActivated?.();

        handleClose();
        navigate("/profile");
      } catch (error) {
        setMessage(
          getUserFacingError(
            error,
            "Unable to complete upgrade."
          )
        );
      } finally {
        setBusy(false);
      }

      return;
    }

    handleClose();
    navigate("/owner-application", {
      state: {
        selectedPlan,
      },
    });
  };

  return (
    <div
      className="sd-moderation-panel__backdrop sd-subscription-modal__backdrop"
      role="presentation"
      onClick={handleClose}
    >
      <div
        className="sd-moderation-panel sd-subscription-modal"
        style={{
          maxWidth: "760px",
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscription-upgrade-title"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <div className="sd-moderation-panel__header">
          <div>
            <h2
              id="subscription-upgrade-title"
              className="sd-moderation-panel__title"
            >
              {SUBSCRIPTION_MODAL_COPY.title}
            </h2>
            <p className="sd-text sd-text--muted sd-text--sm">
              {
                SUBSCRIPTION_MODAL_COPY.description
              }
            </p>
          </div>
          <button
            type="button"
            className="sd-moderation-panel__close"
            onClick={handleClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {isBetaMode && (
          <div className="sd-alert sd-alert--success">
            Beta mode is active. All league
            owner features are unlocked
            without payment.
          </div>
        )}

        {checkoutEnabled &&
          !showPaymentForm && (
          <SandboxPaymentBanner />
        )}

        {foundingPromo && showPaywalls && (
          <div className="sd-alert sd-alert--info">
            <strong>
              {FOUNDING_OWNER_CARD.name}
            </strong>
            <p className="sd-text sd-text--sm">
              {
                FOUNDING_OWNER_CARD.priceLabel
              }{" "}
              —{" "}
              {
                FOUNDING_OWNER_CARD.description
              }
            </p>
          </div>
        )}

        <OwnerPlanPricingCards
          selectedPlan={selectedPlan}
          onSelectPlan={setSelectedPlan}
          currentPlan={currentPlan}
        />

        {checkoutEnabled &&
          showPaymentForm && (
            <SquarePaymentForm
              onTokenizeReady={
                handleTokenizeReady
              }
              onError={
                handlePaymentFormError
              }
            />
          )}

        {showPaywalls && !checkoutEnabled && (
          <p className="sd-text sd-text--muted sd-text--sm">
            {getCheckoutBlockedReason()}{" "}
            Submit an owner application and
            the Saturday Dynasty team will
            review your upgrade request.
          </p>
        )}

        {message && (
          <div className="sd-alert sd-alert--warning">
            {message}
          </div>
        )}

        <div className="sd-row sd-row--center sd-subscription-modal__actions">
          <Button
            variant="secondary"
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            variant="gold"
            size="lg"
            onClick={handleUpgrade}
            disabled={busy}
          >
            {busy
              ? "Processing..."
              : isBetaMode
                ? "Continue to Create League"
                : checkoutEnabled &&
                    !showPaymentForm
                  ? "Continue to Payment"
                  : checkoutEnabled
                    ? "Subscribe Annually"
                    : SUBSCRIPTION_MODAL_COPY.cta}
          </Button>
        </div>
      </div>
    </div>
  );
}
