export const APP_URLS = {
  production: "https://saturdaydynasty.app",
  development: "http://localhost:5173",
};

export const PRODUCTION_APP_URL =
  APP_URLS.production;

export const APP_BASE_URL =
  import.meta.env.PROD
    ? APP_URLS.production
    : APP_URLS.development;

export {
  buildJoinLeagueWebPath,
  buildJoinLeagueWebUrl,
  buildLeagueInvitePath,
  buildLeagueInviteUrl,
  buildProductionLeagueInviteUrl,
  detectPlatform,
  normalizeLeagueCode,
  resolveJoinInviteDestination,
} from "./appLinks";

export function appUrl(path = "") {
  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  return `${APP_BASE_URL}${normalizedPath}`;
}

export function productionAppUrl(path = "") {
  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  return `${PRODUCTION_APP_URL}${normalizedPath}`;
}
