function formatPlacement(rank) {
  if (!rank || rank >= 999) {
    return "—";
  }

  const mod100 = rank % 100;
  const mod10 = rank % 10;
  let suffix = "th";

  if (mod100 < 11 || mod100 > 13) {
    if (mod10 === 1) {
      suffix = "st";
    } else if (mod10 === 2) {
      suffix = "nd";
    } else if (mod10 === 3) {
      suffix = "rd";
    }
  }

  return `#${rank}${suffix}`;
}

export default function MobileOtherLeaguesList({
  leagues = [],
  loading = false,
  onOpenLeague,
}) {
  if (loading) {
    return (
      <section className="sd-m-other-leagues">
        <h2 className="sd-m-other-leagues__title">
          My Leagues
        </h2>
        <p className="sd-m-other-leagues__status">
          Loading leagues...
        </p>
      </section>
    );
  }

  if (!leagues.length) {
    return null;
  }

  return (
    <section className="sd-m-other-leagues">
      <h2 className="sd-m-other-leagues__title">
        My Leagues
      </h2>
      <ul className="sd-m-other-leagues__list">
        {leagues.map((league) => (
          <li key={league.id}>
            <button
              type="button"
              className="sd-m-other-leagues__item"
              onClick={() =>
                onOpenLeague(league.id)
              }
            >
              <span className="sd-m-other-leagues__name">
                {league.leagueName}
              </span>
              <span className="sd-m-other-leagues__meta">
                {formatPlacement(
                  league.placement
                )}
                <span
                  className="sd-m-other-leagues__divider"
                  aria-hidden="true"
                >
                  ·
                </span>
                {league.totalPoints || 0}{" "}
                pts
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
