const APP_URLS = {
  production: "https://saturdaydynasty.app",
  development: "http://localhost:5173",
};

const PRODUCTION_APP_URL =
  APP_URLS.production;

const DEFAULT_EMAIL_FROM =
  "Saturday Dynasty <notifications@saturdaydynasty.app>";

function resolveAppBaseUrl() {
  if (
    process.env.APP_BASE_URL &&
    String(process.env.APP_BASE_URL).trim()
  ) {
    return String(
      process.env.APP_BASE_URL
    ).trim();
  }

  if (
    process.env.FUNCTIONS_EMULATOR ===
    "true"
  ) {
    return APP_URLS.development;
  }

  return APP_URLS.production;
}

const APP_BASE_URL = resolveAppBaseUrl();

function appUrl(path = "") {
  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  return `${APP_BASE_URL}${normalizedPath}`;
}

function buildJoinLeagueUrl(leagueCode) {
  const {
    buildJoinLeagueUrl:
      buildInviteUrl,
  } = require("./appLinks");

  return buildInviteUrl(leagueCode);
}

const APP_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://saturday-dynasty.web.app",
  "https://saturday-dynasty.firebaseapp.com",
  PRODUCTION_APP_URL,
  "https://www.saturdaydynasty.app",
];

module.exports = {
  APP_URLS,
  PRODUCTION_APP_URL,
  APP_BASE_URL,
  APP_ALLOWED_ORIGINS,
  DEFAULT_EMAIL_FROM,
  appUrl,
  buildJoinLeagueUrl,
};
