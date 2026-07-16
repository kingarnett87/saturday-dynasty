export default function OfficialScoringContent() {
  return (
    <>
      <ul
        className="sd-text"
        style={{
          margin: 0,
          paddingLeft: "1.25rem",
        }}
      >
        <li>Win Game = +1</li>
        <li>Defeat Ranked Team = +2</li>
        <li>Cover Spread = +1</li>
        <li>
          Lose to 10+ Point Underdog = -3
        </li>
      </ul>
      <hr className="sd-divider" />
      <p className="sd-text sd-text--muted sd-text--sm">
        Maximum 4 points per team ·
        Maximum 20 points per player
      </p>
      <p className="sd-text sd-text--muted sd-text--sm">
        Weekly Maximum: 20 Points
        <br />
        Season Maximum: Unlimited
      </p>
    </>
  );
}
