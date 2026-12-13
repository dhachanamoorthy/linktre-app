import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

/**
 * Full-stack UI tests. Run with `npm run test:e2e`, which starts the Firebase emulators
 * (from ../linktre) and then this config, which builds and starts:
 *   API (../linktre)            http://localhost:8100
 *   this repo                   http://localhost:5174   dashboard and public pages
 * Ports differ from the dev servers so both can run at once.
 */
export const API_URL = 'http://localhost:8100';
export const APP_URL = 'http://localhost:5174';
/** Public pages: the same server, rendered by server/. */
export const SITE_URL = APP_URL;

const API_DIR = process.env.LINKTRE_API_DIR ?? path.resolve(import.meta.dirname, '../linktre');

const viteEnv = {
  VITE_API_URL: API_URL,
  SERVER_OUT_DIR: 'dist-server-e2e',
  VITE_USE_EMULATORS: 'true',
  // Set by `firebase emulators:exec` (see ../linktre/firebase.test.json for the test ports).
  VITE_AUTH_EMULATOR_HOST: process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9299',
  VITE_STORAGE_EMULATOR_HOST: process.env.FIREBASE_STORAGE_EMULATOR_HOST ?? '127.0.0.1:9399',
  VITE_FIREBASE_API_KEY: 'fake-api-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'localhost',
  VITE_FIREBASE_PROJECT_ID: 'demo-linktre',
  VITE_FIREBASE_STORAGE_BUCKET: 'demo-linktre.appspot.com',
  VITE_FIREBASE_APP_ID: 'demo-app',
};

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: APP_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    permissions: ['clipboard-read', 'clipboard-write'],
    // The dashboard's entrance animations (src/design/globalStyles.ts) stop under reduced motion, so
    // sizes and positions are final when measured.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /(public-page|mobile)\.spec\.ts/ },
  ],
  webServer: [
    {
      command: 'npm run build && node dist/main',
      cwd: API_DIR,
      url: `${API_URL}/health`,
      timeout: 180_000,
      reuseExistingServer: false,
      env: {
        ...process.env,
        PORT: '8100',
        CORS_ORIGINS: APP_URL,
        RATE_LIMIT_DISABLED: 'true',
        STORAGE_BUCKET: viteEnv.VITE_FIREBASE_STORAGE_BUCKET,
      } as Record<string, string>,
    },
    {
      command:
        'npx vite build --outDir dist-e2e && npx vite build --ssr server/entry.ts && npx vite preview --outDir dist-e2e --port 5174 --strictPort',
      url: APP_URL,
      timeout: 180_000,
      reuseExistingServer: false,
      env: { ...process.env, ...viteEnv } as Record<string, string>,
    },
  ],
});
