import { FLAGSHIP_LEAGUE_NAME } from "../../utils/flagshipLeague";

const PICK_ROWS = [
  { key: "secTeam", label: "SEC" },
  { key: "bigTenTeam", label: "B1G" },
  { key: "accTeam", label: "ACC" },
  { key: "big12Team", label: "B12" },
  { key: "g5Team", label: "G5" },
];

export default function OfficialPicksMobileCard({
  picks,
  loading = false,
}) {
  if (loading) {
    return (
      <article className="sd-m-dash-card sd-m-dash-card--picks">
        <p className="sd-m-dash-card__loading">
          Loading official picks...
        </p>
      </article>
    );
  }

  if (!picks?.leagueId) {
    return null;
  }

  return (
    <article className="sd-m-dash-card sd-m-dash-card--picks">
      <div className="sd-m-dash-card__head">
        <h2 className="sd-m-dash-card__title">
          {FLAGSHIP_LEAGUE_NAME}
        </h2>
        <p className="sd-m-dash-card__sub">
          Max 20 points per week
        </p>
      </div>

      <ul className="sd-m-dash-picks">
        {PICK_ROWS.map((row) => (
          <li
            key={row.key}
            className="sd-m-dash-picks__chip"
          >
            <span className="sd-m-dash-picks__conf">
              {row.label}
            </span>
            <span className="sd-m-dash-picks__team">
              {picks[row.key] || "—"}
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}
