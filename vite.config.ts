/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  // The main chunk is Firebase Auth/Storage + MUI (~270 kB gzipped); the editor is lazy-loaded.
  build: { chunkSizeWarningLimit: 900 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'], // e2e/ is Playwright's
  },
});
