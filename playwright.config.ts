import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

/**
 * Full-stack UI tests. Run with `npm run test:e2e`, which starts the Firebase emulators
 * (from ../linktre) and then this config, which builds and starts:
 *   API (../linktre)            http://localhost:8100
 *   public page (../linktre-client) http://localhost:3101
 *   dashboard (this repo)       http://localhost:5174
 * Ports differ from the dev servers so both can run at once.
 */
export const API_URL = 'http://localhost:8100';
export const SITE_URL = 'http://localhost:3101';
export const APP_URL = 'http://localhost:5174';

const API_DIR = process.env.LINKTRE_API_DIR ?? path.resolve(import.meta.dirname, '../linktre');
const SITE_DIR = process.env.LINKTRE_CLIENT_DIR ?? path.resolve(import.meta.dirname, '../linktre-client');

const viteEnv = {
  VITE_API_URL: API_URL,
  VITE_PUBLIC_SITE_URL: SITE_URL,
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
        CORS_ORIGINS: `${SITE_URL},${APP_URL}`,
        RATE_LIMIT_DISABLED: 'true',
      } as Record<string, string>,
    },
    {
      command: 'npx next build && npx next start -p 3101',
      cwd: SITE_DIR,
      url: SITE_URL,
      timeout: 240_000,
      reuseExistingServer: false,
      env: {
        ...process.env,
        NEXT_PUBLIC_API_URL: API_URL,
        NEXT_PUBLIC_DASHBOARD_URL: APP_URL,
        NEXT_PUBLIC_SITE_URL: SITE_URL,
        NEXT_DIST_DIR: '.next-e2e',
      } as Record<string, string>,
    },
    {
      command: 'npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 5174 --strictPort',
      url: APP_URL,
      timeout: 180_000,
      reuseExistingServer: false,
      env: { ...process.env, ...viteEnv } as Record<string, string>,
    },
  ],
});
