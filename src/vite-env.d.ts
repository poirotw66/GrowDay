/// <reference types="vite/client" />

/**
 * Env vars consumed by the app. Declaring them here means a typo in a
 * VITE_FIREBASE_* name is a type error rather than a silent `undefined`
 * at runtime. See docs/FIREBASE_SETUP.md.
 */
interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET?: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
