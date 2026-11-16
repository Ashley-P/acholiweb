import { test as base, expect, type APIRequestContext } from '@playwright/test';
import type { RegistrySelection } from '../../src/shared/registry-contracts';
import { startBrowserServer } from '../helpers/browser-server';

export { expect };
export type { Page } from '@playwright/test';

// Exercise the same registry context contract as the browser. Explicit headers
// supplied by a test win, so stale-context rejection can still be tested.
function scopedRequest(request: APIRequestContext): APIRequestContext {
  const methods = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch']);
  return new Proxy(request, {
    get(target, property) {
      const method = Reflect.get(target, property);
      if (typeof property === 'string' && methods.has(property)) {
        return async (url: string, options: { headers?: Record<string, string> } = {}) => {
          if (property === 'get' && url === '/api/registries') return target.get(url, options);
          const discovery = await target.get('/api/registries');
          if (!discovery.ok()) throw new Error('The isolated registry server is not ready.');
          const selection = await discovery.json() as RegistrySelection;
          return Reflect.apply(method, target, [url, {
            ...options,
            headers: { 'x-registry-id': selection.activeId, 'x-registry-epoch': selection.epoch, ...options.headers },
          }]);
        };
      }
      return typeof method === 'function' ? method.bind(target) : method;
    },
  });
}

export const test = base.extend<{ registryReady: void }, { browserServer: Awaited<ReturnType<typeof startBrowserServer>> }>({
  browserServer: [async ({}, use) => {
    const server = await startBrowserServer();
    try { await use(server); } finally { await server.stop(); }
  }, { scope: 'worker' }],
  baseURL: async ({ browserServer }, use) => { await use(browserServer.origin); },
  request: async ({ request }, use) => { await use(scopedRequest(request)); },
  registryReady: [async ({ request }, use) => {
    const selection = await (await request.get('/api/registries')).json() as RegistrySelection;
    if (selection.activeId !== 'scenario') {
      const switched = await request.post('/api/registries/select', { headers: { 'x-actor-id': 'a-review' }, data: { id: 'scenario' } });
      expect(switched.ok()).toBeTruthy();
    }
    await use();
  }, { auto: true }],
});
