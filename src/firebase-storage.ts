import {
  connectStorageEmulator,
  getStorage,
  type FirebaseStorage,
} from "firebase/storage";
import { app } from "./firebase";
import { useFirebaseEmulators } from "./firebase-config";

export const storage: FirebaseStorage | null = app ? getStorage(app) : null;

if (useFirebaseEmulators && storage) {
  connectStorageEmulator(storage, "127.0.0.1", 9199);
}
