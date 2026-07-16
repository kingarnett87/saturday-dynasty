import {
  LEAGUE_NAME_HELPER_TEXT,
  LEAGUE_NAME_MAX_LENGTH,
  LEAGUE_NAME_MIN_LENGTH,
} from "../utils/leagueNameUniqueness";
import {
  OFFENSIVE_LANGUAGE_MESSAGE,
} from "../utils/contentSafety";

export default function LeagueNameField({
  value,
  onChange,
  disabled = false,
  id = "league-name",
  placeholder = "League Name",
}) {
  const trimmedLength = value.trim()
    .length;
  const minReached =
    trimmedLength >=
    LEAGUE_NAME_MIN_LENGTH;

  return (
    <div className="sd-league-name-field">
      <input
        id={id}
        className="sd-input sd-league-name-field__input"
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        maxLength={
          LEAGUE_NAME_MAX_LENGTH
        }
        required
      />

      <p className="sd-league-name-field__helper">
        {LEAGUE_NAME_HELPER_TEXT}
      </p>

      <p className="sd-league-name-field__helper">
        {OFFENSIVE_LANGUAGE_MESSAGE}
      </p>

      <p
        className={`sd-league-name-field__counter ${
          minReached
            ? "sd-league-name-field__counter--valid"
            : ""
        }`}
      >
        {trimmedLength} /{" "}
        {LEAGUE_NAME_MIN_LENGTH}{" "}
        minimum
      </p>
    </div>
  );
}
