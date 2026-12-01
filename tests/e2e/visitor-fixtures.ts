import { test as base, expect } from '@playwright/test';
import { startBrowserServer } from '../helpers/browser-server';

export { expect };
export const test = base.extend<{}, { visitorServer: Awaited<ReturnType<typeof startBrowserServer>> }>({
  visitorServer: [async ({}, use) => {
    const server = await startBrowserServer({ publicDemo: true });
    try { await use(server); } finally { await server.stop(); }
  }, { scope: 'worker' }],
  baseURL: async ({ visitorServer }, use) => { await use(visitorServer.origin); },
});
