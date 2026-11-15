import { afterEach, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server/app';

const fixtures: { app: ReturnType<typeof createApp>; directory: string }[] = [];
function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'acholiweb-relative-'));
  const app = createApp({ dbPath: join(directory, 'test.sqlite') });
  fixtures.push({ app, directory });
  return app;
}
afterEach(async () => {
  for (const { app, directory } of fixtures.splice(0)) {
    await app.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

it('creates a full child record and shared family link together without creating an account', async () => {
  const app = fixture();
  const headers = { 'x-actor-id': 'a-review' };
  const response = await app.inject({ method: 'POST', url: '/api/people/p001/relatives', headers, payload: {
    kind: 'child', person: { displayName: 'Inline child fixture', birthYear: new Date().getUTCFullYear() - 8, isChild: false, residence: 'Gulu City, Uganda', homeArea: 'Agago District, Uganda', birthplace: 'Kampala City, Uganda', email: 'child@example.test', phone: 'DEMO-CHILD' },
    status: 'current', startDate: null, endDate: null,
  } });
  expect(response.statusCode).toBe(201);
  const result = response.json();
  expect(result.person).toMatchObject({ displayName: 'Inline child fixture', accountId: null, stewardId: 'a-review', residence: 'Gulu City, Uganda', homeArea: 'Agago District, Uganda', birthplace: 'Kampala City, Uganda', email: 'child@example.test', phone: 'DEMO-CHILD' });
  expect(result.relationship).toMatchObject({ type: 'parent', fromId: 'p001', toId: result.person.id });
  const family = (await app.inject({ url: '/api/family/p001', headers })).json();
  expect(family.relationships).toContainEqual(result.relationship);
  const privateView = (await app.inject({ url: `/api/people/${result.person.id}`, headers: { 'x-actor-id': 'a-basic' } })).json();
  expect(privateView).toMatchObject({ identityHidden: true, displayName: 'Private minor' });
  expect(privateView).not.toHaveProperty('email');
  expect((await app.inject({ url: '/api/bootstrap', headers })).json().counts).toMatchObject({ people: 501, accounts: 101 });
});

it.each([
  { kind: 'parent', person: { displayName: 'Rejected young parent', birthYear: 2020 }, status: 'current', startDate: null, endDate: null },
  { kind: 'spouse', person: { displayName: 'Rejected minor spouse', birthYear: new Date().getUTCFullYear() - 9 }, status: 'current', startDate: null, endDate: null },
  { kind: 'spouse', person: { displayName: 'Rejected dated spouse', birthYear: 1980 }, status: 'current', startDate: '2020-01-01', endDate: '2021-01-01' },
])('rolls back new people when relationship validation fails: $person.displayName', async payload => {
  const app = fixture(); const headers = { 'x-actor-id': 'a-review' };
  const beforePeople = (await app.inject({ url: '/api/people', headers })).json();
  const beforeFamily = (await app.inject({ url: '/api/family/p001', headers })).json();
  const response = await app.inject({ method: 'POST', url: '/api/people/p001/relatives', headers, payload });
  expect(response.statusCode).toBe(400);
  expect((await app.inject({ url: '/api/people', headers })).json()).toEqual(beforePeople);
  expect((await app.inject({ url: '/api/family/p001', headers })).json()).toEqual(beforeFamily);
});

it('preserves authority checks and never creates a record for an unauthorized anchor', async () => {
  const app = fixture(); const headers = { 'x-actor-id': 'a-basic' };
  const response = await app.inject({ method: 'POST', url: '/api/people/p001/relatives', headers, payload: { kind: 'child', person: { displayName: 'Unauthorized relative' }, status: 'current' } });
  expect(response.statusCode).toBe(403);
  expect((await app.inject({ url: '/api/bootstrap', headers })).json().counts.people).toBe(500);
});

it('protects unknown-age children and supports new parents and past spouses with optional dates', async () => {
  const app = fixture(); const headers = { 'x-actor-id': 'a-review' };
  for (const [kind, person, status] of [
    ['child', { displayName: 'Unknown-age relative', isChild: false }, 'current'],
    ['parent', { displayName: 'New shared parent', birthYear: 1940 }, 'current'],
    ['spouse', { displayName: 'New past spouse', birthYear: 1980 }, 'past'],
  ] as const) {
    const response = await app.inject({ method: 'POST', url: '/api/people/p001/relatives', headers, payload: { kind, person, status, startDate: null, endDate: null } });
    expect(response.statusCode).toBe(201);
    const created = response.json();
    expect(created.relationship).toMatchObject({ fromId: kind === 'parent' ? created.person.id : 'p001', toId: kind === 'parent' ? 'p001' : created.person.id, status, startDate: null, endDate: null });
    if (kind === 'child') {
      expect(created.person.isChild).toBe(true);
      expect((await app.inject({ url: `/api/people/${created.person.id}`, headers: { 'x-actor-id': 'a-basic' } })).json().identityHidden).toBe(true);
    }
  }
});
