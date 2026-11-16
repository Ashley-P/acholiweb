import { afterEach, expect, it, vi } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server/app';
import type { RegistrySelection } from '../src/shared/registry-contracts';
import { request as httpRequest } from 'node:http';

const fixtures: { app: ReturnType<typeof createApp>; directory: string }[] = [];
function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'acholiweb-registries-'));
  // The pre-implementation app must also stay isolated during the first red.
  vi.stubEnv('DB_PATH', join(directory, 'old.sqlite'));
  const app = createApp({ registryDirectory: join(directory, 'registries') });
  fixtures.push({ app, directory });
  return { app, directory };
}
afterEach(async () => {
  for (const { app, directory } of fixtures.splice(0)) {
    await app.close();
    rmSync(directory, { recursive: true, force: true });
  }
  vi.unstubAllEnvs();
});
const headers = (state: RegistrySelection, actor = 'a-review') => ({ 'x-actor-id': actor, 'x-registry-id': state.activeId, 'x-registry-epoch': state.epoch });
async function selection(app: ReturnType<typeof createApp>): Promise<RegistrySelection> {
  return (await app.inject({ url: '/api/registries' })).json();
}
async function select(app: ReturnType<typeof createApp>, state: RegistrySelection, id: string, actor = 'a-review') {
  const response = await app.inject({ method: 'POST', url: '/api/registries/select', headers: headers(state, actor), payload: { id } });
  expect(response.statusCode, response.body).toBe(200);
  return response.json() as RegistrySelection;
}

it('starts with Scenario demo and exposes exactly the two named registries', async () => {
  const { app, directory } = fixture();
  const response = await app.inject({ url: '/api/registries' });
  expect(response.statusCode).toBe(200);
  expect(response.json()).toMatchObject({ activeId: 'scenario', registries: [
    { id: 'scenario', label: 'Scenario demo', baselinePeople: 20 },
    { id: 'population', label: 'Population demo', baselinePeople: 5000 },
  ] });
  expect(response.json().registries).toHaveLength(2);
  expect(response.json().epoch).toEqual(expect.any(String));
  expect(existsSync(join(directory, 'old.sqlite'))).toBe(false);
});

it('isolates same-ID records and grants, rejects stale context, and persists selection and edits across restart', async () => {
  const fixtureState = fixture();
  let app = fixtureState.app;
  let state = await selection(app);
  const scenario = state;
  expect((await app.inject({ method: 'PATCH', url: '/api/people/p001', headers: headers(state), payload: { residence: 'Scenario-only edit' } })).statusCode).toBe(200);
  const grant = await app.inject({ method: 'POST', url: '/api/grants', headers: headers(state), payload: { personId: 'p001', recipientId: 'a-basic', fields: ['phone'] } });
  expect(grant.statusCode, grant.body).toBe(201);
  const grantId = grant.json()[0].id;
  state = await select(app, state, 'population', 'a-basic');
  expect(state.activeId).toBe('population');
  expect(BigInt(state.epoch)).toBeGreaterThan(BigInt(scenario.epoch));
  const population = state;
  expect((await app.inject({ url: '/api/bootstrap', headers: headers(state) })).json().counts.people).toBe(5000);
  expect((await app.inject({ url: '/api/people/p001', headers: headers(state) })).json().residence).not.toBe('Scenario-only edit');
  expect((await app.inject({ url: '/api/inbox', headers: headers(state) })).json().grants.some((item: { id: string }) => item.id === grantId)).toBe(false);
  expect((await app.inject({ method: 'POST', url: '/api/people', headers: headers(scenario), payload: { displayName: 'Must not cross registries' } })).statusCode).toBe(409);
  expect((await app.inject({ url: '/api/people/p001', headers: headers(scenario) })).statusCode).toBe(409);
  expect((await app.inject({ method: 'POST', url: '/api/people', headers: headers(state), payload: { displayName: 'Population-only member', birthYear: 1980 } })).statusCode).toBe(201);
  await app.close();
  app = createApp({ registryDirectory: join(fixtureState.directory, 'registries') });
  fixtures.find(item => item.directory === fixtureState.directory)!.app = app;
  state = await selection(app);
  expect(state).toMatchObject({ activeId: 'population', epoch: population.epoch });
  expect((await app.inject({ url: '/api/bootstrap', headers: headers(state) })).json().counts.people).toBe(5001);
  state = await select(app, state, 'scenario');
  expect((await app.inject({ method: 'PATCH', url: '/api/people/p001', headers: headers(scenario), payload: { residence: 'Stale after round trip' } })).statusCode).toBe(409);
  expect((await app.inject({ url: '/api/people/p001', headers: headers(state) })).json().residence).toBe('Scenario-only edit');
  expect((await app.inject({ url: '/api/inbox', headers: headers(state) })).json().grants).toContainEqual(expect.objectContaining({ id: grantId }));
  expect((await app.inject({ method: 'POST', url: '/api/reset', headers: headers(state, 'a-admin'), payload: { confirmation: 'RESET' } })).statusCode).toBe(200);
  expect((await app.inject({ url: '/api/bootstrap', headers: headers(state) })).json().counts.people).toBe(20);
  expect((await app.inject({ url: '/api/people/p001', headers: headers(state) })).json().residence).not.toBe('Scenario-only edit');
  state = await select(app, state, 'population');
  expect((await app.inject({ url: '/api/bootstrap', headers: headers(state) })).json().counts.people).toBe(5001);
  expect((await app.inject({ method: 'POST', url: '/api/reset', headers: headers(state, 'a-basic'), payload: { confirmation: 'RESET' } })).statusCode).toBe(403);
}, 20000);

it('waits for an accepted save before switching and does not redirect it to the destination', async () => {
  const { app } = fixture();
  let releaseSave!: () => void;
  let announceSave!: () => void;
  const started = new Promise<void>(resolveStarted => { announceSave = resolveStarted; });
  const hold = new Promise<void>(resolveHeld => { releaseSave = resolveHeld; });
  app.addHook('preHandler', async request => {
    if (request.headers['x-test-hold'] === 'yes') { announceSave(); await hold; }
  });
  const state = await selection(app);
  const saving = app.inject({ method: 'PATCH', url: '/api/people/p001', headers: { ...headers(state), 'x-test-hold': 'yes' }, payload: { residence: 'Accepted in Scenario' } }).then(response => response);
  await started;
  let switched = false;
  const switching = app.inject({ method: 'POST', url: '/api/registries/select', headers: headers(state), payload: { id: 'population' } }).then(response => { switched = true; return response; });
  await new Promise<void>(resolveTurn => setImmediate(resolveTurn));
  expect(switched).toBe(false);
  expect((await selection(app)).activeId).toBe('scenario');
  releaseSave();
  expect((await saving).statusCode).toBe(200);
  const response = await switching;
  expect(response.statusCode, response.body).toBe(200);
  const population = response.json() as RegistrySelection;
  expect((await app.inject({ url: '/api/people/p001', headers: headers(population) })).json().residence).not.toBe('Accepted in Scenario');
  const scenario = await select(app, population, 'scenario');
  expect((await app.inject({ url: '/api/people/p001', headers: headers(scenario) })).json().residence).toBe('Accepted in Scenario');
}, 20000);

it('retains the active registry on destination failure and leaves the old configured file unused', async () => {
  const { app, directory } = fixture();
  const original = 'Preserved legacy file, not a new registry seed target';
  const legacy = join(directory, 'old.sqlite');
  writeFileSync(legacy, original);
  writeFileSync(join(directory, 'registries', 'population.sqlite'), 'Broken destination fixture');
  const state = await selection(app);
  expect((await app.inject({ method: 'POST', url: '/api/registries/select', headers: headers(state), payload: { id: 'population' } })).statusCode).toBe(500);
  expect(await selection(app)).toEqual(state);
  expect(readFileSync(legacy, 'utf8')).toBe(original);
  const bootstrap = await app.inject({ url: '/api/bootstrap', headers: headers(state) });
  expect(bootstrap.statusCode).toBe(200);
  expect(bootstrap.json()).toMatchObject({ registry: { id: 'scenario', epoch: state.epoch, label: 'Scenario demo' } });
  expect((await app.inject({ url: '/api/people', headers: { 'x-actor-id': 'a-review' } })).statusCode).toBe(409);
  expect((await app.inject({ method: 'POST', url: '/api/registries/select', headers: headers(state), payload: { id: '../old.sqlite' } })).statusCode).toBe(400);
  expect((await app.inject({ method: 'POST', url: '/api/registries/select', headers: headers(state, 'unknown-actor'), payload: { id: 'scenario' } })).statusCode).toBe(401);
});

it('rejects corrupted saved selection instead of replacing it or reseeding a registry', async () => {
  const { app, directory } = fixture();
  await selection(app);
  await app.close();
  const saved = join(directory, 'registries', 'selection.json');
  const original = readFileSync(saved, 'utf8');
  for (const corrupt of ['{broken fixture', 'null', '{}', '{"activeId":"scenario","epoch":"NaN"}']) {
    writeFileSync(saved, corrupt);
    expect(() => createApp({ registryDirectory: join(directory, 'registries') })).toThrow('saved registry selection is invalid');
    expect(readFileSync(saved, 'utf8')).toBe(corrupt);
  }
  writeFileSync(saved, original);
  const reopened = createApp({ registryDirectory: join(directory, 'registries') });
  fixtures.find(item => item.directory === directory)!.app = reopened;
  expect(await selection(reopened)).toMatchObject(JSON.parse(original));
});

it('lets a submitted write finish after client disconnection without leaking its switch lease', async () => {
  const { app } = fixture();
  let announce!: () => void;
  let finish!: () => void;
  const started = new Promise<void>(resolveStarted => { announce = resolveStarted; });
  const hold = new Promise<void>(resolveHeld => { finish = resolveHeld; });
  app.addHook('preHandler', async request => {
    if (request.headers['x-test-hold'] === 'disconnect') { announce(); await hold; }
  });
  const origin = await app.listen({ host: '127.0.0.1', port: 0 });
  const state = await selection(app);
  const abort = new AbortController();
  const saving = fetch(`${origin}/api/people/p001`, { method: 'PATCH', headers: { ...headers(state), 'content-type': 'application/json', 'x-test-hold': 'disconnect' }, body: JSON.stringify({ residence: 'Submitted before disconnect' }), signal: abort.signal }).catch(error => error);
  await started;
  abort.abort();
  await saving;
  try {
    let switched = false;
    const switching = fetch(`${origin}/api/registries/select`, { method: 'POST', headers: { ...headers(state), 'content-type': 'application/json' }, body: JSON.stringify({ id: 'population' }), signal: AbortSignal.timeout(5000) }).then(response => { switched = true; return response; });
    await new Promise<void>(resolveTurn => setImmediate(resolveTurn));
    expect(switched).toBe(false);
    finish();
    const response = await switching;
    expect(response.status).toBe(200);
    const population = await response.json() as RegistrySelection;
    const scenario = await select(app, population, 'scenario');
    expect((await app.inject({ url: '/api/people/p001', headers: headers(scenario) })).json().residence).toBe('Submitted before disconnect');
  } finally {
    finish();
    app.server.closeAllConnections();
  }
}, 15000);

it('finishes a submitted slow upload in its original registry before switching', async () => {
  const { app } = fixture();
  let announceUpload!: () => void;
  let announceSwitch!: () => void;
  const admitted = new Promise<void>(resolveAdmitted => { announceUpload = resolveAdmitted; });
  const switchStarted = new Promise<void>(resolveSwitch => { announceSwitch = resolveSwitch; });
  app.addHook('onRequest', async request => { if (request.headers['x-test-upload'] === 'slow') announceUpload(); });
  app.addHook('preHandler', async request => { if (request.url === '/api/registries/select') announceSwitch(); });
  const origin = await app.listen({ host: '127.0.0.1', port: 0 });
  const state = await selection(app);
  const body = JSON.stringify({ residence: 'Slow upload saved in Scenario' });
  let upload!: ReturnType<typeof httpRequest>;
  const saved = new Promise<{ status: number; body: string }>((resolveResponse, reject) => {
    upload = httpRequest(`${origin}/api/people/p001`, { method: 'PATCH', headers: { ...headers(state), 'content-type': 'application/json', 'content-length': Buffer.byteLength(body), 'x-test-upload': 'slow' } }, response => {
      let text = ''; response.setEncoding('utf8'); response.on('data', chunk => { text += chunk; });
      response.on('end', () => resolveResponse({ status: response.statusCode!, body: text }));
    });
    upload.on('error', reject);
    upload.write(body.slice(0, 12));
  });
  let pendingSwitch: Promise<unknown> | undefined;
  try {
    await admitted;
    const switching = app.inject({ method: 'POST', url: '/api/registries/select', headers: headers(state), payload: { id: 'population' } }).then(response => response);
    pendingSwitch = switching;
    await switchStarted;
    await new Promise<void>(resolveTurn => setImmediate(resolveTurn));
    expect((await selection(app)).activeId).toBe('scenario');
    upload.end(body.slice(12));
    expect((await saved).status).toBe(200);
    const switched = await switching;
    expect(switched.statusCode).toBe(200);
    const population = switched.json() as RegistrySelection;
    expect((await app.inject({ url: '/api/people/p001', headers: headers(population) })).json().residence).not.toBe('Slow upload saved in Scenario');
    const scenario = await select(app, population, 'scenario');
    expect((await app.inject({ url: '/api/people/p001', headers: headers(scenario) })).json().residence).toBe('Slow upload saved in Scenario');
  } finally {
    if (!upload.writableEnded) upload.end(body.slice(12));
    await saved.catch(() => undefined);
    if (pendingSwitch) await pendingSwitch;
    app.server.closeAllConnections();
  }
}, 15000);

it('releases aborted incomplete uploads and malformed bodies without creating a person', async () => {
  const { app } = fixture();
  let announceUpload!: () => void;
  let announceAbort!: () => void;
  const admitted = new Promise<void>(resolveAdmitted => { announceUpload = resolveAdmitted; });
  const aborted = new Promise<void>(resolveAborted => { announceAbort = resolveAborted; });
  app.addHook('onRequest', async request => {
    if (request.headers['x-test-upload'] === 'abort') {
      request.raw.once('aborted', announceAbort);
      announceUpload();
    }
  });
  const origin = await app.listen({ host: '127.0.0.1', port: 0 });
  const state = await selection(app);
  const body = JSON.stringify({ displayName: 'Incomplete upload must not create a person', birthYear: 1980 });
  const upload = httpRequest(`${origin}/api/people`, { method: 'POST', headers: { ...headers(state), 'content-type': 'application/json', 'content-length': Buffer.byteLength(body), 'x-test-upload': 'abort' } });
  const disconnected = new Promise<void>(resolveDisconnected => { upload.once('error', () => resolveDisconnected()); });
  upload.write(body.slice(0, 12));
  try {
    await admitted;
    let switched = false;
    const switching = app.inject({ method: 'POST', url: '/api/registries/select', headers: headers(state), payload: { id: 'population' } }).then(response => { switched = true; return response; });
    await new Promise<void>(resolveTurn => setImmediate(resolveTurn));
    expect(switched).toBe(false);
    upload.destroy();
    await Promise.all([aborted, disconnected]);
    const response = await switching;
    expect(response.statusCode).toBe(200);
    const scenario = await select(app, response.json() as RegistrySelection, 'scenario');
    expect((await app.inject({ url: '/api/bootstrap', headers: headers(scenario) })).json().counts.people).toBe(20);
    const malformed = await app.inject({ method: 'POST', url: '/api/people', headers: { ...headers(scenario), 'content-type': 'application/json' }, payload: '{broken' });
    expect(malformed.statusCode).toBe(400);
    const population = await select(app, scenario, 'population');
    expect((await app.inject({ url: '/api/bootstrap', headers: headers(population) })).json().counts.people).toBe(5000);
  } finally {
    upload.destroy();
    app.server.closeAllConnections();
  }
}, 15000);
