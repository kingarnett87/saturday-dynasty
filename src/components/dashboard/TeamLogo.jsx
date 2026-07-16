import { teamInitials } from "../../utils/gamedaySchedule";

export default function TeamLogo({
  team,
  logoUrl,
  size = 36,
}) {
  const style = {
    width: size,
    height: size,
  };

  if (logoUrl) {
    return (
      <img
        className="sd-team-logo"
        src={logoUrl}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        style={style}
      />
    );
  }

  return (
    <span
      className="sd-team-logo sd-team-logo--fallback"
      style={style}
      aria-hidden="true"
    >
      {teamInitials(team)}
    </span>
  );
}
