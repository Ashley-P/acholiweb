import { expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server/app';
import type { RegistrySelection } from '../src/shared/registry-contracts';
import type { VisualisationSnapshot } from '../src/shared/visualisation-contracts';
import { httpFixture } from './helpers/http-fixture';

type App = ReturnType<typeof httpFixture>['app'];
const headers = (actor: string) => ({ 'x-actor-id': actor });

async function snapshot(app: App, actor: string) {
  const response = await app.inject({ url: '/api/visualisations', headers: headers(actor) });
  expect(response.statusCode).toBe(200);
  expect(response.headers['cache-control']).toBe('no-store');
  return response.json<VisualisationSnapshot>();
}

it('projects unique people and established family topology, disclosing identifying memberships only to permitted actors', async () => {
  const { app } = httpFixture();
  const view = await snapshot(app, 'a-requester');
  expect(new Set(view.people.map(person => person.id)).size).toBe(20);
  expect(view.people.find(person => person.id === 'p005')).toEqual({
    id: 'p005', displayName: 'Private minor', identityHidden: true,
    birthYear: null, residence: null, homeArea: null, birthplace: null, skills: null,
  });
  expect(view.relationships).toContainEqual(expect.objectContaining({ fromId: 'p008', toId: 'p005', type: 'parent' }));
  expect(view.relationships).not.toContainEqual(expect.objectContaining({ fromId: 'p007', toId: 'p018' }));
  const granted = await app.inject({ method: 'PATCH', url: '/api/requests/req-seed-pending', headers: headers('a-steward'), payload: { status: 'approved' } });
  expect(granted.statusCode).toBe(200);
  const refreshed = await snapshot(app, 'a-requester');
  expect(refreshed.people.find(person => person.id === 'p005')).toMatchObject({
    displayName: 'Sam Ocen', birthYear: 2012, residence: 'Lamwo District, Uganda', identityHidden: false,
  });
  expect((await snapshot(app, 'a-basic')).people.find(person => person.id === 'p005')?.identityHidden).toBe(true);
});

it('keeps management, pending proposals and confirmed associations distinct for participants and other actors', async () => {
  const { app } = httpFixture();
  const link = { businessId: 'b004', personId: 'p008' };
  const admin = await snapshot(app, 'a-admin');
  expect(admin.businesses.map(business => business.id)).toHaveLength(10);
  expect(admin.associations).toEqual([]);
  const participant = await snapshot(app, 'a-requester');
  expect(participant.associations).toEqual([link]);
  expect(participant.businesses.find(business => business.id === 'b004')?.managerPersonId).toBe('p002');
  const change = (payload: Record<string, string>) => app.inject({
    method: 'PATCH', url: '/api/associations/association-demo-hidden', headers: headers('a-requester'), payload,
  });
  expect((await change({ action: 'visibility', visibility: 'associate' })).statusCode).toBe(200);
  expect((await snapshot(app, 'a-admin')).associations).toEqual([link]);
  expect((await change({ action: 'end' })).statusCode).toBe(200);
  expect((await snapshot(app, 'a-requester')).associations).toEqual([]);
});

it('exposes every Population person once and refuses the previous registry context', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'acholiweb-visualisations-scale-'));
  const app = createApp({ publicDemo: false, registryDirectory: directory });
  const context = (state: RegistrySelection) => ({
    ...headers('a-review'), 'x-registry-id': state.activeId, 'x-registry-epoch': state.epoch,
  });
  try {
    const scenario = (await app.inject({ url: '/api/registries' })).json<RegistrySelection>();
    const switched = await app.inject({
      method: 'POST', url: '/api/registries/select', headers: context(scenario), payload: { id: 'population' },
    });
    expect(switched.statusCode).toBe(200);
    const population = switched.json<RegistrySelection>();
    const started = performance.now();
    const response = await app.inject({ url: '/api/visualisations', headers: context(population) });
    const elapsed = performance.now() - started;
    expect(response.statusCode).toBe(200);
    expect(response.headers['x-registry-id']).toBe('population');
    expect(response.headers['x-registry-epoch']).toBe(population.epoch);
    const { people, businesses, relationships } = response.json<VisualisationSnapshot>();
    expect(people).toHaveLength(5000);
    const peopleIds = new Set(people.map(person => person.id));
    expect(peopleIds.size).toBe(5000);
    expect(peopleIds.has('p5000')).toBe(true);
    expect(relationships.every(link => peopleIds.has(link.fromId) && peopleIds.has(link.toId))).toBe(true);
    expect(businesses).toHaveLength(1009);
    process.stdout.write(`Population snapshot, isolated temp SQLite, HTTP injection: ${elapsed.toFixed(1)} ms, ${Buffer.byteLength(response.body)} bytes, ${relationships.length} recorded relationships.\n`);
    const stale = await app.inject({ url: '/api/visualisations', headers: context(scenario) });
    expect(stale.statusCode).toBe(409);
    expect(stale.json()).not.toHaveProperty('people');
  } finally {
    await app.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
