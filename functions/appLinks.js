const fs = require("fs");
const path = require("path");

function loadMobileAppLinksConfig() {
  const candidates = [
    path.join(
      __dirname,
      "shared",
      "mobileAppLinks.json"
    ),
    path.join(
      __dirname,
      "..",
      "shared",
      "mobileAppLinks.json"
    ),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return require(candidate);
    }
  }

  throw new Error(
    "mobileAppLinks.json not found in functions/shared or repo shared/."
  );
}

const sharedConfig =
  loadMobileAppLinksConfig();

const PRODUCTION_APP_URL =
  "https://saturdaydynasty.app";

const MOBILE_APP_LINK_CONFIG =
  sharedConfig;

function normalizeLeagueCode(code) {
  return String(code || "")
    .trim()
    .toUpperCase();
}

function buildLeagueInvitePath(code) {
  const normalized =
    normalizeLeagueCode(code);

  if (!normalized) {
    return "/join";
  }

  return `/join/${encodeURIComponent(normalized)}`;
}

function buildLeagueInviteUrl(
  code,
  baseUrl = PRODUCTION_APP_URL
) {
  return `${baseUrl}${buildLeagueInvitePath(code)}`;
}

function buildJoinLeagueWebPath(code) {
  const normalized =
    normalizeLeagueCode(code);

  if (!normalized) {
    return "/join-league";
  }

  return `/join-league?code=${encodeURIComponent(normalized)}`;
}

function buildJoinLeagueWebUrl(
  code,
  baseUrl = PRODUCTION_APP_URL
) {
  return `${baseUrl}${buildJoinLeagueWebPath(code)}`;
}

function buildJoinLeagueUrl(leagueCode) {
  return buildLeagueInviteUrl(leagueCode);
}

module.exports = {
  MOBILE_APP_LINK_CONFIG,
  normalizeLeagueCode,
  buildLeagueInvitePath,
  buildLeagueInviteUrl,
  buildJoinLeagueWebPath,
  buildJoinLeagueWebUrl,
  buildJoinLeagueUrl,
};
