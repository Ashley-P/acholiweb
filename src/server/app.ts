import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_VERSION } from '../shared/contracts';
import { Registry } from './registry';
import { RegistryError } from './validation';
import { text } from './validation';

function search(value: unknown): string { return value === undefined ? '' : text(value, 'Search', 200); }
function availability(value: unknown): boolean {
  if (value === undefined || value === 'false') return false;
  if (value === 'true') return true;
  throw new RegistryError(400, 'Availability must be true or false.');
}

export function createApp(options: { dbPath?: string } = {}) {
  const app = Fastify({ logger: false, bodyLimit: 64 * 1024 });
  const registry = new Registry(options.dbPath ?? process.env.DB_PATH ?? resolve('data/acholiweb.sqlite'));
  app.addHook('onClose', async () => registry.close());
  app.addHook('onRequest', async (request, reply) => {
    if (!request.url.startsWith('/api/')) return;
    reply.header('Cache-Control', 'no-store');
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method) && request.headers.origin) {
      let matches = false;
      try {
        const origin = new URL(request.headers.origin);
        matches = origin.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) && origin.host === request.headers.host;
      } catch { /* Invalid origins receive the same safe rejection. */ }
      if (!matches) throw new RegistryError(403, 'Demo changes must originate from this local application.');
    }
  });
  app.setErrorHandler((error, _request, reply) => {
    const known = error as Error & { statusCode?: number };
    const status = error instanceof RegistryError ? error.statusCode : known.statusCode && known.statusCode < 500 ? known.statusCode : 500;
    reply.code(status).send({ error: status < 500 ? known.message : 'The local registry could not complete that action.' });
  });
  app.get('/api/health', async () => ({ version: APP_VERSION }));
  app.get('/api/bootstrap', async request => registry.bootstrap(registry.actor(request.headers['x-actor-id'] ?? 'a-review')));
  app.register(async routes => {
    routes.addHook('preHandler', async request => { registry.actor(request.headers['x-actor-id']); });
    const actor = (request: { headers: Record<string, unknown> }) => registry.actor(request.headers['x-actor-id']);
    routes.get<{ Querystring: { q?: string } }>('/people', async request => registry.people(actor(request), search(request.query.q)));
    routes.get<{ Params: { id: string } }>('/people/:id', async request => registry.person(actor(request), request.params.id));
    routes.post('/people', async (request, reply) => reply.code(201).send(registry.createPerson(actor(request), request.body)));
    routes.post<{ Params: { id: string } }>('/people/:id/relatives', async (request, reply) => reply.code(201).send(registry.createRelative(actor(request), request.params.id, request.body)));
    routes.patch<{ Params: { id: string } }>('/people/:id', async request => registry.updatePerson(actor(request), request.params.id, request.body));
    routes.post('/accounts', async (request, reply) => reply.code(201).send(registry.createAccount(actor(request), request.body)));
    routes.patch<{ Params: { id: string } }>('/accounts/:id/subscription', async request => registry.subscription(actor(request), request.params.id, request.body));
    routes.patch<{ Params: { id: string } }>('/people/:id/steward', async request => registry.steward(actor(request), request.params.id, request.body));
    routes.post('/relationships', async (request, reply) => reply.code(201).send(registry.addRelationship(actor(request), request.body)));
    routes.delete<{ Params: { id: string } }>('/relationships/:id', async request => registry.deleteRelationship(actor(request), request.params.id));
    routes.get<{ Params: { id: string } }>('/family/:id', async request => registry.family(actor(request), request.params.id));
    routes.get('/requests', async request => registry.requests(actor(request)));
    routes.get('/inbox', async request => registry.inbox(actor(request)));
    routes.get<{ Querystring: { personId?: string; businessId?: string } }>('/associations', async request => registry.consent.associations(actor(request), request.query.personId === undefined ? undefined : text(request.query.personId, 'Person', 100, true), request.query.businessId === undefined ? undefined : text(request.query.businessId, 'Business', 100, true)));
    routes.post('/associations', async (request, reply) => reply.code(201).send(registry.consent.associationProposal(actor(request), request.body)));
    routes.patch<{ Params: { id: string } }>('/associations/:id', async request => registry.consent.changeAssociation(actor(request), request.params.id, request.body));
    routes.post<{ Params: { id: string } }>('/associations/:id/role', async (request, reply) => reply.code(201).send(registry.consent.roleProposal(actor(request), request.params.id, request.body)));
    routes.post('/relationship-proposals', async (request, reply) => reply.code(201).send(registry.consent.familyProposal(actor(request), request.body)));
    routes.post<{ Params: { id: string } }>('/relationships/:id/end', async request => registry.consent.endRelationship(actor(request), request.params.id, request.body));
    routes.patch<{ Params: { id: string } }>('/proposals/:id', async request => registry.consent.decide(actor(request), request.params.id, request.body));
    routes.post('/request-bundles', async (request, reply) => reply.code(201).send(registry.createRequestBundle(actor(request), request.body)));
    routes.post('/grants', async (request, reply) => reply.code(201).send(registry.createGrants(actor(request), request.body)));
    routes.post('/grants/revoke', async request => registry.revokeGrants(actor(request), request.body));
    routes.post('/requests', async (request, reply) => reply.code(201).send(registry.createRequest(actor(request), request.body)));
    routes.patch<{ Params: { id: string } }>('/requests/:id', async request => registry.decideRequest(actor(request), request.params.id, request.body));
    routes.get<{ Querystring: { q?: string; available?: string } }>('/professionals', async request => registry.people(actor(request), search(request.query.q), true, availability(request.query.available)));
    routes.put<{ Params: { id: string } }>('/people/:id/professional', async request => registry.professional(actor(request), request.params.id, request.body));
    routes.get<{ Querystring: { q?: string; available?: string } }>('/businesses', async request => registry.businesses(actor(request), search(request.query.q), availability(request.query.available)));
    routes.post('/businesses', async (request, reply) => reply.code(201).send(registry.createBusiness(actor(request), request.body)));
    routes.patch<{ Params: { id: string } }>('/businesses/:id', async request => registry.updateBusiness(actor(request), request.params.id, request.body));
    routes.get('/insights', async request => registry.insights(actor(request)));
    routes.post('/reset', async request => registry.reset(actor(request), request.body));
  }, { prefix: '/api' });
  const dist = resolve('dist');
  if (existsSync(resolve(dist, 'index.html'))) {
    app.register(fastifyStatic, { root: dist, prefix: '/' });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/') || request.method !== 'GET' || /\.[a-z0-9]+(?:\?|$)/i.test(request.url)) return reply.code(404).send({ error: 'Route not found.' });
      return reply.sendFile('index.html');
    });
  } else app.setNotFoundHandler((_request, reply) => reply.code(404).send({ error: 'Route not found.' }));
  return app;
}
