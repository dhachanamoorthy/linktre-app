const env = import.meta.env;

const stripSlash = (s: string | undefined) => (s ?? '').replace(/\/+$/, '');

export const config = {
  apiUrl: stripSlash(env.VITE_API_URL) || 'http://localhost:8000',
  /** Public pages are on this same site; set the variable only if their address differs. */
  publicSiteUrl: stripSlash(env.VITE_PUBLIC_SITE_URL) || window.location.origin,
  useEmulators: env.VITE_USE_EMULATORS === 'true',
  /** host:port of the emulators; the defaults match `npm run emulators` in linktre. */
  emulators: {
    auth: env.VITE_AUTH_EMULATOR_HOST || '127.0.0.1:9099',
    storage: env.VITE_STORAGE_EMULATOR_HOST || '127.0.0.1:9199',
  },
  firebase: {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
  },
};

/** The public page of a tree. */
export const publicUrl = (name: string) => `${config.publicSiteUrl}/${name}`;
