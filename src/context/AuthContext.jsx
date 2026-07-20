import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  doc,
  getDoc,
} from "firebase/firestore";

import { auth, db } from "../firebase";
import { isAdminUser } from "../utils/admin";
import { logOfficialPicksStatus } from "../utils/officialLeagueGatekeeper";

const AuthContext =
  createContext(null);

export function AuthProvider({
  children,
}) {
  const [user, setUser] =
    useState(undefined);
  const [userDoc, setUserDoc] =
    useState(undefined);

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        (currentUser) => {
          setUser(currentUser);
        }
      );

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (user === undefined) {
      return;
    }

    if (!user?.uid) {
      setUserDoc(null);
      return;
    }

    let cancelled = false;

    const loadUserDoc = async () => {
      try {
        const snapshot =
          await getDoc(
            doc(
              db,
              "users",
              user.uid
            )
          );

        if (!cancelled) {
          const data =
            snapshot.exists()
              ? snapshot.data()
              : null;

          setUserDoc(data);
          logOfficialPicksStatus(
            user.uid,
            data
          );
        }
      } catch (error) {
        console.error(
          "[AuthContext] users/{uid} read failed",
          {
            uid: user.uid,
            code: error?.code ?? null,
            message:
              error?.message ??
              String(error),
          },
          error
        );

        if (!cancelled) {
          setUserDoc(null);
        }
      }
    };

    loadUserDoc();

    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  const isAdminByEmail =
    Boolean(user) &&
    isAdminUser(user);

  const authResolved =
    user !== undefined;

  const userDocResolved =
    !user?.uid ||
    userDoc !== undefined ||
    isAdminByEmail;

  const authLoading =
    !authResolved ||
    (Boolean(user) &&
      !userDocResolved);

  const refreshUserDoc =
    async () => {
      if (!user?.uid) {
        setUserDoc(null);
        return null;
      }

      try {
        const snapshot =
          await getDoc(
            doc(
              db,
              "users",
              user.uid
            )
          );

        const data =
          snapshot.exists()
            ? snapshot.data()
            : null;

        setUserDoc(data);
        logOfficialPicksStatus(
          user.uid,
          data
        );

        return data;
      } catch (error) {
        console.error(
          "[AuthContext] refreshUserDoc failed",
          {
            uid: user.uid,
            code: error?.code ?? null,
            message:
              error?.message ??
              String(error),
          },
          error
        );
        return null;
      }
    };

  return (
    <AuthContext.Provider
      value={{
        user,
        userDoc,
        authLoading,
        isAdminByEmail,
        refreshUserDoc,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(
    AuthContext
  );

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider"
    );
  }

  return context;
}
