/**
 * Canonical user profile fields written at registration
 * and kept in sync on username changes.
 */
export function buildCoreUserProfileFields({
  uid,
  username,
  email,
}) {
  const normalizedUsername =
    String(username || "").trim();
  const normalizedEmail =
    String(email || "")
      .trim()
      .toLowerCase();

  return {
    uid,
    username: normalizedUsername,
    usernameLower:
      normalizedUsername.toLowerCase(),
    email: normalizedEmail,
  };
}
