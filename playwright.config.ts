import { defineConfig } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';

const run = process.env.ACHOLIWEB_BROWSER_RUN ??= randomUUID();
const outputDir = resolve('.scratch/browser-results', run);

export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/helpers/build-browser-client.ts',
  fullyParallel: false,
  workers: 2,
  retries: 0,
  outputDir,
  reporter: [['list'], ['json', { outputFile: resolve(outputDir, 'results.json') }]],
  use: { headless: true, viewport: { width: 1440, height: 1000 }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
});
