import {
  assertCleanContent,
} from "./contentSafety";

export const USERNAME_MIN_LENGTH = 4;

export const USERNAME_MAX_LENGTH = 20;

export const USERNAME_REGEX =
  /^[A-Za-z0-9_]{4,20}$/;

export const USERNAME_HELPER_TEXT =
  "Usernames must be 4-20 characters, contain at least 1 number, and may only use letters, numbers, and underscores.";

const RESERVED_USERNAME_PREFIXES = [
  "admin",
  "official",
  "support",
  "commissioner",
];

const ADMIN_IMPERSONATION_TERMS = [
  "kingarnett87",
  "saturdaydynasty",
];

export function validateUsername(
  username
) {
  const trimmed = (username || "")
    .trim();

  if (
    trimmed.length <
    USERNAME_MIN_LENGTH
  ) {
    return {
      valid: false,
      error:
        "Username must be at least 4 characters.",
      trimmed,
    };
  }

  if (
    trimmed.length >
    USERNAME_MAX_LENGTH
  ) {
    return {
      valid: false,
      error:
        "Username must be 20 characters or less.",
      trimmed,
    };
  }

  if (
    !USERNAME_REGEX.test(
      trimmed
    )
  ) {
    return {
      valid: false,
      error:
        "Username may only contain letters, numbers, and underscores.",
      trimmed,
    };
  }

  if (!/\d/.test(trimmed)) {
    return {
      valid: false,
      error:
        "Username must contain at least 1 number.",
      trimmed,
    };
  }

  try {
    assertCleanContent(
      trimmed
    );
  } catch (error) {
    return {
      valid: false,
      error: error.message,
      trimmed,
    };
  }

  const reservedPrefixError =
    getReservedUsernameError(
      trimmed
    );

  if (reservedPrefixError) {
    return {
      valid: false,
      error: reservedPrefixError,
      trimmed,
    };
  }

  return {
    valid: true,
    error: null,
    trimmed,
  };
}

export function getReservedUsernameError(
  username
) {
  const normalized = String(
    username || ""
  )
    .trim()
    .toLowerCase();

  for (const prefix of RESERVED_USERNAME_PREFIXES) {
    if (
      normalized === prefix ||
      normalized.startsWith(prefix)
    ) {
      return `Usernames cannot start with "${prefix}".`;
    }
  }

  for (const term of ADMIN_IMPERSONATION_TERMS) {
    if (
      normalized.includes(term)
    ) {
      return "This username is reserved and cannot be used.";
    }
  }

  return null;
}

export function assertValidUsername(
  username
) {
  const validation =
    validateUsername(
      username
    );

  if (!validation.valid) {
    throw new Error(
      validation.error
    );
  }

  return validation.trimmed;
}
