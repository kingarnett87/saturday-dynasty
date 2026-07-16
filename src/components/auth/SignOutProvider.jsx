import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import SignOutConfirmModal from "../auth/SignOutConfirmModal";
import AppToast from "../common/AppToast";
import { logoutUser } from "../../utils/logoutUser";

const SignOutContext =
  createContext(null);

export function SignOutProvider({
  children,
}) {
  const navigate = useNavigate();

  const [confirmOpen, setConfirmOpen] =
    useState(false);
  const [confirming, setConfirming] =
    useState(false);
  const [error, setError] =
    useState("");

  const requestSignOut =
    useCallback(() => {
      setConfirmOpen(true);
    }, []);

  const cancelSignOut = useCallback(() => {
    if (!confirming) {
      setConfirmOpen(false);
    }
  }, [confirming]);

  const confirmSignOut =
    useCallback(async () => {
      setConfirming(true);
      setError("");

      try {
        await logoutUser();
        setConfirmOpen(false);
        navigate("/login", {
          replace: true,
        });
      } catch (logoutError) {
        console.error(logoutError);
        setConfirmOpen(false);
        setError(
          "Unable to sign out. Please try again."
        );
      } finally {
        setConfirming(false);
      }
    }, [navigate]);

  const value = useMemo(
    () => ({
      requestSignOut,
    }),
    [requestSignOut]
  );

  return (
    <SignOutContext.Provider
      value={value}
    >
      {children}
      <SignOutConfirmModal
        open={confirmOpen}
        onCancel={cancelSignOut}
        onConfirm={confirmSignOut}
        confirming={confirming}
      />
      <AppToast
        message={error}
        onDismiss={() =>
          setError("")
        }
        variant="error"
      />
    </SignOutContext.Provider>
  );
}

export function useSignOut() {
  const context = useContext(
    SignOutContext
  );

  if (!context) {
    throw new Error(
      "useSignOut must be used within SignOutProvider"
    );
  }

  return context;
}
