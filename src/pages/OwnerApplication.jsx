import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate, useLocation } from "react-router-dom";

import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import PageNav from "../components/PageNav";
import OwnerPlanPricingCards from "../components/owner/OwnerPlanPricingCards";
import SquarePaymentForm from "../components/subscription/SquarePaymentForm";
import { isAdminUser } from "../utils/admin";
import {
  assertCleanContent,
} from "../utils/contentSafety";
import {
  assertValidUsername,
} from "../utils/usernameValidation";
import {
  validateLeagueName,
} from "../utils/leagueNameUniqueness";
import {
  OWNER_PLAN_UPGRADE_NOTE,
  OWNER_PLAN_CARDS,
} from "../data/ownerPlans";
import { US_STATES } from "../data/usStates";
import {
  AGREEMENT_ITEMS,
  ENTRY_FEE_OPTIONS,
  EXPECTED_MEMBER_OPTIONS,
  LEAGUE_NAME_EXAMPLES,
  LEAGUE_TYPE_OPTIONS,
  RECRUITMENT_METHODS,
  showsPaidLeagueSection,
} from "../data/ownerApplicationForm";
import {
  getAmountDueCents,
  formatAmountDue,
  getCurrentOwnerPlan,
} from "../utils/ownerApplicationPricing";
import {
  submitPaidOwnerApplication,
} from "../utils/ownerApplicationSubmit";
import {
  shouldShowPaywalls,
} from "../utils/planPermissions";
import { useAppBetaMode } from "../hooks/useAppBetaMode";
import {
  isSquareCheckoutEnabled,
} from "../utils/subscriptionAccess";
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

const INITIAL_AGREEMENTS = {
  fairManagement: false,
  prizeDisputes: false,
  noMisrepresentation: false,
  revocation: false,
};

function ApplicationSection({
  title,
  children,
}) {
  return (
    <section className="sd-owner-app-form__section">
      <h2 className="sd-owner-app-form__section-title">
        {title}
      </h2>
      <div className="sd-owner-app-form__section-body">
        {children}
      </div>
    </section>
  );
}

function FormField({
  label,
  required = false,
  children,
  hint,
}) {
  return (
    <div className="sd-owner-app-form__field">
      <label className="sd-label">
        {label}
        {required && (
          <span className="sd-owner-app-form__required">
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p className="sd-text sd-text--muted sd-text--sm">
          {hint}
        </p>
      )}
    </div>
  );
}

function resolveInitialApplicationType(
  locationState
) {
  const requestedPlan =
    locationState?.selectedPlan;

  if (
    OWNER_PLAN_CARDS.some(
      (plan) =>
        plan.id === requestedPlan
    )
  ) {
    return requestedPlan;
  }

  return "Basic";
}

export default function OwnerApplication() {
  const location = useLocation();
  const { refreshUserDoc } = useAuth();
  const { isBetaMode } =
    useAppBetaMode();
  const paymentRequired =
    shouldShowPaywalls() &&
    isSquareCheckoutEnabled();

  const [applicationType, setApplicationType] =
    useState(() =>
      resolveInitialApplicationType(
        location.state
      )
    );

  const [fullName, setFullName] =
    useState("");
  const [username, setUsername] =
    useState("");
  const [email, setEmail] =
    useState("");
  const [state, setState] =
    useState("");
  const [phoneNumber, setPhoneNumber] =
    useState("");

  const [leagueName, setLeagueName] =
    useState("");
  const [leagueTypeIntent, setLeagueTypeIntent] =
    useState("Free League");
  const [expectedMembers, setExpectedMembers] =
    useState("2-10");

  const [hasExperience, setHasExperience] =
    useState("");
  const [experienceDescription, setExperienceDescription] =
    useState("");

  const [recruitmentMethods, setRecruitmentMethods] =
    useState([]);

  const [estimatedEntryFee, setEstimatedEntryFee] =
    useState("Under $25");
  const [prizePlan, setPrizePlan] =
    useState("");

  const [agreements, setAgreements] =
    useState(INITIAL_AGREEMENTS);

  const [message, setMessage] =
    useState("");
  const [submitting, setSubmitting] =
    useState(false);
  const [userData, setUserData] =
    useState(null);
  const [tokenizePayment, setTokenizePayment] =
    useState(null);
  const [paymentFormError, setPaymentFormError] =
    useState(null);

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

  const isAdmin = isAdminUser(
    auth.currentUser
  );

  const navigate = useNavigate();

  const showPaidSection =
    showsPaidLeagueSection(
      leagueTypeIntent
    );

  const allAgreementsAccepted =
    Object.values(agreements).every(
      Boolean
    );

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      setEmail(
        auth.currentUser?.email || ""
      );

      const userDoc = await getDoc(
        doc(
          db,
          "users",
          auth.currentUser.uid
        )
      );

      if (userDoc.exists()) {
        const data = userDoc.data();
        setUserData(data);
        setUsername(
          data.username || ""
        );
        setState(data.state || "");
        setFullName(
          data.fullName || ""
        );
      }
    } catch (error) {
      console.error(error);
    }
  };

  const toggleRecruitmentMethod = (
    method
  ) => {
    setRecruitmentMethods((current) =>
      current.includes(method)
        ? current.filter(
            (item) => item !== method
          )
        : [...current, method]
    );
  };

  const toggleAgreement = (id) => {
    setAgreements((current) => ({
      ...current,
      [id]: !current[id],
    }));
  };

  const canSubmit = useMemo(() => {
    if (!allAgreementsAccepted) {
      return false;
    }

    if (
      !fullName.trim() ||
      !username.trim() ||
      !email.trim() ||
      !state.trim() ||
      !leagueName.trim() ||
      !leagueTypeIntent ||
      !expectedMembers ||
      !hasExperience
    ) {
      return false;
    }

    if (
      hasExperience === "Yes" &&
      !experienceDescription.trim()
    ) {
      return false;
    }

    if (
      recruitmentMethods.length === 0
    ) {
      return false;
    }

    if (
      showPaidSection &&
      (!estimatedEntryFee ||
        !prizePlan.trim())
    ) {
      return false;
    }

    return true;
  }, [
    allAgreementsAccepted,
    fullName,
    username,
    email,
    state,
    leagueName,
    leagueTypeIntent,
    expectedMembers,
    hasExperience,
    experienceDescription,
    recruitmentMethods,
    showPaidSection,
    estimatedEntryFee,
    prizePlan,
  ]);

  const currentOwnerPlan =
    getCurrentOwnerPlan(userData);
  const amountDueCents =
    getAmountDueCents({
      currentPlan: currentOwnerPlan,
      requestedPlan: applicationType,
    });
  const amountDueLabel =
    formatAmountDue(amountDueCents);
  const paymentBlocked =
    shouldShowPaywalls() &&
    !isSquareCheckoutEnabled() &&
    amountDueCents > 0;

  const submitApplication = async () => {
    if (!canSubmit) {
      setMessage(
        "Please complete all required fields and accept the owner agreement."
      );
      return;
    }

    if (paymentBlocked) {
      setMessage(
        "Square checkout is not enabled yet. Owner applications require payment in live mode."
      );
      return;
    }

    setSubmitting(true);

    try {
      assertCleanContent(
        fullName
      );
      assertValidUsername(
        username
      );

      const leagueNameValidation =
        validateLeagueName(
          leagueName
        );

      if (
        !leagueNameValidation.valid
      ) {
        setMessage(
          leagueNameValidation.error
        );
        setSubmitting(false);
        return;
      }

      assertCleanContent(
        experienceDescription
      );
      assertCleanContent(
        prizePlan
      );

      for (const method of recruitmentMethods) {
        assertCleanContent(
          method
        );
      }

      const existingQuery = query(
        collection(
          db,
          "ownerApplications"
        ),
        where(
          "userId",
          "==",
          auth.currentUser.uid
        ),
        where(
          "applicationStatus",
          "==",
          "pending_review"
        )
      );

      const existingSnapshot =
        await getDocs(
          existingQuery
        );

      const hasPendingPaid =
        existingSnapshot.docs.some(
          (docSnap) =>
            docSnap.data()
              ?.paymentStatus ===
            "paid"
        );

      if (hasPendingPaid) {
        setMessage(
          "You already have a pending application."
        );
        setSubmitting(false);
        return;
      }

      const experienceText =
        hasExperience === "Yes"
          ? experienceDescription.trim()
          : "";

      let sourceId = null;

      if (
        paymentRequired &&
        amountDueCents > 0
      ) {
        if (!tokenizePayment) {
          setMessage(
            paymentFormError ||
              "Payment form is still loading. Wait for the secure card form above before submitting."
          );
          setSubmitting(false);
          return;
        }

        setMessage("");

        sourceId =
          await tokenizePayment();
      }

      const result =
        await submitPaidOwnerApplication({
        sourceId,
        applicationData: {
          email: email.trim(),
          username:
            username.trim(),
          applicationType,
          fullName:
            fullName.trim(),
          phoneNumber:
            phoneNumber.trim() ||
            null,
          state: state.trim(),
          leagueName:
            leagueName.trim(),
          leagueTypeIntent,
          expectedMembers,
          hasExperience:
            hasExperience === "Yes",
          experienceDescription:
            experienceText,
          recruitmentMethods,
          estimatedEntryFee:
            showPaidSection
              ? estimatedEntryFee
              : null,
          prizePlan:
            showPaidSection
              ? prizePlan.trim()
              : null,
          agreementAccepted: true,
          reason: experienceText,
        },
      });

      await refreshUserDoc();
      await loadUserProfile();

      setMessage(
        result?.subscriptionActivated
          ? "Payment received. Your owner plan is now active. Visit your profile to manage your membership."
          : "Your Owner Application has been submitted for review. An admin will review it soon."
      );

      setLeagueName("");
      setHasExperience("");
      setExperienceDescription("");
      setRecruitmentMethods([]);
      setPrizePlan("");
      setAgreements(INITIAL_AGREEMENTS);
    } catch (error) {
      console.error(error);
      setMessage(
        getUserFacingError(
          error,
          "Unable to submit your application. Please try again."
        )
      );
    }

    setSubmitting(false);
  };

  if (isAdmin) {
    return (
      <div
        style={{
          maxWidth: "900px",
          margin: "40px auto",
          textAlign: "center",
        }}
      >
        <PageNav />

        <h1>
          👑 Administrator
        </h1>

        <p>
          League owner applications
          and plan upgrades are not
          available for admin
          accounts.
        </p>

        <p>
          Use Admin Dashboard and
          Admin Scoring for league
          management.
        </p>

        <button
          onClick={() =>
            navigate(
              "/admin-dashboard"
            )
          }
          style={{
            padding:
              "12px 24px",
            marginTop:
              "10px",
          }}
        >
          Admin Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="sd-owner-application">
      <PageNav />

      <section className="sd-owner-application__hero">
        <h1 className="sd-owner-application__title">
          👑 League Owner Application
        </h1>

        <p className="sd-text">
          League ownership is an
          approved privilege.
        </p>

        <p className="sd-text sd-text--muted">
          Applications are reviewed
          within 24 hours.
        </p>
      </section>

      <section className="sd-owner-application__section">
        <h2 className="sd-heading sd-heading--lg">
          Owner Plans
        </h2>

        <OwnerPlanPricingCards
          selectedPlan={applicationType}
          onSelectPlan={setApplicationType}
        />

        <div className="sd-pricing-upgrade">
          <p className="sd-pricing-upgrade__text">
            {OWNER_PLAN_UPGRADE_NOTE}
          </p>
          <p className="sd-text sd-text--sm">
            Current plan:{" "}
            <strong>
              {currentOwnerPlan}
            </strong>
          </p>
          <p className="sd-text sd-text--sm">
            Amount due today:{" "}
            <strong>
              {amountDueLabel}
            </strong>
          </p>
          {isBetaMode && (
            <p className="sd-text sd-text--muted sd-text--sm">
              Beta mode: payment is waived
              for testing, but applications
              still require admin approval.
            </p>
          )}
        </div>
      </section>

      <section className="sd-owner-application__section">
        <h2 className="sd-heading sd-heading--lg">
          🏆 Owner Benefits
        </h2>

        <ul className="sd-owner-benefits">
          <li>
            ✓ Create and manage your own leagues
          </li>
          <li>
            ✓ Run public and private competitions
          </li>
          <li>
            ✓ Earn league owner revenue from paid leagues
          </li>
          <li>
            ✓ Build your own community
          </li>
          <li>
            ✓ Access advanced owner tools
          </li>
          <li>
            ✓ Grow your dynasty network
          </li>
        </ul>
      </section>

      <form
        className="sd-owner-app-form"
        onSubmit={(event) => {
          event.preventDefault();
          submitApplication();
        }}
      >
        <ApplicationSection title="Personal Information">
          <FormField
            label="Full Name"
            required
          >
            <input
              className="sd-input"
              type="text"
              value={fullName}
              onChange={(event) =>
                setFullName(
                  event.target.value
                )
              }
            />
          </FormField>

          <FormField
            label="Username"
            required
          >
            <input
              className="sd-input"
              type="text"
              value={username}
              onChange={(event) =>
                setUsername(
                  event.target.value
                )
              }
            />
          </FormField>

          <FormField
            label="Email"
            required
          >
            <input
              className="sd-input"
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(
                  event.target.value
                )
              }
            />
          </FormField>

          <FormField
            label="State"
            required
          >
            <select
              className="sd-select"
              value={state}
              onChange={(event) =>
                setState(
                  event.target.value
                )
              }
            >
              <option value="">
                Select State
              </option>
              {US_STATES.map(
                (stateName) => (
                  <option
                    key={stateName}
                    value={stateName}
                  >
                    {stateName}
                  </option>
                )
              )}
            </select>
          </FormField>

          <FormField label="Phone Number (optional)">
            <input
              className="sd-input"
              type="tel"
              value={phoneNumber}
              onChange={(event) =>
                setPhoneNumber(
                  event.target.value
                )
              }
            />
          </FormField>
        </ApplicationSection>

        <ApplicationSection title="League Information">
          <FormField
            label="League Name"
            required
            hint={`Examples: ${LEAGUE_NAME_EXAMPLES.join(", ")}`}
          >
            <input
              className="sd-input"
              type="text"
              value={leagueName}
              onChange={(event) =>
                setLeagueName(
                  event.target.value
                )
              }
            />
          </FormField>

          <FormField
            label="League Type Intent"
            required
          >
            <div className="sd-owner-app-form__radio-group">
              {LEAGUE_TYPE_OPTIONS.map(
                (option) => (
                  <label
                    key={option}
                    className="sd-owner-app-form__radio"
                  >
                    <input
                      type="radio"
                      name="leagueTypeIntent"
                      value={option}
                      checked={
                        leagueTypeIntent ===
                        option
                      }
                      onChange={(event) =>
                        setLeagueTypeIntent(
                          event.target
                            .value
                        )
                      }
                    />
                    {option}
                  </label>
                )
              )}
            </div>
          </FormField>

          <FormField
            label="Expected Members"
            required
          >
            <select
              className="sd-select"
              value={expectedMembers}
              onChange={(event) =>
                setExpectedMembers(
                  event.target.value
                )
              }
            >
              {EXPECTED_MEMBER_OPTIONS.map(
                (option) => (
                  <option
                    key={option}
                    value={option}
                  >
                    {option}
                  </option>
                )
              )}
            </select>
          </FormField>
        </ApplicationSection>

        <ApplicationSection title="League Owner Experience">
          <p className="sd-text">
            Have you ever run a fantasy
            league, pick&apos;em league,
            sports competition, or gaming
            community before?
          </p>

          <div className="sd-owner-app-form__radio-group">
            {["Yes", "No"].map(
              (option) => (
                <label
                  key={option}
                  className="sd-owner-app-form__radio"
                >
                  <input
                    type="radio"
                    name="hasExperience"
                    value={option}
                    checked={
                      hasExperience ===
                      option
                    }
                    onChange={(event) =>
                      setHasExperience(
                        event.target
                          .value
                      )
                    }
                  />
                  {option}
                </label>
              )
            )}
          </div>

          {hasExperience === "Yes" && (
            <FormField
              label="Tell us about your experience."
              required
            >
              <textarea
                className="sd-input sd-owner-application__textarea"
                rows="5"
                value={
                  experienceDescription
                }
                onChange={(event) =>
                  setExperienceDescription(
                    event.target.value
                  )
                }
              />
            </FormField>
          )}
        </ApplicationSection>

        <ApplicationSection title="Member Recruitment Plan">
          <p className="sd-text">
            How do you plan to recruit
            members?
          </p>

          <div className="sd-owner-app-form__checkbox-grid">
            {RECRUITMENT_METHODS.map(
              (method) => (
                <label
                  key={method}
                  className="sd-owner-app-form__checkbox"
                >
                  <input
                    type="checkbox"
                    checked={recruitmentMethods.includes(
                      method
                    )}
                    onChange={() =>
                      toggleRecruitmentMethod(
                        method
                      )
                    }
                  />
                  {method}
                </label>
              )
            )}
          </div>
        </ApplicationSection>

        {showPaidSection && (
          <ApplicationSection title="Paid League Details">
            <FormField
              label="Estimated Entry Fee"
              required
            >
              <select
                className="sd-select"
                value={estimatedEntryFee}
                onChange={(event) =>
                  setEstimatedEntryFee(
                    event.target.value
                  )
                }
              >
                {ENTRY_FEE_OPTIONS.map(
                  (option) => (
                    <option
                      key={option}
                      value={option}
                    >
                      {option}
                    </option>
                  )
                )}
              </select>
            </FormField>

            <FormField
              label="Prize Distribution Plan"
              required
              hint="Example: 1st Place 60%, 2nd Place 30%, 3rd Place 10%"
            >
              <textarea
                className="sd-input sd-owner-application__textarea"
                rows="4"
                value={prizePlan}
                onChange={(event) =>
                  setPrizePlan(
                    event.target.value
                  )
                }
              />
            </FormField>
          </ApplicationSection>
        )}

        <ApplicationSection title="Owner Agreement">
          <div className="sd-owner-app-form__agreements">
            {AGREEMENT_ITEMS.map(
              (item) => (
                <label
                  key={item.id}
                  className="sd-owner-app-form__checkbox sd-owner-app-form__checkbox--agreement"
                >
                  <input
                    type="checkbox"
                    checked={
                      agreements[
                        item.id
                      ]
                    }
                    onChange={() =>
                      toggleAgreement(
                        item.id
                      )
                    }
                  />
                  {item.label}
                </label>
              )
            )}
          </div>
        </ApplicationSection>

        {paymentRequired &&
          amountDueCents > 0 && (
            <ApplicationSection title="Payment">
              <p className="sd-text sd-text--sm">
                Complete payment before
                submitting your application.
                Your card will be charged{" "}
                <strong>
                  {amountDueLabel}
                </strong>
                . If your application is
                rejected, you will receive
                a full refund.
              </p>
              <SquarePaymentForm
                onTokenizeReady={
                  handleTokenizeReady
                }
                onError={
                  handlePaymentFormError
                }
              />
            </ApplicationSection>
          )}

        {paymentBlocked && (
          <div className="sd-alert sd-alert--warning">
            Square checkout is not enabled
            yet. Applications cannot be
            submitted until payment is
            configured.
          </div>
        )}

        <button
          type="submit"
          className="sd-btn sd-btn--gold sd-owner-application__submit"
          disabled={
            !canSubmit ||
            submitting ||
            paymentBlocked
          }
        >
          {paymentRequired &&
          amountDueCents > 0
            ? `Pay ${amountDueLabel} & Submit Application`
            : "Submit Application"}
        </button>

        {message && (
          <p className="sd-owner-application__message">
            {message}
          </p>
        )}
      </form>
    </div>
  );
}
