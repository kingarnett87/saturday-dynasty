import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  doc,
  getDoc,
  updateDoc,
} from "firebase/firestore";
import { signOut } from "firebase/auth";

import { auth, db } from "../firebase";
import AppShell from "../components/layout/AppShell";
import { Button } from "../components/ui";
import {
  isUserSuspended,
  ACCOUNT_STATUS_ACTIVE,
} from "../utils/userRoles";

export default function SuspendedAccount() {
  const navigate = useNavigate();
  const [userData, setUserData] =
    useState(null);
  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    const loadUser = async () => {
      const currentUser =
        auth.currentUser;

      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        const userDoc =
          await getDoc(
            doc(
              db,
              "users",
              currentUser.uid
            )
          );

        if (userDoc.exists()) {
          const data =
            userDoc.data();

          if (
            data.suspensionExpiresAt &&
            !isUserSuspended(data)
          ) {
            await updateDoc(
              userDoc.ref,
              {
                accountStatus:
                  ACCOUNT_STATUS_ACTIVE,
                suspendedAt: null,
                suspendedBy: null,
                suspensionReason: null,
                suspensionDuration: null,
                suspensionExpiresAt: null,
              }
            );

            navigate("/dashboard");
            return;
          }

          setUserData(data);
        }
      } catch (error) {
        console.error(error);
      }

      setLoading(false);
    };

    loadUser();
  }, [navigate]);

  if (loading) {
    return (
      <AppShell>
        <p className="sd-text sd-text--muted">
          Checking account status...
        </p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="sd-stadium-panel sd-stack sd-stack--lg">
        <h1 className="sd-heading sd-heading--lg">
          Account Suspended
        </h1>

        <p className="sd-text">
          Your Saturday Dynasty
          account is currently
          suspended and has
          read-only restrictions.
        </p>

        {userData?.suspensionReason && (
          <p className="sd-text">
            <strong>Reason:</strong>{" "}
            {
              userData.suspensionReason
            }
          </p>
        )}

        {userData?.requiresUsernameChange && (
          <p className="sd-text">
            An administrator has
            required you to change
            your username before
            continuing.
          </p>
        )}

        <div className="sd-action-bar">
          {userData?.requiresUsernameChange && (
            <Button
              variant="gold"
              onClick={() =>
                navigate("/profile")
              }
            >
              Update Username
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={async () => {
              await signOut(auth);
              navigate("/login");
            }}
          >
            Sign Out
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
