import { defineConfig } from 'vitest/config';

// The files share one database and the hourly cleaning touches all of it, so they take turns.
export default defineConfig({ test: { globalSetup: './test/global-setup.js', testTimeout: 15000, fileParallelism: false } });
