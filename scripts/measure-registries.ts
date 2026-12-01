import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/server/app';
import type { RegistrySelection } from '../src/shared/registry-contracts';

const args = process.argv.slice(2);
const storage = args.length === 0 ? 'project' : args.length === 2 && args[0] === '--storage' ? args[1] : undefined;
if (storage !== 'project' && storage !== 'temp') throw new Error('Use --storage project or --storage temp.');
const reportRoot = resolve('.scratch/measurements');
mkdirSync(reportRoot, { recursive: true });
const base = storage === 'project' ? resolve('.scratch') : resolve(tmpdir());
const directory = mkdtempSync(resolve(base, 'registry-measure-'));
const registryDirectory = resolve(directory, 'registries');
const result: Record<string, unknown> = {
  recordedAt: new Date().toISOString(), node: process.version, storage, databaseDirectory: directory,
  conditions: 'New isolated files; FULL-sync WAL; modules already imported; OS caches uncontrolled. Public HTTP injection includes discovery/projection/serialization, excludes network/browser rendering.',
  actor: 'a-review',
};
let app: ReturnType<typeof createApp> | undefined;
async function request(url: string, method: 'GET' | 'POST' = 'GET', payload?: { id: string }) {
  const state = (await app!.inject({ url: '/api/registries' })).json() as RegistrySelection;
  const response = await app!.inject({ url, method, headers: { 'x-actor-id': 'a-review', 'x-registry-id': state.activeId, 'x-registry-epoch': state.epoch }, payload });
  if (response.statusCode !== 200) throw new Error(`${url}: ${response.statusCode} ${response.body}`);
  return response;
}
try {
  let started = performance.now();
  app = createApp({ publicDemo: false, registryDirectory });
  result.scenarioCreationMs = performance.now() - started;
  started = performance.now();
  await request('/api/registries/select', 'POST', { id: 'population' });
  result.populationFirstSwitchMs = performance.now() - started;
  const counts = (await request('/api/bootstrap')).json().counts;
  if (counts.people !== 5000 || counts.accounts !== 1001 || counts.businesses !== 1009) throw new Error('Unexpected Population baseline counts.');
  result.counts = counts;
  for (const [name, url] of Object.entries({ directory: '/api/people', guluSearch: '/api/people?q=Gulu', insights: '/api/insights', family: '/api/family/p001', businesses: '/api/businesses' })) {
    started = performance.now();
    const response = await request(url);
    result[name] = { milliseconds: performance.now() - started, responseBytes: Buffer.byteLength(response.body) };
  }
  await app.close();
  started = performance.now();
  app = createApp({ publicDemo: false, registryDirectory });
  result.populationWarmReopenMs = performance.now() - started;
  result.restoredRegistry = (await app.inject({ url: '/api/registries' })).json().activeId;
} finally {
  await app?.close();
  if (!resolve(directory).startsWith(base + sep)) throw new Error('Unexpected measurement directory.');
  rmSync(directory, { recursive: true, force: true });
}
const report = resolve(reportRoot, `registries-${new Date().toISOString().replaceAll(':', '-')}-${randomUUID()}.json`);
writeFileSync(report, JSON.stringify(result, null, 2) + '\n');
console.log(`Registry measurements: ${report}`);
