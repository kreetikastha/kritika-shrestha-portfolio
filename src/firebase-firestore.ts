import {
  connectFirestoreEmulator,
  getFirestore,
  type Firestore,
} from "firebase/firestore";
import { app } from "./firebase";
import { useFirebaseEmulators } from "./firebase-config";

export const db: Firestore | null = app ? getFirestore(app) : null;

if (useFirebaseEmulators && db) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

export function requireFirestore(): Firestore {
  if (!db) {
    throw new Error(
      "Firebase is not configured. Copy .env.example to .env.local and add your Firebase web app settings.",
    );
  }

  return db;
}
