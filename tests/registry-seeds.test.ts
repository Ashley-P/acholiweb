import { afterEach, expect, it } from 'vitest';
import { mkdtempSync, rmSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { performance } from 'node:perf_hooks';
import { createApp } from '../src/server/app';
import { DatabaseSync } from 'node:sqlite';

const fixtures: { app: ReturnType<typeof createApp>; directory: string }[] = [];
function fixture(profile: 'scenario' | 'population') {
  const directory = mkdtempSync(join(tmpdir(), 'acholiweb-seed-'));
  const app = createApp({ dbPath: join(directory, 'registry.sqlite'), seedProfile: profile });
  fixtures.push({ app, directory });
  return { app, directory };
}
afterEach(async () => {
  for (const { app, directory } of fixtures.splice(0)) {
    await app.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

it('starts the compact scenario registry with only its purposeful core cast and businesses', async () => {
  const { app } = fixture('scenario');
  const response = await app.inject({ url: '/api/bootstrap' });
  expect(response.statusCode).toBe(200);
  expect(response.json().counts).toEqual({ people: 20, accounts: 5, businesses: 10 });
  expect(response.json().accounts.map((account: { id: string }) => account.id)).toEqual(expect.arrayContaining(['a-review', 'a-steward', 'a-admin', 'a-basic', 'a-requester']));
});

it('provides actionable consent examples without changing Henry’s demonstration queue', async () => {
  const { app } = fixture('scenario');
  const inbox = async (actor: string) => (await app.inject({ url: '/api/inbox', headers: { 'x-actor-id': actor } })).json();
  expect((await inbox('a-review')).pendingCount).toBe(0);
  const requester = await inbox('a-requester');
  const pendingBusiness = requester.proposals.find((proposal: { action: string; status: string }) => proposal.action === 'associate' && proposal.status === 'pending');
  expect(pendingBusiness).toMatchObject({ businessId: 'b003', canDecide: true, role: 'Language tutor' });
  const privateAssociation = (await app.inject({ url: '/api/associations?personId=p008', headers: { 'x-actor-id': 'a-requester' } })).json();
  expect(privateAssociation).toContainEqual(expect.objectContaining({ businessId: 'b004', visibility: 'hidden', role: 'Bookkeeper' }));
  expect((await app.inject({ url: '/api/associations?personId=p008', headers: { 'x-actor-id': 'a-basic' } })).json()).toEqual([]);
  const administrator = await inbox('a-admin');
  const pendingFamily = administrator.proposals.find((proposal: { type: string; action: string; status: string }) => proposal.type === 'family' && proposal.action === 'add' && proposal.status === 'pending');
  expect(pendingFamily).toMatchObject({ canDecide: true, personId: 'p007', otherPersonId: 'p018' });
  const correction = administrator.proposals.find((proposal: { status: string }) => proposal.status === 'escalated');
  expect(correction).toMatchObject({ canResolve: true, personId: 'p008', otherPersonId: 'p005' });
  expect(correction.explanation).toContain('Declined:');
  expect(correction.explanation).toContain('Escalated:');
  const accepted = await app.inject({ method: 'PATCH', url: `/api/proposals/${pendingBusiness.id}`, headers: { 'x-actor-id': 'a-requester' }, payload: { action: 'approve' } });
  expect(accepted.statusCode).toBe(200);
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${pendingFamily.id}`, headers: { 'x-actor-id': 'a-admin' }, payload: { action: 'approve' } })).statusCode).toBe(200);
  const role = (await inbox('a-steward')).proposals.find((proposal: { action: string }) => proposal.action === 'role');
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${role.id}`, headers: { 'x-actor-id': 'a-steward' }, payload: { action: 'approve' } })).statusCode).toBe(200);
  expect((await app.inject({ url: '/api/associations?personId=p008', headers: { 'x-actor-id': 'a-requester' } })).json()).toContainEqual(expect.objectContaining({ businessId: 'b004', role: 'Coordinator' }));
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${correction.id}`, headers: { 'x-actor-id': 'a-admin' }, payload: { action: 'resolve', resolution: 'approve', explanation: 'Resolve the curated correction.' } })).statusCode).toBe(200);
  expect((await app.inject({ url: '/api/family/p008', headers: { 'x-actor-id': 'a-admin' } })).json().relationships).not.toContainEqual(expect.objectContaining({ id: 'r-demo-correction-escalated' }));
});

it('keeps named-profile edits after reopening and restores its complete compact baseline on reset', async () => {
  const { app, directory } = fixture('scenario');
  const headers = { 'x-actor-id': 'a-admin' };
  const before = {
    people: (await app.inject({ url: '/api/people', headers })).json(),
    inbox: (await app.inject({ url: '/api/inbox', headers })).json(),
    associations: (await app.inject({ url: '/api/associations', headers: { 'x-actor-id': 'a-requester' } })).json(),
  };
  expect((await app.inject({ method: 'PATCH', url: '/api/people/p001', headers, payload: { displayName: 'Persisted compact edit' } })).statusCode).toBe(200);
  await app.close();
  const reopened = createApp({ dbPath: join(directory, 'registry.sqlite'), seedProfile: 'scenario' });
  fixtures[fixtures.length - 1].app = reopened;
  expect((await reopened.inject({ url: '/api/people/p001', headers })).json().displayName).toBe('Persisted compact edit');
  expect((await reopened.inject({ method: 'POST', url: '/api/reset', headers, payload: { confirmation: 'RESET' } })).statusCode).toBe(200);
  expect((await reopened.inject({ url: '/api/people', headers })).json()).toEqual(before.people);
  expect((await reopened.inject({ url: '/api/inbox', headers })).json()).toEqual(before.inbox);
  expect((await reopened.inject({ url: '/api/associations', headers: { 'x-actor-id': 'a-requester' } })).json()).toEqual(before.associations);
});

it.each([
  { existing: undefined, requested: 'scenario' as const, title: 'legacy file' },
  { existing: 'scenario' as const, requested: 'population' as const, title: 'different named profile' },
])('refuses to reinterpret a $title without changing its bytes', async ({ existing, requested }) => {
  const directory = mkdtempSync(join(tmpdir(), 'acholiweb-profile-refusal-'));
  const path = join(directory, 'legacy.sqlite');
  const legacy = createApp({ dbPath: path, seedProfile: existing });
  await legacy.close();
  const before = readFileSync(path);
  try {
    expect(() => createApp({ dbPath: path, seedProfile: requested })).toThrow(`not a recognised ${requested} registry`);
    expect(readFileSync(path)).toEqual(before);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

it('generates 5,000 deterministic people with meaningful family and discovery data', async () => {
  const { app: scenario } = fixture('scenario');
  const administrator = { 'x-actor-id': 'a-admin' };
  const core = (await scenario.inject({ url: '/api/people', headers: administrator })).json();
  const started = performance.now();
  const { app, directory: fixtureDirectory } = fixture('population');
  const generationMs = performance.now() - started;
  const headers = { 'x-actor-id': 'a-review' };
  const bootstrap = (await app.inject({ url: '/api/bootstrap', headers })).json();
  expect(bootstrap.counts).toEqual({ people: 5000, accounts: 1001, businesses: 1009 });
  const population = (await app.inject({ url: '/api/people', headers: administrator })).json() as { id: string; displayName: string; residence: string }[];
  expect(new Set(population.map(person => person.displayName.toLowerCase())).size).toBe(5000);
  expect(population.filter(person => Number(person.id.slice(1)) <= 20)).toEqual(core);
  const background = population.filter(person => Number(person.id.slice(1)) > 20);
  expect(background.filter(person => !person.residence.endsWith(', Uganda'))).toHaveLength(3984);
  expect(new Set(background.map(person => person.residence.split(', ').at(-1))).size).toBeGreaterThanOrEqual(30);
  for (const place of ['Nairobi, Kenya', 'Berlin, Germany', 'Toronto, Canada', 'São Paulo, Brazil', 'Tokyo, Japan', 'Sydney, Australia']) {
    expect(background.some(person => person.residence === place), place).toBe(true);
  }
  expect(bootstrap.baselineVersion).toBe('1.1.0');
  const browseStarted = performance.now();
  const directory = await app.inject({ url: '/api/people?q=Gulu', headers });
  const browsingMs = performance.now() - browseStarted;
  expect(directory.statusCode).toBe(200);
  expect(directory.json().length).toBeGreaterThan(100);
  const insightStarted = performance.now();
  const insights = await app.inject({ url: '/api/insights', headers });
  const insightsMs = performance.now() - insightStarted;
  expect(insights.statusCode).toBe(200);
  expect(insights.json().residences.length).toBeGreaterThan(8);
  expect(insights.json().skills.length).toBeGreaterThan(8);
  const familyStarted = performance.now();
  const family = (await app.inject({ url: '/api/family/p001', headers })).json();
  const familyMs = performance.now() - familyStarted;
  expect(family.relationships.length).toBeGreaterThan(8);
  const businessStarted = performance.now();
  expect((await app.inject({ url: '/api/businesses', headers })).statusCode).toBe(200);
  const businessesMs = performance.now() - businessStarted;
  const first = directory.json();
  const resetStarted = performance.now();
  expect((await app.inject({ method: 'POST', url: '/api/reset', headers: { 'x-actor-id': 'a-admin' }, payload: { confirmation: 'RESET' } })).statusCode).toBe(200);
  const resetMs = performance.now() - resetStarted;
  expect((await app.inject({ url: '/api/people?q=Gulu', headers })).json()).toEqual(first);
  expect((await app.inject({ url: '/api/people', headers: administrator })).json()).toEqual(population);
  await app.close();
  // Simulate an existing Population 1.0.0 file: opening must preserve both its
  // actual metadata and edits rather than silently replacing it with 1.1.0.
  const existing = new DatabaseSync(join(fixtureDirectory, 'registry.sqlite'));
  existing.exec("UPDATE meta SET value='1.0.0' WHERE key='baseline_version'; UPDATE people SET display_name='Saved Population experiment' WHERE id='p021';");
  existing.close();
  const reopenStarted = performance.now();
  const reopened = createApp({ dbPath: join(fixtureDirectory, 'registry.sqlite'), seedProfile: 'population' });
  const warmOpeningMs = performance.now() - reopenStarted;
  fixtures[fixtures.length - 1].app = reopened;
  expect((await reopened.inject({ url: '/api/bootstrap', headers })).json().counts.people).toBe(5000);
  expect((await reopened.inject({ url: '/api/bootstrap', headers })).json().baselineVersion).toBe('1.0.0');
  expect((await reopened.inject({ url: '/api/people/p021', headers: administrator })).json().displayName).toBe('Saved Population experiment');
  const measurements = { recordedAt: new Date().toISOString(), generationMs, warmOpeningMs, browsingMs, insightsMs, familyMs, businessesMs, resetMs, people: 5000, storage: 'isolated OS temporary directory', actor: 'a-review', node: process.version };
  mkdirSync(resolve('.scratch/measurements'), { recursive: true });
  writeFileSync(resolve('.scratch/measurements/population-seed.json'), JSON.stringify(measurements, null, 2));
}, 30000);
