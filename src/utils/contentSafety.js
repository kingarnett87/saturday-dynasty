export const OFFENSIVE_LANGUAGE_MESSAGE =
  "Saturday Dynasty does not allow offensive, abusive, or inappropriate language.";

export const OFFENSIVE_LANGUAGE_ERROR =
  "Offensive language is not allowed.";

const PROFANITY_TERMS = [
  "fuck",
  "fuk",
  "fuq",
  "shit",
  "bitch",
  "bastard",
  "asshole",
  "cunt",
  "dick",
  "pussy",
  "whore",
  "slut",
  "nigger",
  "nigga",
  "faggot",
  "fag",
  "retard",
  "rape",
  "nazi",
  "kike",
  "spic",
  "chink",
  "coon",
  "dyke",
  "tranny",
  "pedophile",
  "pedo",
  "hitler",
  "lynch",
];

function normalizeForProfanityCheck(
  value
) {
  return String(value || "")
    .toLowerCase()
    .replace(/[@]/g, "a")
    .replace(/0/g, "o")
    .replace(/1|!/g, "i")
    .replace(/3/g, "e")
    .replace(/4|\$/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function containsProfanity(
  value
) {
  const normalized =
    normalizeForProfanityCheck(
      value
    );

  if (!normalized) {
    return false;
  }

  const padded = ` ${normalized} `;

  return PROFANITY_TERMS.some(
    (term) =>
      padded.includes(
        ` ${term} `
      ) ||
      normalized.startsWith(
        `${term} `
      ) ||
      normalized.endsWith(
        ` ${term}`
      ) ||
      normalized === term
  );
}

export function assertCleanContent(
  value
) {
  if (
    containsProfanity(value)
  ) {
    throw new Error(
      OFFENSIVE_LANGUAGE_ERROR
    );
  }
}
