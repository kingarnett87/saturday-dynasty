import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "../firebase";
import { useSystemMode } from "./useSystemMode";
import {
  getFlagshipTeamSelectionPath,
} from "../utils/flagshipLeague";
import {
  hasConfirmedOfficialPicks,
  hasOfficialLeagueAccess,
  isPlatformAdmin,
} from "../utils/officialLeagueGatekeeper";

export function useOnboardingGate() {
  const location = useLocation();
  const { isBetaMode } =
    useSystemMode();
  const [user, setUser] = useState(null);
  const [userDoc, setUserDoc] =
    useState(null);
  const [teamSelectionPath,
    setTeamSelectionPath] =
    useState(null);
  const [picksConfirmed,
    setPicksConfirmed] =
    useState(false);
  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadGate = async (
      currentUser
    ) => {
      if (!currentUser) {
        setUserDoc(null);
        setTeamSelectionPath(null);
        setPicksConfirmed(false);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const snapshot =
          await getDoc(
            doc(
              db,
              "users",
              currentUser.uid
            )
          );

        const data =
          snapshot.exists()
            ? snapshot.data()
            : null;

        if (cancelled) {
          return;
        }

        setUserDoc(data);

        if (
          isPlatformAdmin(
            currentUser,
            data
          ) ||
          isBetaMode
        ) {
          setTeamSelectionPath(null);
          setPicksConfirmed(true);
          return;
        }

        const confirmed =
          hasConfirmedOfficialPicks(
            data
          );

        setPicksConfirmed(confirmed);

        if (confirmed) {
          setTeamSelectionPath(null);
          return;
        }

        const result =
          await getFlagshipTeamSelectionPath(
            {
              uid: currentUser.uid,
              email:
                currentUser.email,
            }
          );

        if (cancelled) {
          return;
        }

        setPicksConfirmed(
          result.picksConfirmed ===
            true
        );
        setTeamSelectionPath(
          result.path ||
            "/official/team-selection"
        );
      } catch (error) {
        console.error(error);

        if (!cancelled) {
          setTeamSelectionPath(
            "/official/onboarding"
          );
          setPicksConfirmed(false);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    const unsubscribe =
      onAuthStateChanged(
        auth,
        (currentUser) => {
          setUser(currentUser);
          loadGate(currentUser);
        }
      );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [location.pathname, isBetaMode]);

  const isAdmin = isPlatformAdmin(
    user,
    userDoc
  );
  const hasFullAccess =
    hasOfficialLeagueAccess(
      userDoc,
      isAdmin,
      {
        picksConfirmed,
        skipOnboarding: isBetaMode,
      }
    );

  return {
    user,
    userDoc,
    loading,
    isAdmin,
    hasFullAccess,
    isOnboarding: Boolean(
      user &&
        !hasFullAccess &&
        !isBetaMode
    ),
    teamSelectionPath,
    isBetaMode,
  };
}
