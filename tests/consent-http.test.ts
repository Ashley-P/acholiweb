import { afterEach, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/server/app';
import { DatabaseSync } from 'node:sqlite';
import { httpFixture } from './helpers/http-fixture';

const fixtures: { app: ReturnType<typeof createApp>; directory: string }[] = [];
const fixture = () => httpFixture().app;
afterEach(async () => {
  for (const { app, directory } of fixtures.splice(0)) { await app.close(); rmSync(directory, { recursive: true, force: true }); }
});
const headers = (actor: string) => ({ 'x-actor-id': actor });

it('submits one access bundle with independent decisions and counts it once until all fields are decided', async () => {
  const app = fixture();
  const administratorBefore = (await app.inject({ url: '/api/inbox', headers: headers('a-admin') })).json();
  const submitted = await app.inject({ method: 'POST', url: '/api/request-bundles', headers: headers('a-basic'), payload: { personId: 'p001', fields: ['email', 'phone'], reason: 'Contact for synthetic fixture' } });
  expect(submitted.statusCode).toBe(201);
  const rows = submitted.json();
  expect(rows).toHaveLength(2);
  expect(rows[0].bundleId).toBe(rows[1].bundleId);
  const inbox = async () => (await app.inject({ url: '/api/inbox', headers: headers('a-review') })).json();
  expect((await inbox()).pendingCount).toBe(1);
  const administrator = (await app.inject({ url: '/api/inbox', headers: headers('a-admin') })).json();
  expect(administrator.pendingCount).toBe(administratorBefore.pendingCount);
  expect(administrator.access.filter((row: {status:string;canDecide:boolean}) => row.status === 'pending' && row.canDecide)).toEqual([]);
  expect((await app.inject({ method: 'PATCH', url: `/api/requests/${rows[0].id}`, headers: headers('a-review'), payload: { status: 'approved' } })).statusCode).toBe(200);
  expect((await inbox()).pendingCount).toBe(1);
  expect((await app.inject({ method: 'PATCH', url: `/api/requests/${rows[1].id}`, headers: headers('a-review'), payload: { status: 'denied' } })).statusCode).toBe(200);
  expect((await inbox()).pendingCount).toBe(0);
  expect((await app.inject({ url: '/api/people/p001', headers: headers('a-basic') })).json()).toHaveProperty('email');
  expect((await app.inject({ url: '/api/people/p001', headers: headers('a-basic') })).json()).not.toHaveProperty('phone');
});

it('keeps family additions pending, transfers their decision to the current steward, and applies shared corrections only after agreement or escalation', async () => {
  const app = fixture();
  const create = await app.inject({ method: 'POST', url: '/api/people', headers: headers('a-steward'), payload: { displayName: 'Stewarded family target', birthYear: 1985 } });
  const target = create.json();
  const proposed = await app.inject({ method: 'POST', url: '/api/relationship-proposals', headers: headers('a-review'), payload: { action: 'add', relationship: { type: 'spouse', fromId: 'p001', toId: target.id, status: 'current' }, reason: 'Confirm our recorded connection' } });
  expect(proposed.statusCode).toBe(201);
  const proposal = proposed.json();
  const family = async () => (await app.inject({ url: '/api/family/p001', headers: headers('a-review') })).json();
  expect((await family()).people.some((person: {id:string}) => person.id === target.id)).toBe(false);
  await app.inject({ method: 'PATCH', url: `/api/people/${target.id}/steward`, headers: headers('a-admin'), payload: { stewardId: 'a-basic' } });
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${proposal.id}`, headers: headers('a-steward'), payload: { action: 'approve' } })).statusCode).toBe(403);
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${proposal.id}`, headers: headers('a-basic'), payload: { action: 'approve' } })).statusCode).toBe(200);
  const link = (await family()).relationships.find((row: {toId:string}) => row.toId === target.id);
  const correction = (await app.inject({ method: 'POST', url: '/api/relationship-proposals', headers: headers('a-review'), payload: { action: 'remove', relationshipId: link.id, reason: 'Wrong recorded relationship' } })).json();
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${correction.id}`, headers: headers('a-basic'), payload: { action: 'decline', explanation: 'I disagree' } })).statusCode).toBe(200);
  expect((await family()).relationships).toContainEqual(link);
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${correction.id}`, headers: headers('a-review'), payload: { action: 'escalate', explanation: 'Please review the conflicting family record' } })).statusCode).toBe(200);
  const adminInbox = (await app.inject({ url: '/api/inbox', headers: headers('a-admin') })).json();
  const administratorCase = adminInbox.proposals.find((row: {id:string}) => row.id === correction.id);
  expect(administratorCase.reason).toBe('Wrong recorded relationship');
  expect(administratorCase.explanation).toContain('Declined: I disagree');
  expect(administratorCase.explanation).toContain('Escalated: Please review the conflicting family record');
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${correction.id}`, headers: headers('a-admin'), payload: { action: 'resolve', resolution: 'approve' } })).statusCode).toBe(200);
  expect((await family()).relationships.some((row: {id:string}) => row.id === link.id)).toBe(false);
});

it('shows family proposal direction, status and optional dates using sanitized names and retains correction details after deletion', async () => {
  const app = fixture();
  const parent = (await app.inject({ method: 'POST', url: '/api/people', headers: headers('a-steward'), payload: { displayName: 'Metadata parent', birthYear: 1940 } })).json();
  const parentProposal = (await app.inject({ method: 'POST', url: '/api/relationship-proposals', headers: headers('a-review'), payload: { action: 'add', relationship: { type: 'parent', fromId: parent.id, toId: 'p001', status: 'current' } } })).json();
  expect(parentProposal.details).toBe('Parent: Metadata parent is parent of Henry Otim. Status: current. Start: not recorded. End: not recorded.');
  const child = (await app.inject({ method: 'POST', url: '/api/people', headers: headers('a-steward'), payload: { displayName: 'Hidden child metadata fixture', birthYear: 2018 } })).json();
  const childProposal = (await app.inject({ method: 'POST', url: '/api/relationship-proposals', headers: headers('a-review'), payload: { action: 'add', relationship: { type: 'parent', fromId: 'p001', toId: child.id, status: 'current' } } })).json();
  expect(childProposal.details).toContain('Henry Otim is parent of Private minor');
  expect(JSON.stringify(childProposal)).not.toContain('Hidden child metadata fixture');
  const childRecipient = (await app.inject({ url: '/api/inbox', headers: headers('a-steward') })).json().proposals.find((row: {id:string}) => row.id === childProposal.id);
  expect(childRecipient.details).toContain('Henry Otim is parent of Hidden child metadata fixture');
  const spousePerson = (await app.inject({ method: 'POST', url: '/api/people', headers: headers('a-steward'), payload: { displayName: 'Metadata spouse', birthYear: 1950 } })).json();
  const spouse = (await app.inject({ method: 'POST', url: '/api/relationship-proposals', headers: headers('a-review'), payload: { action: 'add', relationship: { type: 'spouse', fromId: 'p001', toId: spousePerson.id, status: 'past', startDate: '2000-02-03', endDate: '2020-04-05' } } })).json();
  expect(spouse.details).toBe('Spouse: Henry Otim is spouse of Metadata spouse. Status: past. Start: 2000-02-03. End: 2020-04-05.');
  await app.inject({ method: 'PATCH', url: `/api/proposals/${spouse.id}`, headers: headers('a-steward'), payload: { action: 'approve' } });
  const link = (await app.inject({ url: '/api/family/p001', headers: headers('a-review') })).json().relationships.find((row: {toId:string;type:string}) => row.toId === spousePerson.id && row.type === 'spouse');
  const correction = (await app.inject({ method: 'POST', url: '/api/relationship-proposals', headers: headers('a-review'), payload: { action: 'remove', relationshipId: link.id, reason: 'Correction metadata snapshot' } })).json();
  expect(correction.details).toBe(spouse.details);
  await app.inject({ method: 'PATCH', url: `/api/proposals/${correction.id}`, headers: headers('a-steward'), payload: { action: 'approve' } });
  const historical = (await app.inject({ url: '/api/inbox', headers: headers('a-review') })).json().proposals.find((row: {id:string}) => row.id === correction.id);
  expect(historical.details).toBe(spouse.details);
  expect(historical.status).toBe('approved');
});

it('requires mutual paid business confirmation, protects hidden roles, retains old roles pending approval and allows free withdrawal', async () => {
  const app = fixture();
  const businesses = (await app.inject({ url: '/api/businesses', headers: headers('a-review') })).json();
  const business = businesses.find((row: {managerId:string}) => row.managerId === 'a-steward');
  const proposed = await app.inject({ method: 'POST', url: '/api/associations', headers: headers('a-review'), payload: { personId: 'p001', businessId: business.id, role: 'Surveyor' } });
  expect(proposed.statusCode).toBe(201);
  const proposal = proposed.json();
  expect((await app.inject({ url: '/api/associations', headers: headers('a-basic') })).json()).toEqual([]);
  await app.inject({ method: 'PATCH', url: '/api/accounts/a-steward/subscription', headers: headers('a-steward'), payload: { subscriber: false } });
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${proposal.id}`, headers: headers('a-steward'), payload: { action: 'approve' } })).statusCode).toBe(403);
  await app.inject({ method: 'PATCH', url: '/api/accounts/a-steward/subscription', headers: headers('a-steward'), payload: { subscriber: true } });
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${proposal.id}`, headers: headers('a-steward'), payload: { action: 'approve' } })).statusCode).toBe(200);
  const association = (await app.inject({ url: '/api/associations?personId=p001', headers: headers('a-review') })).json()[0];
  expect(association).toMatchObject({ role: 'Surveyor', visibility: 'hidden', status: 'active' });
  expect((await app.inject({ url: '/api/associations', headers: headers('a-basic') })).json()).toEqual([]);
  expect((await app.inject({ method: 'PATCH', url: `/api/associations/${association.id}`, headers: headers('a-steward'), payload: { action: 'visibility', visibility: 'role' } })).statusCode).toBe(403);
  expect((await app.inject({ method: 'PATCH', url: `/api/associations/${association.id}`, headers: headers('a-review'), payload: { action: 'visibility', visibility: 'associate' } })).statusCode).toBe(200);
  const publicRow = (await app.inject({ url: '/api/associations', headers: headers('a-basic') })).json()[0];
  expect(publicRow.role).toBe('');
  const role = (await app.inject({ method: 'POST', url: `/api/associations/${association.id}/role`, headers: headers('a-review'), payload: { role: 'Engineer' } })).json();
  expect((await app.inject({ url: '/api/associations', headers: headers('a-review') })).json()[0].role).toBe('Surveyor');
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${role.id}`, headers: headers('a-steward'), payload: { action: 'approve' } })).statusCode).toBe(200);
  await app.inject({ method: 'PATCH', url: '/api/accounts/a-review/subscription', headers: headers('a-review'), payload: { subscriber: false } });
  expect((await app.inject({ method: 'PATCH', url: `/api/associations/${association.id}`, headers: headers('a-review'), payload: { action: 'visibility', visibility: 'role' } })).statusCode).toBe(403);
  expect((await app.inject({ method: 'PATCH', url: `/api/associations/${association.id}`, headers: headers('a-review'), payload: { action: 'visibility', visibility: 'hidden' } })).statusCode).toBe(200);
  expect((await app.inject({ method: 'PATCH', url: `/api/associations/${association.id}`, headers: headers('a-review'), payload: { action: 'end' } })).statusCode).toBe(200);
  expect((await app.inject({ url: '/api/associations', headers: headers('a-basic') })).json()).toEqual([]);
  expect((await app.inject({ url: '/api/inbox', headers: headers('a-steward') })).json().updates.some((row: {message:string}) => row.message.includes('ended'))).toBe(true);
});

it('keeps named grants after account claim, transfers decisions and atomically refuses mixed-authority revocation', async () => {
  const app = fixture();
  const incoming = (await app.inject({ method: 'POST', url: '/api/request-bundles', headers: headers('a-basic'), payload: { personId: 'p007', fields: ['email', 'phone'], reason: 'A new bundle' } })).json();
  const grants = (await app.inject({ method: 'POST', url: '/api/grants', headers: headers('a-steward'), payload: { personId: 'p007', recipientId: 'a-requester', fields: ['email', 'phone'] } })).json();
  expect(grants).toHaveLength(2);
  expect((await app.inject({ url: '/api/inbox', headers: headers('a-requester') })).json().updates.some((row: {message:string}) => row.message.includes('proactively'))).toBe(true);
  const claimed = (await app.inject({ method: 'POST', url: '/api/accounts', headers: headers('a-steward'), payload: { personId: 'p007' } })).json();
  expect((await app.inject({ url: '/api/people/p007', headers: headers('a-requester') })).json()).toHaveProperty('email');
  expect((await app.inject({ url: '/api/people/p007', headers: headers('a-steward') })).json()).not.toHaveProperty('email');
  expect((await app.inject({ method: 'PATCH', url: `/api/requests/${incoming[0].id}`, headers: headers('a-steward'), payload: { status: 'approved' } })).statusCode).toBe(403);
  expect((await app.inject({ url: '/api/inbox', headers: headers(claimed.id) })).json().pendingCount).toBe(1);
  const unrelated = (await app.inject({ method: 'POST', url: '/api/grants', headers: headers('a-review'), payload: { personId: 'p001', recipientId: 'a-requester', fields: ['phone'] } })).json();
  expect((await app.inject({ method: 'POST', url: '/api/grants/revoke', headers: headers(claimed.id), payload: { ids: [grants[0].id, unrelated[0].id] } })).statusCode).toBe(403);
  expect((await app.inject({ url: '/api/people/p007', headers: headers('a-requester') })).json()).toHaveProperty('email');
  expect((await app.inject({ method: 'POST', url: '/api/grants/revoke', headers: headers(claimed.id), payload: { ids: grants.map((grant: {id:string}) => grant.id) } })).statusCode).toBe(200);
  expect((await app.inject({ url: '/api/people/p007', headers: headers('a-requester') })).json()).not.toHaveProperty('email');
  expect((await app.inject({ url: '/api/people/p001', headers: headers('a-requester') })).json()).toHaveProperty('phone');
});

it('rejects age changes that would invalidate a confirmed adult business association', async () => {
  const app = fixture();
  const account = (await app.inject({ method: 'POST', url: '/api/accounts', headers: headers('a-review'), payload: { person: { displayName: 'Adult association fixture', birthYear: 1990 } } })).json();
  await app.inject({ method: 'PATCH', url: `/api/accounts/${account.id}/subscription`, headers: headers(account.id), payload: { subscriber: true } });
  const businesses = (await app.inject({ url: '/api/businesses', headers: headers(account.id) })).json();
  const business = businesses.find((row: {managerId:string}) => row.managerId === 'a-review');
  const proposal = (await app.inject({ method: 'POST', url: '/api/associations', headers: headers(account.id), payload: { personId: account.personId, businessId: business.id } })).json();
  await app.inject({ method: 'PATCH', url: `/api/proposals/${proposal.id}`, headers: headers('a-review'), payload: { action: 'approve' } });
  expect((await app.inject({ method: 'PATCH', url: `/api/people/${account.personId}`, headers: headers(account.id), payload: { birthYear: new Date().getUTCFullYear() - 9 } })).statusCode).toBe(400);
  expect((await app.inject({ url: `/api/people/${account.personId}`, headers: headers(account.id) })).json().birthYear).toBe(1990);
});

it('migrates an existing version-one database without replacing people or grants and persists new sharing after reopen', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'acholiweb-migration-'));
  const path = join(directory, 'test.sqlite');
  const database = new DatabaseSync(path);
  database.exec(readFileSync('migrations/001-initial.sql', 'utf8'));
  database.exec("PRAGMA user_version=1; INSERT INTO people VALUES('p001','Existing owner',1970,0,'Keep my edited residence','','','existing@example.test','Keep this phone',NULL); INSERT INTO people VALUES('p004','Existing recipient',1980,0,'','','','','',NULL); INSERT INTO accounts VALUES('a-review','p001','Existing owner',0,1,NULL); INSERT INTO accounts VALUES('a-basic','p004','Existing recipient',0,0,NULL); INSERT INTO meta VALUES('baseline_version','1.0.0'); INSERT INTO requests VALUES('existing-grant','p001','a-basic','email','Existing explicit permission','approved');");
  database.close();
  const app = createApp({ dbPath: path }); fixtures.push({ app, directory });
  expect((await app.inject({ url: '/api/bootstrap', headers: headers('a-review') })).json().counts.people).toBe(2);
  expect((await app.inject({ url: '/api/people/p001', headers: headers('a-basic') })).json()).toMatchObject({ residence: 'Keep my edited residence', email: 'existing@example.test' });
  expect((await app.inject({ method: 'POST', url: '/api/grants', headers: headers('a-review'), payload: { personId: 'p001', recipientId: 'a-basic', fields: ['phone'] } })).statusCode).toBe(201);
  await app.close(); fixtures.pop();
  const reopened = createApp({ dbPath: path }); fixtures.push({ app: reopened, directory });
  expect((await reopened.inject({ url: '/api/people/p001', headers: headers('a-basic') })).json()).toMatchObject({ email: 'existing@example.test', phone: 'Keep this phone', residence: 'Keep my edited residence' });
  expect((await reopened.inject({ url: '/api/inbox', headers: headers('a-basic') })).json().grants).toHaveLength(2);
});

it('restores every new workflow table on complete reset without leaving pending counts or notifications', async () => {
  const app = fixture();
  const snapshot = async () => (await app.inject({ url: '/api/inbox', headers: headers('a-admin') })).json();
  const before = await snapshot();
  await app.inject({ method: 'POST', url: '/api/grants', headers: headers('a-review'), payload: { personId: 'p001', recipientId: 'a-basic', fields: ['phone'] } });
  await app.inject({ method: 'POST', url: '/api/relationship-proposals', headers: headers('a-review'), payload: { action: 'add', relationship: { type: 'spouse', fromId: 'p001', toId: 'p007', status: 'current' } } });
  const businesses = (await app.inject({ url: '/api/businesses', headers: headers('a-review') })).json();
  const business = businesses.find((row: {managerId:string}) => row.managerId === 'a-steward');
  const proposed = (await app.inject({ method: 'POST', url: '/api/associations', headers: headers('a-review'), payload: { personId: 'p001', businessId: business.id, role: 'Fixture role' } })).json();
  await app.inject({ method: 'PATCH', url: `/api/proposals/${proposed.id}`, headers: headers('a-steward'), payload: { action: 'approve' } });
  expect((await app.inject({ url: '/api/associations', headers: headers('a-review') })).json()).toHaveLength(1);
  expect((await app.inject({ method: 'POST', url: '/api/reset', headers: headers('a-admin'), payload: { confirmation: 'RESET' } })).statusCode).toBe(200);
  expect(await snapshot()).toEqual(before);
  expect((await app.inject({ url: '/api/associations', headers: headers('a-review') })).json()).toEqual([]);
  expect((await app.inject({ url: '/api/inbox', headers: headers('a-basic') })).json().updates).toEqual([]);
});

it('ends a shared spouse immediately without approval and lets proposal participants cancel or resubmit explicitly', async () => {
  const app = fixture();
  const family = (await app.inject({ url: '/api/family/p001', headers: headers('a-review') })).json();
  const spouse = family.relationships.find((row: {type:string;fromId:string;toId:string;status:string}) => row.type === 'spouse' && row.status === 'current' && row.fromId === 'p001');
  expect((await app.inject({ method: 'POST', url: `/api/relationships/${spouse.id}/end`, headers: headers('a-review'), payload: {} })).statusCode).toBe(200);
  expect((await app.inject({ url: '/api/family/p001', headers: headers('a-review') })).json().relationships.find((row: {id:string}) => row.id === spouse.id).status).toBe('past');
  const payload = { action: 'add', relationship: { type: 'spouse', fromId: 'p001', toId: 'p007', status: 'current' } };
  const proposal = (await app.inject({ method: 'POST', url: '/api/relationship-proposals', headers: headers('a-review'), payload })).json();
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${proposal.id}`, headers: headers('a-review'), payload: { action: 'cancel' } })).statusCode).toBe(200);
  expect((await app.inject({ method: 'PATCH', url: `/api/proposals/${proposal.id}`, headers: headers('a-steward'), payload: { action: 'approve' } })).statusCode).toBe(403);
  const resubmitted = (await app.inject({ method: 'POST', url: '/api/relationship-proposals', headers: headers('a-review'), payload })).json();
  expect(resubmitted.id).not.toBe(proposal.id);
  expect((await app.inject({ url: '/api/inbox', headers: headers('a-steward') })).json().proposals.map((row: {status:string}) => row.status)).toEqual(expect.arrayContaining(['cancelled','pending']));
});
