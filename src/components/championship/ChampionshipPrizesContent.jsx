import {
  CHAMPIONSHIP_PRIZES,
  CHAMPIONSHIP_PRIZES_FOOTER,
  CHAMPIONSHIP_PRIZES_SUBTITLE,
  CHAMPIONSHIP_PRIZES_TITLE,
} from "../../data/championshipPrizes";

export default function ChampionshipPrizesContent({
  compact = false,
}) {
  return (
    <div
      className={`sd-championship-prizes ${
        compact
          ? "sd-championship-prizes--compact"
          : ""
      }`}
    >
      <header className="sd-championship-prizes__header">
        <p className="sd-championship-prizes__eyebrow">
          Full Season Championship
        </p>
        <h2 className="sd-championship-prizes__title">
          {CHAMPIONSHIP_PRIZES_TITLE}
        </h2>
        <p className="sd-championship-prizes__subtitle">
          {CHAMPIONSHIP_PRIZES_SUBTITLE}
        </p>
      </header>

      <div className="sd-championship-prizes__grid">
        {CHAMPIONSHIP_PRIZES.map(
          (prize) => (
            <article
              key={prize.id}
              className={`sd-championship-prize-card sd-championship-prize-card--${prize.theme}`}
            >
              <div className="sd-championship-prize-card__shine" />
              <div className="sd-championship-prize-card__icons">
                <span
                  className="sd-championship-prize-card__trophy"
                  aria-hidden="true"
                >
                  🏆
                </span>
                <span
                  className="sd-championship-prize-card__ring"
                  aria-hidden="true"
                >
                  💍
                </span>
              </div>
              <p className="sd-championship-prize-card__medal">
                {prize.medal}
              </p>
              <h3 className="sd-championship-prize-card__place">
                {prize.place}
              </h3>
              <ul className="sd-championship-prize-card__list">
                {prize.items.map(
                  (item) => (
                    <li
                      key={item}
                    >
                      {item}
                    </li>
                  )
                )}
              </ul>
            </article>
          )
        )}
      </div>

      <p className="sd-championship-prizes__footer">
        {CHAMPIONSHIP_PRIZES_FOOTER}
      </p>
    </div>
  );
}
