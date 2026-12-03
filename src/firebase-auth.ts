import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { app } from "./firebase";
import { useFirebaseEmulators } from "./firebase-config";

export const auth: Auth | null = app ? getAuth(app) : null;

if (useFirebaseEmulators && auth) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", {
    disableWarnings: true,
  });
}
