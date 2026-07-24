import { useEffect, useMemo } from "react";
import {
  Navigate,
  useParams,
} from "react-router-dom";

import AppShell from "../components/layout/AppShell";
import Logo from "../components/common/Logo";
import {
  normalizeLeagueCode,
  resolveJoinInviteDestination,
} from "../config/appLinks";
import {
  savePendingLeagueInvite,
} from "../utils/pendingLeagueInvite";

const PLATFORM_LABELS = {
  ios: "iOS",
  android: "Android",
  desktop: "web",
};

export default function JoinInviteRedirect() {
  const { code: routeCode = "" } =
    useParams();

  const normalizedCode =
    normalizeLeagueCode(routeCode);

  const destination = useMemo(() => {
    if (!normalizedCode) {
      return null;
    }

    return resolveJoinInviteDestination(
      normalizedCode
    );
  }, [normalizedCode]);

  useEffect(() => {
    if (!normalizedCode) {
      return;
    }

    savePendingLeagueInvite({
      code: normalizedCode,
      source: "universal_link",
    });
  }, [normalizedCode]);

  if (!normalizedCode) {
    return (
      <Navigate
        to="/join-league"
        replace
      />
    );
  }

  if (
    !destination ||
    destination.destination === "web"
  ) {
    return (
      <Navigate
        to={`/join-league?code=${encodeURIComponent(normalizedCode)}`}
        replace
      />
    );
  }

  const storeUrl =
    destination.platform === "ios"
      ? destination.appStoreUrl
      : destination.playStoreUrl;

  return (
    <AppShell>
      <div className="sd-join-redirect">
        <Logo size="md" />
        <h1 className="sd-join-redirect__title">
          Join Saturday Dynasty
        </h1>
        <p className="sd-join-redirect__copy">
          League invite detected on{" "}
          {PLATFORM_LABELS[
            destination.platform
          ] || "your device"}
          .
        </p>
        <p className="sd-join-redirect__code">
          Code:{" "}
          <strong>{normalizedCode}</strong>
        </p>
        <div className="sd-join-redirect__actions">
          {storeUrl ? (
            <a
              className="sd-btn sd-btn--gold sd-join-redirect__button"
              href={storeUrl}
            >
              Get the app
            </a>
          ) : null}
          <a
            className="sd-btn sd-btn--secondary sd-join-redirect__button"
            href={destination.fallbackUrl}
          >
            Continue on web
          </a>
        </div>
      </div>
    </AppShell>
  );
}
