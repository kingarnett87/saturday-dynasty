import {
  initializeApp,
  getApps,
  getApp,
} from "firebase/app";
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { Capacitor } from "@capacitor/core";

const firebaseConfig = {
  apiKey: "AIzaSyCCLv1LJmG2FHccz6SHWR-VyeQzQ8_TFgA",
  authDomain: "saturday-dynasty.firebaseapp.com",
  projectId: "saturday-dynasty",
  storageBucket: "saturday-dynasty.firebasestorage.app",
  messagingSenderId: "876879746484",
  appId: "1:876879746484:web:24dedd2d511d34e0570ee1",
  measurementId: "G-3FQJNH7F8H",
};

const isNativePlatform =
  Capacitor.isNativePlatform();

const app =
  getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig);

/**
 * Capacitor WebViews are not browser environments. Use initializeAuth
 * with indexedDBLocalPersistence on native (Firebase-recommended for
 * non-DOM / hybrid contexts). Web uses getAuth().
 *
 * Pair with capacitor.config server.iosScheme = "https" so Auth REST
 * requests send Origin: https://localhost (accepted by Identity Toolkit).
 */
function createFirebaseAuth(
  firebaseApp
) {
  if (!isNativePlatform) {
    return getAuth(firebaseApp);
  }

  try {
    return initializeAuth(
      firebaseApp,
      {
        persistence:
          indexedDBLocalPersistence,
      }
    );
  } catch (error) {
    if (
      error?.code ===
      "auth/already-initialized"
    ) {
      return getAuth(firebaseApp);
    }

    throw error;
  }
}

export { app };
export const auth =
  createFirebaseAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(
  app,
  "us-central1"
);

if (import.meta.env.DEV) {
  const appCount =
    getApps().length;

  console.log(
    "[firebase] single app init",
    {
      appCount,
      projectId:
        app.options.projectId,
      authDomain:
        app.options.authDomain,
      authUsesSameApp:
        auth.app === app,
      firestoreUsesSameApp:
        db.app === app,
      functionsUsesSameApp:
        functions.app === app,
    }
  );

  if (appCount !== 1) {
    console.warn(
      "[firebase] expected exactly one Firebase app",
      {
        appCount,
        appNames: getApps().map(
          (firebaseApp) =>
            firebaseApp.name
        ),
      }
    );
  }
}
