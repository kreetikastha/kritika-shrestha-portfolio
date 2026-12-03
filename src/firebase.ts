import { getApp, getApps, initializeApp } from "firebase/app";
import { firebaseConfig } from "./firebase-config";

const app = firebaseConfig
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export { app };
