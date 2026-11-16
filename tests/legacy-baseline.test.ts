import { expect, it } from 'vitest';
import { httpFixture } from './helpers/http-fixture';

it('preserves the legacy 500-person fixture on reopen and restores its own complete baseline', async () => {
  const fixture = httpFixture('legacy');
  const headers = { 'x-actor-id': 'a-admin' };
  expect((await fixture.app.inject({ url: '/api/bootstrap' })).json().counts).toEqual({ people: 500, accounts: 101, businesses: 68 });
  expect((await fixture.app.inject({ method: 'PATCH', url: '/api/people/p001', headers, payload: { residence: 'Legacy edit survives' } })).statusCode).toBe(200);
  const reopened = await fixture.reopen();
  expect((await reopened.inject({ url: '/api/people/p001', headers })).json().residence).toBe('Legacy edit survives');
  expect((await reopened.inject({ method: 'POST', url: '/api/reset', headers, payload: { confirmation: 'RESET' } })).statusCode).toBe(200);
  expect((await reopened.inject({ url: '/api/bootstrap' })).json().counts.people).toBe(500);
  expect((await reopened.inject({ url: '/api/people/p001', headers })).json().residence).not.toBe('Legacy edit survives');
});
