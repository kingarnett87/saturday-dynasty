import {
  formatAnnouncementDate,
} from "../../utils/formatters";
import {
  showsPaidLeagueSection,
} from "../../data/ownerApplicationForm";

function DetailSection({
  title,
  children,
}) {
  return (
    <section className="sd-owner-app-modal__section">
      <h3 className="sd-owner-app-modal__section-title">
        {title}
      </h3>
      {children}
    </section>
  );
}

function DetailRow({
  label,
  value,
}) {
  return (
    <p className="sd-owner-app-modal__row">
      <strong>{label}:</strong>{" "}
      {value || "—"}
    </p>
  );
}

export default function OwnerApplicationDetailsModal({
  application,
  onClose,
}) {
  if (!application) {
    return null;
  }

  const showPaid =
    showsPaidLeagueSection(
      application.leagueTypeIntent
    );

  const submittedLabel =
    application.submittedAt
      ? formatAnnouncementDate(
          application.submittedAt
        )
      : "—";

  const experienceLabel =
    application.hasExperience ===
      true ||
    application.hasExperience ===
      "Yes"
      ? "Yes"
      : application.hasExperience ===
          false ||
        application.hasExperience ===
          "No"
        ? "No"
        : "—";

  const recruitmentList =
    application.recruitmentMethods?.length
      ? application.recruitmentMethods.join(
          ", "
        )
      : "—";

  return (
    <div
      className="sd-owner-app-modal__overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="sd-owner-app-modal"
        onClick={(event) =>
          event.stopPropagation()
        }
        role="dialog"
        aria-modal="true"
        aria-labelledby="owner-app-modal-title"
      >
        <div className="sd-owner-app-modal__header">
          <h2 id="owner-app-modal-title">
            Owner Application Details
          </h2>
          <button
            type="button"
            className="sd-owner-app-modal__close"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="sd-owner-app-modal__body">
          <DetailSection title="Personal Information">
            <DetailRow
              label="Full Name"
              value={
                application.fullName
              }
            />
            <DetailRow
              label="Username"
              value={
                application.username
              }
            />
            <DetailRow
              label="Email"
              value={application.email}
            />
            <DetailRow
              label="State"
              value={application.state}
            />
            <DetailRow
              label="Phone Number"
              value={
                application.phoneNumber
              }
            />
          </DetailSection>

          <DetailSection title="League Information">
            <DetailRow
              label="League Name"
              value={
                application.leagueName
              }
            />
            <DetailRow
              label="League Type"
              value={
                application.leagueTypeIntent
              }
            />
            <DetailRow
              label="Expected Members"
              value={
                application.expectedMembers
              }
            />
            <DetailRow
              label="Requested Plan"
              value={
                application.applicationType
              }
            />
            <DetailRow
              label="Submitted"
              value={submittedLabel}
            />
          </DetailSection>

          <DetailSection title="Experience">
            <DetailRow
              label="Experience"
              value={experienceLabel}
            />
            {(application.experienceDescription ||
              application.reason) && (
              <div className="sd-owner-app-modal__block">
                <strong>
                  Description
                </strong>
                <p>
                  {application.experienceDescription ||
                    application.reason}
                </p>
              </div>
            )}
          </DetailSection>

          <DetailSection title="Recruitment Plan">
            <DetailRow
              label="Recruitment Methods"
              value={recruitmentList}
            />
          </DetailSection>

          {showPaid && (
            <DetailSection title="Paid League Details">
              <DetailRow
                label="Estimated Entry Fee"
                value={
                  application.estimatedEntryFee
                }
              />
              {application.prizePlan && (
                <div className="sd-owner-app-modal__block">
                  <strong>
                    Prize Distribution Plan
                  </strong>
                  <p>
                    {
                      application.prizePlan
                    }
                  </p>
                </div>
              )}
            </DetailSection>
          )}

          <DetailSection title="Agreement Status">
            <DetailRow
              label="Agreement Accepted"
              value={
                application.agreementAccepted
                  ? "Yes"
                  : "No"
              }
            />
          </DetailSection>
        </div>
      </div>
    </div>
  );
}
