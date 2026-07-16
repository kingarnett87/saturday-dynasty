import {
  OWNER_PLAN_CARDS,
} from "../../data/ownerPlans";

export default function OwnerPlanPricingCards({
  selectedPlan = null,
  onSelectPlan,
  disabledPlans = [],
  currentPlan = null,
}) {
  return (
    <div className="sd-pricing-grid">
      {OWNER_PLAN_CARDS.map((plan) => {
        const isSelected =
          selectedPlan === plan.id;
        const isDisabled =
          disabledPlans.includes(
            plan.id
          );
        const isCurrent =
          currentPlan === plan.id;
        const isFeatured =
          plan.featured;
        const className = `sd-pricing-card ${
          isFeatured
            ? "sd-pricing-card--featured"
            : ""
        } ${
          isSelected
            ? "sd-pricing-card--selected"
            : ""
        } ${
          isCurrent
            ? "sd-pricing-card--current"
            : ""
        } ${
          isDisabled
            ? "sd-pricing-card--disabled"
            : ""
        } ${
          onSelectPlan && !isDisabled
            ? "sd-pricing-card--interactive"
            : ""
        }`;

        const content = (
          <>
            {isCurrent && (
              <span className="sd-pricing-card__badge sd-pricing-card__badge--current">
                Current Plan
              </span>
            )}
            {!isCurrent && isFeatured && (
              <span className="sd-pricing-card__badge">
                Most Popular
              </span>
            )}

            <h3 className="sd-pricing-card__name">
              {plan.name}
            </h3>

            <div className="sd-pricing-card__price">
              <span className="sd-pricing-card__amount">
                {plan.price}
              </span>
              <span className="sd-pricing-card__period">
                /year
              </span>
            </div>

            <ul className="sd-pricing-card__features">
              {plan.features.map(
                (feature) => (
                  <li
                    key={feature}
                  >
                    {feature}
                  </li>
                )
              )}
            </ul>
          </>
        );

        if (onSelectPlan && !isDisabled) {
          return (
            <button
              key={plan.id}
              type="button"
              className={className}
              onClick={() =>
                onSelectPlan(plan.id)
              }
              aria-pressed={isSelected}
            >
              {content}
            </button>
          );
        }

        return (
          <div
            key={plan.id}
            className={className}
            aria-disabled={isDisabled}
          >
            {content}
          </div>
        );
      })}
    </div>
  );
}
