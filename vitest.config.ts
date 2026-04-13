import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: [],
    // db tests require better-sqlite3 compiled for Electron ABI, skip in Node test runner
    exclude: ['tests/electron/**', 'node_modules/**'],
  },
});
