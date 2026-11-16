import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server/app';

const roots: string[] = [];
const apps: ReturnType<typeof createApp>[] = [];
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'acholiweb-api-'));
  roots.push(root);
  const dbPath = join(root, 'test.sqlite');
  const app = createApp({ dbPath });
  apps.push(app);
  return { app, dbPath };
}
afterEach(async () => {
  await Promise.all(apps.splice(0).map(app => app.close()));
  roots.splice(0).forEach(root => rmSync(root, { recursive: true, force: true }));
});
describe('local registry HTTP interface', () => {
  it('starts with the versioned 500-person synthetic baseline and useful review actors', async () => {
    const { app } = fixture();
    const response = await app.inject({ url: '/api/bootstrap' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ version: '0.4.0', baselineVersion: '1.0.0', counts: { people: 500 } });
    expect(response.json().accounts.map((account: { id: string }) => account.id)).toEqual(expect.arrayContaining(['a-review', 'a-steward', 'a-admin', 'a-basic', 'a-requester']));
  });
  it('rejects cross-origin demo mutations and never caches actor-specific responses', async () => {
    const { app } = fixture();
    const response = await app.inject({ method: 'PATCH', url: '/api/people/p001', headers: { 'x-actor-id': 'a-review', origin: 'https://unrelated.example' }, payload: { displayName: 'Unwanted change' } });
    expect(response.statusCode).toBe(403);
    const person = await app.inject({ url: '/api/people/p001', headers: { 'x-actor-id': 'a-review' } });
    expect(person.headers['cache-control']).toBe('no-store');
    expect(person.json().displayName).toBe('Henry Otim');
  });
  it('enforces self, steward, admin and cross-record family editing authority', async () => {
    const { app } = fixture();
    const edit = (actor: string, person: string) => app.inject({ method: 'PATCH', url: `/api/people/${person}`, headers: { 'x-actor-id': actor }, payload: { residence: 'London, United Kingdom' } });
    expect((await edit('a-review', 'p001')).statusCode).toBe(200);
    expect((await edit('a-steward', 'p007')).statusCode).toBe(200);
    expect((await edit('a-basic', 'p007')).statusCode).toBe(403);
    expect((await edit('a-admin', 'p007')).statusCode).toBe(200);
    const relationship = { type: 'spouse', fromId: 'p001', toId: 'p007', status: 'past', startDate: null, endDate: null };
    expect((await app.inject({ method: 'POST', url: '/api/relationships', headers: { 'x-actor-id': 'a-review' }, payload: relationship })).statusCode).toBe(403);
    expect((await app.inject({ method: 'POST', url: '/api/relationships', headers: { 'x-actor-id': 'a-admin' }, payload: relationship })).statusCode).toBe(201);
  });
  it('keeps uncertain-age children private until adult status is established', async () => {
    const { app } = fixture();
    const response = await app.inject({ method: 'PATCH', url: '/api/people/p006', headers: { 'x-actor-id': 'a-steward' }, payload: { isChild: false } });
    expect(response.statusCode).toBe(400);
    const child = (await app.inject({ url: '/api/people/p006', headers: { 'x-actor-id': 'a-basic' } })).json();
    expect(child).toMatchObject({ displayName: 'Private minor', identityHidden: true });
    expect(child).not.toHaveProperty('birthYear');
    expect(child).not.toHaveProperty('residence');
    expect(child).not.toHaveProperty('skills');
  });
  it('rejects age edits that would invalidate an existing spouse link', async () => {
    const { app } = fixture();
    const response = await app.inject({ method: 'PATCH', url: '/api/people/p018', headers: { 'x-actor-id': 'a-admin' }, payload: { birthYear: new Date().getUTCFullYear() - 12 } });
    expect(response.statusCode).toBe(400);
  });
  it('rejects ancestry links that would make existing spouses ancestors', async () => {
    const { app } = fixture();
    const response = await app.inject({ method: 'POST', url: '/api/relationships', headers: { 'x-actor-id': 'a-admin' }, payload: { type: 'parent', fromId: 'p001', toId: 'p009', status: 'current', startDate: null, endDate: null } });
    expect(response.statusCode).toBe(400);
    const family = (await app.inject({ url: '/api/family/p001', headers: { 'x-actor-id': 'a-admin' } })).json();
    expect(family.relationships).not.toEqual(expect.arrayContaining([expect.objectContaining({ type: 'parent', fromId: 'p001', toId: 'p009' })]));
  });
  it('returns a useful validation error for malformed repeated search parameters', async () => {
    const { app } = fixture();
    const response = await app.inject({ url: '/api/people?q=Grace&q=Henry', headers: { 'x-actor-id': 'a-basic' } });
    expect(response.statusCode).toBe(400);
    expect(response.json().error).toContain('Search');
  });
  it('omits minor identities and contacts from directories, searches, graphs and breakdowns without a grant', async () => {
    const { app } = fixture();
    const headers = { 'x-actor-id': 'a-basic' };
    const privatePerson = (await app.inject({ url: '/api/people/p005', headers })).json();
    expect(privatePerson).toEqual({ id: 'p005', displayName: 'Private minor', identityHidden: true, accountId: null, canEdit: false, restricted: ['email', 'phone', 'identity'] });
    const privileged = (await app.inject({ url: '/api/people/p005', headers: { 'x-actor-id': 'a-steward' } })).json();
    for (const query of [privileged.displayName, privileged.residence, privileged.homeArea]) {
      const search = (await app.inject({ url: `/api/people?q=${encodeURIComponent(query)}`, headers })).json();
      expect(search.find((person: { id: string }) => person.id === 'p005')).toBeUndefined();
    }
    const family = (await app.inject({ url: '/api/family/p002', headers })).json();
    expect(family.people.find((person: { id: string }) => person.id === 'p005')).toEqual(privatePerson);
    const professionals = (await app.inject({ url: '/api/professionals', headers })).json();
    expect(professionals.find((person: { id: string }) => person.id === 'p005')).toBeUndefined();
    const insights = (await app.inject({ url: '/api/insights', headers })).json();
    expect(insights.residences.reduce((total: number, row: { count: number }) => total + row.count, 0)).toBe(insights.visiblePeople);
    expect(insights.visiblePeople + insights.hiddenPeople).toBe(500);
    expect((await app.inject({ url: '/api/people/p016', headers })).json()).toMatchObject({ identityHidden: false, displayName: 'Alex Otyeno' });
  });
  it('supports separate approval, denial and revocation with requester-specific field grants', async () => {
    const { app } = fixture();
    const requestHeaders = { 'x-actor-id': 'a-requester' }; const stewardHeaders = { 'x-actor-id': 'a-steward' };
    const decide = (requestId: string, status: string) => app.inject({ method: 'PATCH', url: `/api/requests/${requestId}`, headers: stewardHeaders, payload: { status } });
    expect((await decide('req-seed-pending', 'approved')).statusCode).toBe(200);
    const granted = (await app.inject({ url: '/api/people/p005', headers: requestHeaders })).json();
    expect(granted).toMatchObject({ displayName: 'Sam Ocen', identityHidden: false });
    expect(granted).not.toHaveProperty('email'); expect(granted).not.toHaveProperty('phone');
    expect((await app.inject({ url: '/api/people/p005', headers: { 'x-actor-id': 'a-basic' } })).json().identityHidden).toBe(true);
    expect((await decide('req-seed-pending', 'revoked')).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/people/p005', headers: requestHeaders })).json().identityHidden).toBe(true);
    const created = await app.inject({ method: 'POST', url: '/api/requests', headers: requestHeaders, payload: { personId: 'p007', field: 'phone', reason: 'Please connect us for the synthetic family review.' } });
    expect(created.statusCode).toBe(201);
    const requestId = created.json().id;
    expect((await app.inject({ method: 'PATCH', url: `/api/requests/${requestId}`, headers: requestHeaders, payload: { status: 'approved' } })).statusCode).toBe(403);
    expect((await decide(requestId, 'denied')).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/people/p007', headers: requestHeaders })).json()).not.toHaveProperty('phone');
    expect((await app.inject({ method: 'POST', url: '/api/requests', headers: requestHeaders, payload: { personId: 'p007', field: 'phone', reason: 'Reconsider this test request.' } })).statusCode).toBe(201);
    expect((await decide(requestId, 'approved')).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/people/p007', headers: requestHeaders })).json().phone).toEqual(expect.any(String));
    expect((await decide(requestId, 'revoked')).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/people/p007', headers: requestHeaders })).json()).not.toHaveProperty('phone');
  });
  it('creates accounts through both paths, transfers control, and persists ordinary edits across restart', async () => {
    const { app, dbPath } = fixture();
    const headers = { 'x-actor-id': 'a-steward' };
    const linked = await app.inject({ method: 'POST', url: '/api/accounts', headers, payload: { personId: 'p007' } });
    expect(linked.statusCode).toBe(201);
    expect((await app.inject({ method: 'PATCH', url: '/api/people/p007', headers, payload: { residence: 'London, United Kingdom' } })).statusCode).toBe(403);
    const linkedHeaders = { 'x-actor-id': linked.json().id };
    expect((await app.inject({ method: 'PATCH', url: '/api/people/p007', headers: linkedHeaders, payload: { residence: 'Manchester, United Kingdom' } })).statusCode).toBe(200);
    const created = await app.inject({ method: 'POST', url: '/api/accounts', headers, payload: { person: { displayName: 'Fictional Review Person' } } });
    expect(created.statusCode).toBe(201);
    expect((await app.inject({ method: 'POST', url: '/api/accounts', headers, payload: { personId: 'p007' } })).statusCode).toBe(409);
    await app.close(); apps.splice(apps.indexOf(app), 1);
    const reopened = createApp({ dbPath }); apps.push(reopened);
    expect((await reopened.inject({ url: '/api/people/p007', headers: linkedHeaders })).json()).toMatchObject({ residence: 'Manchester, United Kingdom', canEdit: true });
    expect((await reopened.inject({ url: '/api/bootstrap' })).json().counts.people).toBe(501);
    expect((await reopened.inject({ url: '/api/people?q=Fictional%20Review', headers: linkedHeaders })).json()).toEqual(expect.arrayContaining([expect.objectContaining({ id: created.json().personId })]));
  });
  it('restores the same complete baseline only after administrator confirmation', async () => {
    const { app } = fixture(); const headers = { 'x-actor-id': 'a-admin' };
    const paths = ['/api/bootstrap', '/api/people', '/api/businesses', '/api/requests', '/api/family/p001', '/api/insights'];
    const snapshot = async () => Promise.all(paths.map(async url => (await app.inject({ url, headers })).json()));
    const before = await snapshot();
    const created = (await app.inject({ method: 'POST', url: '/api/accounts', headers, payload: { person: { displayName: 'Reset-only fictional person', birthYear: 1990 } } })).json();
    expect((await app.inject({ method: 'PATCH', url: `/api/accounts/${created.id}/subscription`, headers, payload: { subscriber: true } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/api/businesses', headers: { 'x-actor-id': created.id }, payload: { name: 'Reset-only business', category: 'Trade', available: true } })).statusCode).toBe(201);
    expect((await app.inject({ method: 'PUT', url: '/api/people/p001/professional', headers, payload: { skills: ['Reset-only skill'], available: false } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'PATCH', url: '/api/people/p007/steward', headers, payload: { stewardId: 'a-review' } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'PATCH', url: '/api/requests/req-seed-pending', headers, payload: { status: 'approved' } })).statusCode).toBe(200);
    const family = (await app.inject({ url: '/api/family/p001', headers })).json();
    expect((await app.inject({ method: 'DELETE', url: `/api/relationships/${family.relationships[0].id}`, headers })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/api/reset', headers: { 'x-actor-id': 'a-review' }, payload: { confirmation: 'RESET' } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'POST', url: '/api/reset', headers, payload: { confirmation: 'wrong' } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url: '/api/reset', headers, payload: { confirmation: 'RESET' } })).statusCode).toBe(200);
    expect(await snapshot()).toEqual(before);
    expect((await app.inject({ url: '/api/people', headers: { 'x-actor-id': created.id } })).statusCode).toBe(401);
  });
  it('gates professional writes while retaining owned records, browsing and free family/consent actions', async () => {
    const { app } = fixture(); const headers = { 'x-actor-id': 'a-review' };
    const saved = (await app.inject({ url: '/api/people/p001', headers })).json();
    const businesses = (await app.inject({ url: '/api/businesses', headers })).json();
    const owned = businesses.filter((business: { managerId: string }) => business.managerId === 'a-review');
    expect(owned.length).toBeGreaterThan(1);
    expect((await app.inject({ method: 'PATCH', url: '/api/accounts/a-review/subscription', headers, payload: { subscriber: false } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'PUT', url: '/api/people/p001/professional', headers, payload: { skills: ['New profession'], available: true } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'PATCH', url: `/api/businesses/${owned[0].id}`, headers, payload: { name: 'Changed business' } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'POST', url: '/api/businesses', headers, payload: { name: 'New business', category: 'Trade' } })).statusCode).toBe(403);
    expect((await app.inject({ url: '/api/people/p001', headers })).json().skills).toEqual(saved.skills);
    expect((await app.inject({ url: '/api/businesses', headers })).json().filter((business: { managerId: string }) => business.managerId === 'a-review')).toEqual(owned);
    expect((await app.inject({ method: 'PATCH', url: '/api/people/p009', headers, payload: { homeArea: 'Pader District, Uganda' } })).statusCode).toBe(200);
    const request = (await app.inject({ method: 'POST', url: '/api/requests', headers: { 'x-actor-id': 'a-requester' }, payload: { personId: 'p009', field: 'email', reason: 'Synthetic contact request.' } })).json();
    expect((await app.inject({ method: 'PATCH', url: `/api/requests/${request.id}`, headers, payload: { status: 'approved' } })).statusCode).toBe(200);
    expect((await app.inject({ url: '/api/professionals', headers: { 'x-actor-id': 'a-basic' } })).json().length).toBeGreaterThan(0);
    expect((await app.inject({ method: 'PATCH', url: '/api/accounts/a-basic/subscription', headers, payload: { subscriber: true } })).statusCode).toBe(403);
  });
  it('cannot make a known minor public by clearing child status and then their birth year', async () => {
    const { app } = fixture(); const headers = { 'x-actor-id': 'a-steward' };
    expect((await app.inject({ method: 'PATCH', url: '/api/people/p005', headers, payload: { isChild: false } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'PATCH', url: '/api/people/p005', headers, payload: { birthYear: null } })).statusCode).toBe(400);
    expect((await app.inject({ url: '/api/people/p005', headers: { 'x-actor-id': 'a-basic' } })).json().identityHidden).toBe(true);
  });
  it('uses a conservative adulthood boundary for year-only dates and exposes established adults', async () => {
    const { app } = fixture(); const headers = { 'x-actor-id': 'a-steward' };
    const year = new Date().getUTCFullYear();
    const created = (await app.inject({ method: 'POST', url: '/api/people', headers, payload: { displayName: 'Synthetic birthday boundary', birthYear: year - 18 } })).json();
    expect((await app.inject({ url: `/api/people/${created.id}`, headers: { 'x-actor-id': 'a-basic' } })).json().identityHidden).toBe(true);
    expect((await app.inject({ method: 'PATCH', url: `/api/people/${created.id}`, headers, payload: { birthYear: year - 19 } })).statusCode).toBe(200);
    expect((await app.inject({ url: `/api/people/${created.id}`, headers: { 'x-actor-id': 'a-basic' } })).json().displayName).toBe('Synthetic birthday boundary');
  });
  it('does not turn an existing spouse into an uncertain-age child through a parent link', async () => {
    const { app } = fixture(); const headers = { 'x-actor-id': 'a-admin' };
    expect((await app.inject({ method: 'POST', url: '/api/relationships', headers, payload: { type: 'spouse', fromId: 'p017', toId: 'p018', status: 'current' } })).statusCode).toBe(201);
    expect((await app.inject({ method: 'POST', url: '/api/relationships', headers, payload: { type: 'parent', fromId: 'p007', toId: 'p017', status: 'current' } })).statusCode).toBe(400);
  });
  it('accepts incomplete shared relatives without marriage and rejects self, cycle, duplicate and invalid-date links', async () => {
    const { app } = fixture(); const headers = { 'x-actor-id': 'a-admin' };
    const create = async (displayName: string) => (await app.inject({ method: 'POST', url: '/api/people', headers, payload: { displayName } })).json().id as string;
    const first = await create('Incomplete relative A'); const second = await create('Incomplete relative B');
    const link = (fromId: string, toId: string, extra = {}) => app.inject({ method: 'POST', url: '/api/relationships', headers, payload: { type: 'parent', fromId, toId, status: 'current', ...extra } });
    expect((await link(first, second)).statusCode).toBe(201);
    expect((await link(first, second)).statusCode).toBe(409);
    expect((await link(first, first)).statusCode).toBe(400);
    expect((await link(second, first)).statusCode).toBe(400);
    expect((await link('p007', first, { startDate: '2026-02-30' })).statusCode).toBe(400);
    const family = (await app.inject({ url: `/api/family/${first}`, headers })).json();
    expect(family.people).toHaveLength(2);
    expect((await app.inject({ url: '/api/family/p001', headers })).json().people.map((person: { id: string }) => person.id)).toEqual(expect.arrayContaining(['p012', 'p014', 'p015']));
    expect((await app.inject({ method: 'POST', url: '/api/relationships', headers, payload: { type: 'spouse', fromId: 'p009', toId: 'p001', status: 'current' } })).statusCode).toBe(409);
  });
});
