import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCCLv1LJmG2FHccz6SHWR-VyeQzQ8_TFgA",
  authDomain: "saturday-dynasty.firebaseapp.com",
  projectId: "saturday-dynasty",
  storageBucket: "saturday-dynasty.firebasestorage.app",
  messagingSenderId: "876879746484",
  appId: "1:876879746484:web:24dedd2d511d34e0570ee1",
  measurementId: "G-3FQJNH7F8H"
};

const app = initializeApp(firebaseConfig);

export { app };
export const auth = getAuth(app);
export const db = getFirestore(app);