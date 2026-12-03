type FirebaseClientConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  appId: string;
};

const configValues = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const configKeys = Object.keys(configValues) as (keyof FirebaseClientConfig)[];
const missingConfig = configKeys.filter((key) => !configValues[key]);

if (missingConfig.length > 0 && missingConfig.length < configKeys.length) {
  throw new Error(
    `Firebase configuration is incomplete. Missing: ${missingConfig.join(", ")}.`,
  );
}

function requiredValue(key: keyof FirebaseClientConfig): string {
  const value = configValues[key];
  if (!value) {
    throw new Error(`Firebase configuration is missing "${key}".`);
  }
  return value;
}

export const firebaseConfigured = missingConfig.length === 0;
export const firebaseConfig: FirebaseClientConfig | null = firebaseConfigured
  ? {
      apiKey: requiredValue("apiKey"),
      authDomain: requiredValue("authDomain"),
      projectId: requiredValue("projectId"),
      storageBucket: requiredValue("storageBucket"),
      appId: requiredValue("appId"),
    }
  : null;

export const useFirebaseEmulators =
  import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true";

if (useFirebaseEmulators && !firebaseConfigured) {
  throw new Error(
    "Firebase emulators were requested, but the Firebase project configuration is missing.",
  );
}
