import {
  useEffect,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { auth, db } from "../../firebase";
import { Button } from "../ui";
import { useAppBetaMode } from "../../hooks/useAppBetaMode";

const DISMISS_KEY_PREFIX =
  "sd-public-launch-banner-dismissed";

function getDismissKey(userId) {
  if (!userId) {
    return null;
  }

  return `${DISMISS_KEY_PREFIX}:${userId}`;
}

function readDismissedFromStorage(
  dismissKey
) {
  if (!dismissKey) {
    return false;
  }

  try {
    return (
      localStorage.getItem(
        dismissKey
      ) === "true"
    );
  } catch {
    return false;
  }
}

export default function PublicLaunchBanner({
  userData = null,
}) {
  const navigate = useNavigate();
  const { isBetaMode } =
    useAppBetaMode();
  const userId =
    auth.currentUser?.uid ?? null;
  const dismissKey =
    getDismissKey(userId);
  const dismissedInProfile =
    userData?.publicLaunchBannerDismissed ===
    true;
  const [dismissedLocally, setDismissedLocally] =
    useState(() =>
      readDismissedFromStorage(
        dismissKey
      )
    );
  const [saving, setSaving] =
    useState(false);

  useEffect(() => {
    if (
      dismissedInProfile &&
      dismissKey
    ) {
      try {
        localStorage.setItem(
          dismissKey,
          "true"
        );
      } catch {
        // Ignore storage errors.
      }
      setDismissedLocally(true);
    }
  }, [
    dismissedInProfile,
    dismissKey,
  ]);

  const dismissed =
    dismissedInProfile ||
    dismissedLocally;

  if (isBetaMode || dismissed) {
    return null;
  }

  const handleDismiss = async () => {
    if (dismissKey) {
      try {
        localStorage.setItem(
          dismissKey,
          "true"
        );
      } catch {
        // Ignore storage errors.
      }
    }

    setDismissedLocally(true);

    if (!userId) {
      return;
    }

    setSaving(true);

    try {
      await updateDoc(
        doc(db, "users", userId),
        {
          publicLaunchBannerDismissed: true,
          publicLaunchBannerDismissedAt:
            serverTimestamp(),
        }
      );
    } catch (error) {
      console.error(
        "[PublicLaunchBanner] Failed to persist dismiss:",
        error
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="sd-alert sd-alert--success sd-public-launch-banner"
      role="status"
    >
      <div className="sd-public-launch-banner__content">
        <p className="sd-text">
          🎉 Saturday Dynasty is
          officially LIVE!
        </p>
        <p className="sd-text sd-text--sm">
          Create your own leagues with
          an Owner Membership starting
          at just $5 per season.
        </p>
        <div className="sd-row">
          <Button
            variant="gold"
            size="sm"
            onClick={() =>
              navigate(
                "/upgrade-plan"
              )
            }
          >
            View Owner Plans
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={saving}
            onClick={handleDismiss}
          >
            Dismiss
          </Button>
        </div>
      </div>
    </div>
  );
}
