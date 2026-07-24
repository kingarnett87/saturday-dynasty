import {
  APP_BASE_URL,
  PRODUCTION_APP_URL,
} from "./appUrls";
import { MOBILE_APP_LINK_CONFIG } from "./mobileAppLinks";

export function normalizeLeagueCode(code) {
  return String(code || "")
    .trim()
    .toUpperCase();
}

export function buildLeagueInvitePath(code) {
  const normalized =
    normalizeLeagueCode(code);

  if (!normalized) {
    return "/join";
  }

  return `/join/${encodeURIComponent(normalized)}`;
}

export function buildLeagueInviteUrl(
  code,
  baseUrl = APP_BASE_URL
) {
  return `${baseUrl}${buildLeagueInvitePath(code)}`;
}

export function buildProductionLeagueInviteUrl(
  code
) {
  return buildLeagueInviteUrl(
    code,
    PRODUCTION_APP_URL
  );
}

export function buildJoinLeagueWebPath(code) {
  const normalized =
    normalizeLeagueCode(code);

  if (!normalized) {
    return "/join-league";
  }

  return `/join-league?code=${encodeURIComponent(normalized)}`;
}

export function buildJoinLeagueWebUrl(
  code,
  baseUrl = APP_BASE_URL
) {
  return `${baseUrl}${buildJoinLeagueWebPath(code)}`;
}

export function detectPlatform(
  userAgent = typeof navigator !==
    "undefined"
    ? navigator.userAgent
    : ""
) {
  const ua = String(userAgent || "");

  if (
    /iPad|iPhone|iPod/.test(ua) ||
    (typeof navigator !== "undefined" &&
      navigator.platform === "MacIntel" &&
      navigator.maxTouchPoints > 1)
  ) {
    return "ios";
  }

  if (/Android/i.test(ua)) {
    return "android";
  }

  return "desktop";
}

export function resolveJoinInviteDestination(
  code,
  options = {}
) {
  const platform =
    options.platform ??
    detectPlatform(options.userAgent);
  const baseUrl =
    options.baseUrl ?? APP_BASE_URL;
  const webJoinUrl =
    buildJoinLeagueWebUrl(
      code,
      baseUrl
    );
  const inviteUrl =
    buildLeagueInviteUrl(
      code,
      baseUrl
    );
  const config =
    options.config ??
    MOBILE_APP_LINK_CONFIG;

  if (!config.routeToNativeApps) {
    return {
      platform,
      destination: "web",
      url: webJoinUrl,
      inviteUrl,
      reason: "native_apps_unpublished",
    };
  }

  if (
    platform === "ios" &&
    config.ios?.appStoreUrl
  ) {
    return {
      platform,
      destination: "ios",
      url: webJoinUrl,
      inviteUrl,
      appStoreUrl: config.ios.appStoreUrl,
      fallbackUrl: webJoinUrl,
    };
  }

  if (
    platform === "android" &&
    config.android?.playStoreUrl
  ) {
    return {
      platform,
      destination: "android",
      url: webJoinUrl,
      inviteUrl,
      playStoreUrl:
        config.android.playStoreUrl,
      fallbackUrl: webJoinUrl,
    };
  }

  return {
    platform,
    destination: "web",
    url: webJoinUrl,
    inviteUrl,
    reason: "web_fallback",
  };
}
