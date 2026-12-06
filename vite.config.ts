/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { publicPages, SERVER_OUT_DIR } from './vite-public-pages.ts';

// Two builds (see "build" in package.json): the dashboard, and with --ssr the public-page server,
// bundled into one file with no dependencies for the Netlify function.
export default defineConfig(({ command, isSsrBuild }) => ({
  plugins: [react(), publicPages()],
  server: { port: 5173 },
  build: isSsrBuild
    ? { outDir: SERVER_OUT_DIR, copyPublicDir: false, rolldownOptions: { output: { entryFileNames: 'entry.mjs' } } }
    : {
        // Not index.html: "/" is the landing page, rendered by server/.
        rolldownOptions: { input: 'app.html' },
        // The main chunk is Firebase Auth/Storage + MUI (~270 kB gzipped); the editor is lazy-loaded.
        chunkSizeWarningLimit: 900,
      },
  ssr: command === 'build' ? { noExternal: true as const } : undefined,
  define: isSsrBuild ? { 'process.env.NODE_ENV': '"production"' } : undefined,
  test: {
    environment: 'node',
    include: ['{src,server}/**/*.test.{ts,tsx}'], // e2e/ is Playwright's
  },
}));
