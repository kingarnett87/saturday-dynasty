export function isEmailAddress(
  value
) {
  return (
    typeof value === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      value.trim()
    )
  );
}

export function resolvePublicDisplayName({
  username,
  email,
  uid,
  fallback = "Player",
}) {
  if (
    username &&
    !isEmailAddress(
      username
    )
  ) {
    return username.trim();
  }

  if (
    uid &&
    fallback === "Player"
  ) {
    return `Player_${uid.slice(0, 6)}`;
  }

  return fallback;
}

export function sanitizePublicLabel(
  value,
  uid
) {
  if (
    !value ||
    isEmailAddress(value)
  ) {
    return resolvePublicDisplayName(
      { uid }
    );
  }

  return value;
}
