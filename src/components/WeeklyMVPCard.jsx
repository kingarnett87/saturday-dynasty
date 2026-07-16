import {
  formatWeeklyMvpDisplayNames,
} from "../utils/weeklyMvp";
import {
  sanitizePublicLabel,
} from "../utils/publicDisplay";

export default function WeeklyMVPCard({
  week,
  username,
  winners,
  points,
  highlight = false,
}) {
  const displayNames =
    winners?.length
      ? formatWeeklyMvpDisplayNames(
          winners
        )
      : sanitizePublicLabel(
          username
        );

  const resolvedNames =
    displayNames ||
    (winners?.length === 1
      ? sanitizePublicLabel(
          winners[0].username,
          winners[0].memberId
        )
      : "");

  if (
    !week ||
    !resolvedNames
  ) {
    return null;
  }

  const isCoMvp =
    winners?.length > 1;

  return (
    <div
      className={`sd-weekly-mvp-card ${
        highlight
          ? "sd-weekly-mvp-card--highlight"
          : ""
      }`}
    >
      <h3 className="sd-weekly-mvp-card__title">
        <span
          className="sd-weekly-mvp-card__trophy"
          aria-hidden="true"
        >
          🏆
        </span>{" "}
        Week {week}{" "}
        {isCoMvp ? "Co-MVPs" : "MVP"}
      </h3>

      <p className="sd-weekly-mvp-card__username">
        {resolvedNames}
      </p>

      <p className="sd-weekly-mvp-card__points">
        {points} Points
      </p>
    </div>
  );
}
