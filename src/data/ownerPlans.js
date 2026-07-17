import {
  SUBSCRIPTION_PLANS,
  FOUNDING_OWNER_PROMO,
} from "../config/subscriptionPlans";

export const FREE_FAN_PLAN = {
  id: "Free",
  name: SUBSCRIPTION_PLANS.free.name,
  price: "Free",
  priceLabel: "Free",
  features:
    SUBSCRIPTION_PLANS.free.features,
};

export const OWNER_PLAN_CARDS = [
  {
    id: "Basic",
    name: "Basic Owner",
    price: "$5",
    priceLabel: "$5/year",
    tier: "basic",
    features: [
      "1 League",
      "10 Members Per League",
    ],
  },
  {
    id: "Premium",
    name: "Premium Owner",
    price: "$15",
    priceLabel: "$15/year",
    tier: "premium",
    features: [
      "3 Leagues",
      "20 Members Per League",
      "Custom League Logo",
      "League Chat",
    ],
  },
  {
    id: "Pro",
    name: "Pro Owner",
    price: "$25",
    priceLabel: "$25/year",
    tier: "pro",
    featured: true,
    features: [
      "5 Leagues",
      "50 Members Per League",
      "Email Invites",
      "Advanced Statistics",
      "Weekly Reports",
    ],
  },
  {
    id: "Elite",
    name: "Elite Owner",
    price: "$50",
    priceLabel: "$50/year",
    tier: "elite",
    features: [
      "10 Leagues",
      "Unlimited Members",
      "Public Leagues",
      "Email Invites",
      "SMS Invites",
      "Featured Challenge League",
      "Priority Support",
    ],
  },
];

export const FOUNDING_OWNER_CARD = {
  id: FOUNDING_OWNER_PROMO.id,
  name: FOUNDING_OWNER_PROMO.name,
  price: "$5",
  priceLabel:
    FOUNDING_OWNER_PROMO.priceLabel,
  description:
    FOUNDING_OWNER_PROMO.description,
  tier: FOUNDING_OWNER_PROMO.tier,
  features: [
    "1 League",
    "10 Members Per League",
    "Lifetime $5 annual renewal",
  ],
};

export const OWNER_PLAN_UPGRADE_NOTE =
  "All owner plans are billed annually. Plan upgrades charge only the upgrade balance before admin approval.";

export const SUBSCRIPTION_MODAL_COPY = {
  title: "Become a League Owner",
  description:
    "Create and manage your own Saturday Dynasty leagues. Invite friends, build communities, and compete all season long.",
  cta: "Upgrade to Owner",
};

export function getOwnerPlanSelectLabel(
  planId
) {
  const plan = OWNER_PLAN_CARDS.find(
    (item) => item.id === planId
  );

  if (!plan) {
    return planId;
  }

  return `${plan.name} - ${plan.priceLabel}`;
}
