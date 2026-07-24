import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import PageNav from "../components/PageNav";
import AppShell from "../components/layout/AppShell";
import AppLoading from "../components/common/AppLoading";
import { Button } from "../components/ui";
import OwnerPlanPricingCards from "../components/owner/OwnerPlanPricingCards";
import {
  OWNER_PLAN_CARDS,
  OWNER_PLAN_UPGRADE_NOTE,
} from "../data/ownerPlans";
import {
  getPlanLimits,
  getUpgradeablePlans,
  shouldShowPaywalls,
} from "../utils/planPermissions";
import { useAppBetaMode } from "../hooks/useAppBetaMode";
import {
  getCheckoutBlockedReason,
} from "../utils/squareBilling";
import {
  isSquareCheckoutEnabled,
} from "../utils/subscriptionAccess";
import SandboxPaymentBanner from "../components/subscription/SandboxPaymentBanner";
import BetaTesterBadge from "../components/common/BetaTesterBadge";
import SquarePaymentForm from "../components/subscription/SquarePaymentForm";
import {
  SUBSCRIPTION_MODAL_COPY,
} from "../data/ownerPlans";
import {
  getAmountDueCents,
  formatAmountDue,
  getCurrentOwnerPlan,
} from "../utils/ownerApplicationPricing";
import {
  requestOwnerPlanUpgrade,
} from "../utils/ownerUpgrade";
import {
  handleSquareTokenizeReady,
} from "../utils/squarePaymentForm";
import {
  SUBSCRIPTION_ANALYTICS_EVENTS,
  trackSubscriptionEvent,
} from "../utils/subscriptionAnalytics";
import {
  getUserFacingError,
} from "../utils/userFacingError";

function PlanBenefitsTable({
  currentPlan,
  selectedPlan,
}) {
  const getColumnClass = (planId) => {
    if (planId === selectedPlan) {
      return "sd-upgrade-plan__table-selected";
    }

    if (
      currentPlan &&
      planId === currentPlan
    ) {
      return "sd-upgrade-plan__table-current";
    }

    return "";
  };

  return (
    <div className="sd-upgrade-plan__comparison">
      <table className="sd-upgrade-plan__table">
        <thead>
          <tr>
            <th>Feature</th>
            {OWNER_PLAN_CARDS.map(
              (plan) => (
                <th
                  key={plan.id}
                  className={getColumnClass(
                    plan.id
                  )}
                >
                  {plan.name}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Max Leagues</td>
            {OWNER_PLAN_CARDS.map(
              (plan) => (
                <td
                  key={plan.id}
                  className={getColumnClass(
                    plan.id
                  )}
                >
                  {
                    getPlanLimits(
                      plan.id
                    ).maxLeagues
                  }
                </td>
              )
            )}
          </tr>
          <tr>
            <td>Max Members</td>
            {OWNER_PLAN_CARDS.map(
              (plan) => (
                <td
                  key={plan.id}
                  className={getColumnClass(
                    plan.id
                  )}
                >
                  {getPlanLimits(
                    plan.id
                  ).maxMembers ===
                  999999
                    ? "Unlimited"
                    : getPlanLimits(
                        plan.id
                      ).maxMembers}
                </td>
              )
            )}
          </tr>
          <tr>
            <td>Email Invites</td>
            {OWNER_PLAN_CARDS.map(
              (plan) => (
                <td
                  key={plan.id}
                  className={getColumnClass(
                    plan.id
                  )}
                >
                  {getPlanLimits(
                    plan.id
                  ).canSendEmailInvites
                    ? "✓"
                    : "—"}
                </td>
              )
            )}
          </tr>
          <tr>
            <td>Public Leagues</td>
            {OWNER_PLAN_CARDS.map(
              (plan) => (
                <td
                  key={plan.id}
                  className={getColumnClass(
                    plan.id
                  )}
                >
                  {getPlanLimits(
                    plan.id
                  ).canCreatePublicLeague
                    ? "✓"
                    : "—"}
                </td>
              )
            )}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function getDefaultSelectedPlan({
  isApprovedOwner,
  ownerPlan,
}) {
  if (isApprovedOwner) {
    const upgradeablePlans =
      getUpgradeablePlans(
        ownerPlan || "None"
      );

    return (
      upgradeablePlans[0] || null
    );
  }

  return (
    OWNER_PLAN_CARDS.find(
      (plan) => plan.featured
    )?.id || "Pro"
  );
}

export default function UpgradePlan() {
  const navigate = useNavigate();
  const { refreshUserDoc } = useAuth();
  const { isBetaMode } =
    useAppBetaMode();

  const [userData, setUserData] =
    useState(null);
  const [loading, setLoading] =
    useState(true);
  const [message, setMessage] =
    useState("");
  const [submitting, setSubmitting] =
    useState(false);
  const [selectedPlan, setSelectedPlan] =
    useState("Pro");
  const [
    tokenizePayment,
    setTokenizePayment,
  ] = useState(null);
  const [
    paymentFormError,
    setPaymentFormError,
  ] = useState(null);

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

  const handlePaymentFormError =
    useCallback((errorMessage) => {
      setPaymentFormError(errorMessage);

      if (errorMessage) {
        trackSubscriptionEvent(
          SUBSCRIPTION_ANALYTICS_EVENTS.PAYMENT_FAILED,
          auth.currentUser
        );
      }
    }, []);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userDoc = await getDoc(
        doc(
          db,
          "users",
          auth.currentUser.uid
        )
      );

      if (userDoc.exists()) {
        const data =
          userDoc.data();
        setUserData(data);

        const isApprovedOwner =
          data.ownerStatus ===
            "Approved" &&
          data.isLeagueOwner ===
            true;

        setSelectedPlan(
          getDefaultSelectedPlan({
            isApprovedOwner,
            ownerPlan:
              getCurrentOwnerPlan(
                data
              ),
          })
        );
      }
    } catch (error) {
      console.error(error);
    }

    setLoading(false);
  };

  const requestUpgrade = async () => {
    if (!selectedPlan) {
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const amountDueCents =
        isApprovedOwner
          ? getAmountDueCents({
              currentPlan:
                getCurrentOwnerPlan(
                  userData
                ),
              requestedPlan:
                selectedPlan,
            })
          : 0;

      const paymentRequired =
        !isBetaMode &&
        isSquareCheckoutEnabled() &&
        amountDueCents > 0;

      let sourceId = null;

      if (paymentRequired) {
        if (!tokenizePayment) {
          setMessage(
            paymentFormError ||
              "Payment form is still loading. Wait for the secure card form before submitting."
          );
          setSubmitting(false);
          return;
        }

        sourceId =
          await tokenizePayment();
      }

      const result =
        await requestOwnerPlanUpgrade(
        selectedPlan,
        sourceId
      );

      await refreshUserDoc();
      await loadUser();

      setMessage(
        result?.subscriptionActivated
          ? `Your ${selectedPlan} plan is now active.`
          : `Upgrade request submitted for ${selectedPlan}. An admin will review it soon.`
      );
    } catch (error) {
      console.error(error);
      setMessage(
        getUserFacingError(
          error,
          "Failed to submit upgrade request."
        )
      );
    }

    setSubmitting(false);
  };

  const isApprovedOwner =
    userData?.ownerStatus ===
      "Approved" &&
    userData?.isLeagueOwner === true;

  const resolvedOwnerPlan =
    getCurrentOwnerPlan(userData);

  const upgradeAmountDueCents =
    useMemo(() => {
      if (
        !isApprovedOwner ||
        !selectedPlan
      ) {
        return 0;
      }

      return getAmountDueCents({
        currentPlan: resolvedOwnerPlan,
        requestedPlan: selectedPlan,
      });
    }, [
      isApprovedOwner,
      selectedPlan,
      resolvedOwnerPlan,
    ]);

  if (loading) {
    return (
      <AppShell>
        <AppLoading message="Loading plans..." />
      </AppShell>
    );
  }

  const currentPlan =
    isApprovedOwner
      ? resolvedOwnerPlan
      : "Free";

  const upgradeablePlans =
    isApprovedOwner
      ? getUpgradeablePlans(
          resolvedOwnerPlan
        )
      : [];

  const disabledPlans =
    isApprovedOwner
      ? OWNER_PLAN_CARDS.map(
          (plan) => plan.id
        ).filter(
          (planId) =>
            !upgradeablePlans.includes(
              planId
            )
        )
      : [];

  const isTopPlan =
    upgradeablePlans.length === 0 &&
    isApprovedOwner;

  const canSubmitOwnerUpgrade =
    Boolean(
      selectedPlan &&
        upgradeablePlans.includes(
          selectedPlan
        )
    );

  const handleOwnerPlanSelect = (
    planId
  ) => {
    if (
      upgradeablePlans.includes(
        planId
      )
    ) {
      setSelectedPlan(planId);
    }
  };

  const handlePlanSelect =
    isApprovedOwner
      ? handleOwnerPlanSelect
      : setSelectedPlan;

  const isPlanSelectable = (planId) =>
    !disabledPlans.includes(planId);

  const upgradePaymentRequired =
    !isBetaMode &&
    isSquareCheckoutEnabled() &&
    isApprovedOwner &&
    Boolean(selectedPlan) &&
    upgradeAmountDueCents > 0;

  const isPaymentFormReady =
    !upgradePaymentRequired ||
    Boolean(tokenizePayment);

  const upgradeButtonDisabled =
    submitting ||
    (upgradePaymentRequired &&
      !isPaymentFormReady);

  return (
    <AppShell className="sd-page--narrow">
      <PageNav />

      <div className="sd-upgrade-plan">
        <header className="sd-upgrade-plan__hero">
          <p className="sd-upgrade-plan__eyebrow">
            Subscription
          </p>
          <h1 className="sd-upgrade-plan__title">
            {isBetaMode
              ? SUBSCRIPTION_MODAL_COPY.title
              : isApprovedOwner
                ? "Manage Your Plan"
                : "Choose Your Plan"}
          </h1>
          {isBetaMode && (
            <div
              style={{
                marginBottom:
                  "var(--sd-space-md)",
              }}
            >
              <BetaTesterBadge />
            </div>
          )}
          <p className="sd-upgrade-plan__current">
            Current Plan:{" "}
            <strong>{currentPlan}</strong>
          </p>
          {isBetaMode && (
            <div className="sd-alert sd-alert--success">
              Beta mode is active. All
              features are unlocked and
              payment is not required.
            </div>
          )}
          {!isApprovedOwner &&
            !isBetaMode && (
            <p className="sd-text sd-text--muted sd-text--sm">
              {
                SUBSCRIPTION_MODAL_COPY.description
              }
            </p>
          )}
          {isApprovedOwner &&
            !isBetaMode && (
            <p className="sd-text sd-text--muted sd-text--sm">
              Select a higher plan to
              request an upgrade. You
              will pay only the upgrade
              balance before your request
              is reviewed.
            </p>
          )}
        </header>

        <section className="sd-upgrade-plan__section">
          <h2 className="sd-heading sd-heading--sm">
            {isApprovedOwner
              ? "Available Upgrades"
              : "Available Plans"}
          </h2>

          <OwnerPlanPricingCards
            selectedPlan={selectedPlan}
            onSelectPlan={
              handlePlanSelect
            }
            disabledPlans={
              disabledPlans
            }
            currentPlan={
              isApprovedOwner
                ? resolvedOwnerPlan
                : null
            }
          />

          <div className="sd-pricing-upgrade">
            <p className="sd-pricing-upgrade__text">
              {OWNER_PLAN_UPGRADE_NOTE}
            </p>
          </div>
        </section>

        <section className="sd-upgrade-plan__section">
          <h2 className="sd-heading sd-heading--sm">
            Plan Benefits
          </h2>
          <PlanBenefitsTable
            currentPlan={
              isApprovedOwner
                ? resolvedOwnerPlan
                : null
            }
            selectedPlan={selectedPlan}
          />
        </section>

        {shouldShowPaywalls() && (
        <section className="sd-upgrade-plan__section">
          <h2 className="sd-heading sd-heading--sm">
            Billing
            {selectedPlan ? (
              <span className="sd-upgrade-plan__billing-selected">
                Selected: {selectedPlan}
              </span>
            ) : null}
          </h2>
          {isSquareCheckoutEnabled() && (
            <SandboxPaymentBanner />
          )}
          <div className="sd-upgrade-plan__billing">
            {OWNER_PLAN_CARDS.map(
              (plan) => {
                const isSelected =
                  selectedPlan ===
                  plan.id;
                const isSelectable =
                  isPlanSelectable(
                    plan.id
                  );
                const rowClassName = `sd-upgrade-plan__billing-row ${
                  isSelected
                    ? "sd-upgrade-plan__billing-row--selected"
                    : "sd-upgrade-plan__billing-row--muted"
                } ${
                  isSelectable
                    ? "sd-upgrade-plan__billing-row--interactive"
                    : "sd-upgrade-plan__billing-row--disabled"
                }`;

                const rowContent = (
                  <>
                    <span>
                      {plan.name}
                    </span>
                    <span>
                      {plan.priceLabel}
                    </span>
                  </>
                );

                if (isSelectable) {
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      className={
                        rowClassName
                      }
                      onClick={() =>
                        handlePlanSelect(
                          plan.id
                        )
                      }
                      aria-pressed={
                        isSelected
                      }
                    >
                      {rowContent}
                    </button>
                  );
                }

                return (
                  <div
                    key={plan.id}
                    className={
                      rowClassName
                    }
                    aria-disabled="true"
                  >
                    {rowContent}
                  </div>
                );
              }
            )}
          </div>
          <p className="sd-text sd-text--muted sd-text--sm">
            {isSquareCheckoutEnabled()
              ? "All plans are billed annually through Square."
              : `${getCheckoutBlockedReason()} Annual billing only.`}
          </p>
        </section>
        )}

        {upgradePaymentRequired && (
          <section className="sd-upgrade-plan__section sd-upgrade-plan__payment">
            <h2 className="sd-heading sd-heading--sm">
              Upgrade Payment
            </h2>
            <p className="sd-text">
              Upgrade balance due now:{" "}
              <strong>
                {formatAmountDue(
                  upgradeAmountDueCents
                )}
              </strong>
            </p>
            <p className="sd-text sd-text--muted sd-text--sm">
              Payment is required before
              your upgrade request can be
              submitted for admin approval.
            </p>
            <SquarePaymentForm
              onTokenizeReady={
                handleTokenizeReady
              }
              onError={handlePaymentFormError}
            />
            {paymentFormError && (
              <div className="sd-alert sd-alert--warning">
                {paymentFormError}
              </div>
            )}
          </section>
        )}

        <div className="sd-upgrade-plan__actions">
          {isBetaMode ? (
            <Button
              variant="gold"
              size="lg"
              onClick={() =>
                navigate("/create-league")
              }
            >
              Create a League
            </Button>
          ) : !isApprovedOwner ? (
            <Button
              variant="gold"
              size="lg"
              onClick={() =>
                navigate(
                  "/owner-application",
                  {
                    state: {
                      selectedPlan,
                    },
                  }
                )
              }
              disabled={!selectedPlan}
            >
              {SUBSCRIPTION_MODAL_COPY.cta}
            </Button>
          ) : (
            <>
              {canSubmitOwnerUpgrade && (
                <Button
                  variant="gold"
                  size="lg"
                  onClick={
                    requestUpgrade
                  }
                  disabled={
                    upgradeButtonDisabled
                  }
                >
                  {upgradePaymentRequired &&
                  !isPaymentFormReady
                    ? "Waiting for payment form..."
                    : `Upgrade to ${selectedPlan}`}
                </Button>
              )}

              {isTopPlan && (
                <Button
                  variant="secondary"
                  disabled
                >
                  You are on the highest
                  plan
                </Button>
              )}

              <Button
                variant="secondary"
                onClick={() =>
                  navigate("/profile")
                }
              >
                Manage Subscription
              </Button>
            </>
          )}
        </div>

        {message && (
          <div className="sd-alert sd-alert--info">
            {message}
          </div>
        )}
      </div>
    </AppShell>
  );
}
