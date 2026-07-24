import {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  useNavigate,
} from "react-router-dom";

import AppLoading from "./common/AppLoading";
import {
  setFlashMessage,
} from "../utils/flashMessage";
import {
  logError,
} from "../utils/logger";
import {
  loadPendingLeagueInvite,
  processPendingLeagueInvite,
} from "../utils/pendingLeagueInvite";

export default function PendingLeagueInviteHandler({
  user,
  enabled = true,
  onComplete,
}) {
  const navigate = useNavigate();
  const startedRef = useRef(false);
  const [
    processing,
    setProcessing,
  ] = useState(
    () =>
      enabled &&
      Boolean(
        loadPendingLeagueInvite()
          ?.code
      )
  );

  useEffect(() => {
    if (
      !enabled ||
      !user?.uid ||
      startedRef.current
    ) {
      return;
    }

    const pending =
      loadPendingLeagueInvite();

    if (!pending?.code) {
      setProcessing(false);
      return;
    }

    startedRef.current = true;
    setProcessing(true);

    let cancelled = false;

    const resumeInvite = async () => {
      try {
        const result =
          await processPendingLeagueInvite(
            user
          );

        if (cancelled) {
          return;
        }

        if (
          result.processed &&
          result.homePath
        ) {
          if (
            result.action ===
            "joined"
          ) {
            setFlashMessage(
              `Welcome to ${result.leagueName}!`,
              "success"
            );
          }

          navigate(result.homePath, {
            replace: true,
          });
          return;
        }

        if (result.message) {
          setFlashMessage(
            result.message,
            result.error === "full"
              ? "warning"
              : "error"
          );
        }
      } catch (error) {
        logError(
          "[PendingLeagueInviteHandler]",
          error
        );

        setFlashMessage(
          "Unable to open your league invitation. Try the invite link again.",
          "error"
        );
      } finally {
        if (!cancelled) {
          setProcessing(false);
          onComplete?.();
        }
      }
    };

    resumeInvite();

    return () => {
      cancelled = true;
    };
  }, [
    enabled,
    navigate,
    onComplete,
    user,
  ]);

  if (!processing) {
    return null;
  }

  return (
    <AppLoading message="Opening your league invitation..." />
  );
}
