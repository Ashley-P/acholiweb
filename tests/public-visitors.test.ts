import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, onTestFinished } from 'vitest';
import type { RegistrySelection } from '../src/shared/registry-contracts';
import { createApp } from '../src/server/app';

type App = ReturnType<typeof createApp>;
type Visitor = { cookie: string; state: RegistrySelection };
const headers = (visitor: Visitor) => ({
  cookie: visitor.cookie, 'x-registry-id': visitor.state.activeId, 'x-registry-epoch': visitor.state.epoch,
});
const day = 86_400_000;

function fixture() {
  const registryDirectory = mkdtempSync(join(tmpdir(), 'acholiweb-public-'));
  let time = Date.now();
  const options = { registryDirectory, now: () => time, feedbackAddress: 'feedback@example.test' };
  const apps: App[] = [];
  onTestFinished(async () => {
    for (const app of apps) await app.close();
    rmSync(registryDirectory, { recursive: true, force: true });
  });
  return {
    registryDirectory, advance: (ms: number) => { time += ms; },
    open(publicDemo = true) {
      const app = createApp({ ...options, publicDemo });
      apps.push(app);
      return app;
    },
  };
}

async function discover(app: App, cookie?: string): Promise<Visitor> {
  const res = await app.inject({ url: '/api/registries', headers: cookie ? { cookie } : {} });
  expect(res.statusCode, res.body).toBe(200);
  const setCookie = String(res.headers['set-cookie']);
  expect(setCookie).toContain('HttpOnly');
  return { cookie: setCookie.split(';')[0], state: res.json() };
}
async function switchTo(app: App, visitor: Visitor, id: string) {
  const res = await app.inject({ method: 'POST', url: '/api/registries/select', headers: headers(visitor), payload: { id } });
  expect(res.statusCode, res.body).toBe(200);
  visitor.state = res.json();
}
const readHenry = async (app: App, visitor: Visitor) => (await app.inject({ url: '/api/people/p001', headers: headers(visitor) })).json();
async function editResidence(app: App, visitor: Visitor, residence: string) {
  const response = await app.inject({ method: 'PATCH', url: '/api/people/p001', headers: headers(visitor), payload: { residence } });
  expect(response.statusCode, response.body).toBe(200);
}

it('creates private copies on demand from clean seeds, preserves each selection across restart and resets only its active dataset', async () => {
  const f = fixture();
  const operator = f.open(false);
  const initial = (await operator.inject({ url: '/api/registries' })).json();
  const operatorHeaders = { 'x-actor-id': 'a-review', 'x-registry-id': initial.activeId, 'x-registry-epoch': initial.epoch };
  const population = await operator.inject({ method: 'POST', url: '/api/registries/select', headers: operatorHeaders, payload: { id: 'population' } });
  expect(population.statusCode).toBe(200);
  expect((await operator.inject({ method: 'PATCH', url: '/api/people/p001', headers: {
    ...operatorHeaders, 'x-registry-id': 'population', 'x-registry-epoch': population.json().epoch,
  }, payload: { residence: 'Operator registry only' } })).statusCode).toBe(200);
  await operator.close();
  const operatorFiles = () => ['population.sqlite', 'scenario.sqlite', 'selection.json'].map(name =>
    createHash('sha256').update(readFileSync(join(f.registryDirectory, name))).digest('hex'));
  const before = operatorFiles();

  let app = f.open();
  const a = await discover(app);
  const b = await discover(app);
  expect(a.cookie).not.toBe(b.cookie);
  const copyRoot = join(f.registryDirectory, 'visitor-demo-v1', createHash('sha256').update(a.cookie.split('=')[1]).digest('hex'));
  expect(readdirSync(copyRoot)).toEqual(['selection.json']);
  const parallel = await Promise.all([readHenry(app, a), readHenry(app, a)]);
  expect(parallel.map(person => person.displayName)).toEqual(['Henry Otim', 'Henry Otim']);
  expect(existsSync(join(copyRoot, 'scenario.sqlite'))).toBe(true);
  expect(existsSync(join(copyRoot, 'population.sqlite'))).toBe(false);

  await editResidence(app, a, 'Private Scenario edit');
  await switchTo(app, a, 'population');
  expect((await readHenry(app, a)).residence).not.toBe('Operator registry only');
  await editResidence(app, a, 'Private Population edit');
  await app.close();
  app = f.open();
  expect((await discover(app, a.cookie)).state).toEqual(a.state);
  expect((await readHenry(app, a)).residence).toBe('Private Population edit');
  const denied = await app.inject({ method: 'POST', url: '/api/reset', headers: headers(a), payload: { confirmation: 'NO' } });
  expect(denied.statusCode).toBe(400);
  expect((await readHenry(app, a)).residence).toBe('Private Population edit');
  const reset = await app.inject({ method: 'POST', url: '/api/reset', headers: headers(a), payload: { confirmation: 'RESET' } });
  expect(reset.statusCode).toBe(200);
  expect(reset.json().actor.id).toBe('a-review');
  expect((await app.inject({ method: 'PATCH', url: '/api/people/p001', headers: headers(a), payload: { residence: 'From an editor opened before reset' } })).statusCode).toBe(409);
  a.state = (await discover(app, a.cookie)).state;
  expect((await readHenry(app, a)).residence).not.toBe('Private Population edit');
  await switchTo(app, a, 'scenario');
  expect((await readHenry(app, a)).residence).toBe('Private Scenario edit');
  expect((await discover(app, b.cookie)).state).toEqual(b.state);
  expect((await readHenry(app, b)).residence).not.toBe('Private Scenario edit');
  expect(existsSync(join(copyRoot, 'extended-family.sqlite'))).toBe(false);
  expect(operatorFiles()).toEqual(before);
}, 20000);

it('expires only the idle visitor on the seven-day boundary while discovery is polling', async () => {
  const f = fixture(), app = f.open();
  const idle = await discover(app), active = await discover(app);
  await editResidence(app, idle, 'Idle session progress');
  await editResidence(app, active, 'Active session progress');
  const poll = () => app.inject({ url: '/api/registries?poll=1', headers: headers(idle) });
  for (let n = 0; n < 6; n++) {
    f.advance(day);
    const res = await poll();
    expect(res.statusCode).toBe(200);
    expect(res.headers['set-cookie']).toBeUndefined();
  }
  await discover(app, active.cookie);
  f.advance(day - 1);
  expect((await poll()).statusCode).toBe(200);
  f.advance(1);
  expect((await poll()).statusCode).toBe(410);
  expect((await app.inject({ method: 'PATCH', url: '/api/people/p001', headers: headers(idle), payload: { residence: 'Stale' } })).statusCode).toBe(410);
  const fresh = await discover(app, idle.cookie);
  expect(fresh.cookie).not.toBe(idle.cookie);
  expect(BigInt(fresh.state.epoch)).toBeGreaterThan(BigInt(idle.state.epoch));
  expect(fresh.state.activeId).toBe('scenario');
  expect((await readHenry(app, fresh)).residence).not.toBe('Idle session progress');
  expect((await readHenry(app, active)).residence).toBe('Active session progress');
});

it('keeps seeded actors as counterparties and limits synthetic accounts to the captured visitor dataset', async () => {
  const app = fixture().open(), visitor = await discover(app);
  const alternate = { ...headers(visitor), 'x-actor-id': 'a-admin' };
  const boot = (await app.inject({ url: '/api/bootstrap', headers: alternate })).json();
  expect(boot).toMatchObject({ publicDemo: true, feedbackAddress: 'feedback@example.test', actor: { personId: 'p001', label: 'Henry Otim', admin: false, subscriber: true } });
  expect(boot.demoAccounts.map((account: { id: string }) => account.id)).toEqual(['a-review']);
  expect((await app.inject({ url: '/api/people/p006', headers: alternate })).json()).toMatchObject({ identityHidden: true });
  expect((await app.inject({ method: 'POST', url: '/api/accounts', headers: alternate, payload: { personId: 'p007' } })).statusCode).toBe(403);
  expect((await app.inject({ method: 'PATCH', url: '/api/people/p002', headers: alternate, payload: { residence: 'Disallowed other account edit' } })).statusCode).toBe(403);

  const created = await app.inject({ method: 'POST', url: '/api/accounts', headers: headers(visitor),
    payload: { person: { displayName: 'Invented Visitor', birthYear: 1990 } } });
  expect(created.statusCode, created.body).toBe(201);
  const account = created.json();
  expect(account).toMatchObject({ label: 'Invented Visitor', admin: false, subscriber: false });
  const asNewAccount = { ...headers(visitor), 'x-actor-id': account.id };
  const asVisitor = await app.inject({ url: '/api/bootstrap', headers: asNewAccount });
  expect(asVisitor.json()).toMatchObject({ actor: { id: account.id }, henryPersonId: 'p001' });
  expect(asVisitor.json().demoAccounts.map((item: { id: string }) => item.id)).toEqual(['a-review', account.id]);
  expect((await app.inject({ method: 'PATCH', url: '/api/people/p001', headers: asNewAccount,
    payload: { residence: 'Another person’s record' } })).statusCode).toBe(403);
  const stewarded = await app.inject({ method: 'POST', url: '/api/people', headers: asNewAccount,
    payload: { displayName: 'Invented Relative', birthYear: 1980 } });
  expect(stewarded.statusCode, stewarded.body).toBe(201);
  const linked = await app.inject({ method: 'POST', url: '/api/accounts', headers: asNewAccount,
    payload: { personId: stewarded.json().id } });
  expect(linked.statusCode, linked.body).toBe(201);
  expect(linked.json().personId).toBe(stewarded.json().id);

  const other = await discover(app);
  expect((await app.inject({ url: '/api/bootstrap', headers: { ...headers(other), 'x-actor-id': account.id } })).statusCode).toBe(401);
  const reset = await app.inject({ method: 'POST', url: '/api/reset', headers: asNewAccount, payload: { confirmation: 'RESET' } });
  expect(reset.statusCode, reset.body).toBe(200);
  visitor.state = (await discover(app, visitor.cookie)).state;
  expect((await app.inject({ url: '/api/bootstrap', headers: { ...headers(visitor), 'x-actor-id': account.id } })).statusCode).toBe(401);
  expect((await readHenry(app, visitor)).displayName).toBe('Henry Otim');
});

it('drains an admitted write before switching and rejects an overlapping reset without blocking another visitor', async () => {
  const app = fixture().open();
  let admitted!: () => void, release!: () => void;
  const start = new Promise<void>(resolve => { admitted = resolve; });
  const finish = new Promise<void>(resolve => { release = resolve; });
  app.addHook('preHandler', async req => {
    if (req.headers['x-test-slow']) { admitted(); await finish; }
  });
  const a = await discover(app), b = await discover(app);
  const saving = app.inject({ method: 'PATCH', url: '/api/people/p001', headers: { ...headers(a), 'x-test-slow': '1' }, payload: { residence: 'Admitted in Scenario' } }).then(res => res);
  try {
    await start;
    expect((await app.inject({ method: 'POST', url: '/api/reset', headers: headers(a), payload: { confirmation: 'RESET' } })).statusCode).toBe(409);
    const switching = switchTo(app, a, 'population');
    await editResidence(app, b, 'Independent write');
    release();
    expect((await saving).statusCode).toBe(200);
    await switching;
    expect((await readHenry(app, a)).residence).not.toBe('Admitted in Scenario');
    await switchTo(app, a, 'scenario');
    expect((await readHenry(app, a)).residence).toBe('Admitted in Scenario');
    expect((await readHenry(app, b)).residence).toBe('Independent write');
  } finally { release(); await saving; }
}, 15000);

it('keeps an admitted operation alive across expiry without applying it to the fresh visit', async () => {
  const f = fixture(), app = f.open();
  let admitted!: () => void, release!: () => void;
  const start = new Promise<void>(resolve => { admitted = resolve; });
  const finish = new Promise<void>(resolve => { release = resolve; });
  app.addHook('preHandler', async req => {
    if (req.headers['x-test-held']) { admitted(); await finish; }
  });
  const previous = await discover(app);
  const saving = app.inject({ method: 'PATCH', url: '/api/people/p001', headers: { ...headers(previous), 'x-test-held': '1' }, payload: { residence: 'Before the deadline' } }).then(res => res);
  try {
    await start;
    f.advance(7 * day);
    const fresh = await discover(app, previous.cookie);
    expect(fresh.cookie).not.toBe(previous.cookie);
    release();
    const result = await saving;
    expect(result.statusCode, result.body).toBe(200);
    expect(result.json().residence).toBe('Before the deadline');
    expect((await readHenry(app, fresh)).residence).not.toBe('Before the deadline');
    expect((await app.inject({ url: '/api/registries?poll=1', headers: headers(previous) })).statusCode).toBe(410);
  } finally { release(); await saving; }
});
