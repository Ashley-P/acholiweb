import Fastify, { type FastifyRequest } from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { APP_VERSION } from '../shared/contracts';
import { Registry } from './registry';
import { RegistryManager } from './registry-manager';
import { VisitorStore } from './visitor-store';
import { feedbackPath, registerFeedback, type FeedbackSettings } from './feedback';
import { PUBLIC_ACTOR_ID } from './public-baseline';
import { RegistryError } from './validation';
import { text, object, keys } from './validation';
import type { RegistryId } from '../shared/registry-contracts';

function search(value: unknown): string { return value === undefined ? '' : text(value, 'Search', 200); }
function availability(value: unknown): boolean {
  if (value === undefined || value === 'false') return false;
  if (value === 'true') return true;
  throw new RegistryError(400, 'Availability must be true or false.');
}

export function createApp(options: { dbPath?: string; seedProfile?: RegistryId; registryDirectory?: string; clientDirectory?: string; publicDemo?: boolean; now?: () => number; feedback?: FeedbackSettings } = {}) {
  const app = Fastify({ logger: false, bodyLimit: 64 * 1024 });
  const publicDemo = !options.dbPath && (options.publicDemo ?? true);
  const directory = options.registryDirectory ?? process.env.REGISTRY_DATA_DIR ?? resolve('data/registries');
  const fixture = options.dbPath ? new Registry(options.dbPath, options.seedProfile) : undefined;
  const operator = !fixture && !publicDemo ? new RegistryManager(directory) : undefined;
  const visitors = publicDemo ? new VisitorStore(directory, options.now) : undefined;
  const visitorRequests = new WeakMap<FastifyRequest, ReturnType<VisitorStore['acquire']>>();
  const managerFor = (request: FastifyRequest) => visitorRequests.get(request)?.manager ?? operator;
  const actorId = (request: FastifyRequest) => request.headers['x-actor-id'];
  const contexts = new WeakMap<FastifyRequest, { registry: Registry; context?: { id: RegistryId; epoch: string; label: string }; release: () => void }>();
  const finished = new WeakSet<FastifyRequest>();
  const registry = (request: FastifyRequest) => contexts.get(request)!.registry;
  const actor = (request: FastifyRequest, fallback?: string) => publicDemo
    ? registry(request).publicActor(actorId(request))
    : registry(request).actor(actorId(request) ?? fallback);
  const release = (request: FastifyRequest) => {
    contexts.get(request)?.release();
    visitorRequests.get(request)?.release();
  };
  app.addHook('onClose', async () => { fixture?.close(); operator?.close(); visitors?.close(); });
  app.addHook('onResponse', async request => release(request));
  app.addHook('onError', async request => release(request));
  app.addHook('onRoute', route => {
    if (!route.url.startsWith('/api/')) return;
    const handler = route.handler;
    route.handler = async function (request, reply) {
      try { return await handler.call(this, request, reply); }
      finally {
        finished.add(request);
        // A client may disconnect after submitting a valid body. Do not release
        // its lease until the operation ends, but do not wait for a lost reply.
        if (reply.raw.destroyed) release(request);
      }
    };
  });
  app.addHook('onRequest', async (request, reply) => {
    if (!request.url.startsWith('/api/')) return;
    reply.header('Cache-Control', 'no-store');
    const feedback = request.method === 'POST' && request.url.split('?')[0] === feedbackPath;
    const originHeader = request.headers.origin;
    if (feedback && originHeader && originHeader === options.feedback?.origin) return;
    if (feedback && !originHeader) throw new RegistryError(403, 'Feedback must originate from this site.');
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method) && originHeader) {
      let matches = false;
      try {
        const origin = new URL(originHeader);
        matches = origin.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) && origin.host === request.headers.host;
      } catch { /* Invalid origins receive the same safe rejection. */ }
      if (!matches) throw new RegistryError(403, 'Demo changes must originate from this local application.');
    }
  });
  app.addHook('onRequest', async (request, reply) => {
    const path = request.url.split('?')[0];
    if (!path.startsWith('/api/') || path === '/api/health' || path === feedbackPath) return;
    const discovery = path === '/api/registries' && request.method === 'GET';
    if (visitors) {
      const passive = discovery && (request.query as { poll?: string }).poll === '1';
      const visitor = visitors.acquire(request.headers.cookie, discovery, passive);
      visitorRequests.set(request, visitor);
      if (visitor.setCookie) reply.header('Set-Cookie', visitor.setCookie);
    }
    const write = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method);
    // Admission begins when the request arrives, including a slow body upload.
    // An incomplete aborted upload can never reach its handler; a complete body
    // may still be executing and must keep its lease until that operation ends.
    const releaseIncompleteUpload = () => { if (!request.raw.complete) release(request); };
    request.raw.once('aborted', releaseIncompleteUpload);
    reply.raw.once('close', () => {
      if (finished.has(request)) release(request);
      else releaseIncompleteUpload();
    });
    if (discovery || path === '/api/registries/select') return;
    const manager = managerFor(request);
    const captured = manager ? manager.capture(request.headers['x-registry-id'], request.headers['x-registry-epoch'], write, path === '/api/bootstrap', publicDemo && path === '/api/reset' && write) : { registry: fixture!, release: () => undefined, context: undefined };
    contexts.set(request, captured);
    if (captured.context) reply.header('x-registry-id', captured.context.id).header('x-registry-epoch', captured.context.epoch);
  });
  app.setErrorHandler((error, _request, reply) => {
    const known = error as Error & { statusCode?: number };
    const status = error instanceof RegistryError ? error.statusCode : known.statusCode && known.statusCode < 500 ? known.statusCode : 500;
    reply.code(status).send({ error: status < 500 ? known.message : 'The local registry could not complete that action.' });
  });
  registerFeedback(app, options.feedback);
  app.get('/api/health', async () => ({ version: APP_VERSION }));
  app.get('/api/bootstrap', async request => ({ ...registry(request).bootstrap(actor(request, PUBLIC_ACTOR_ID)), publicDemo, feedbackEnabled: Boolean(options.feedback), ...(contexts.get(request)?.context ? { registry: contexts.get(request)!.context } : {}) }));
  if (!fixture) {
    app.get<{ Querystring: { poll?: string } }>('/api/registries', async (request, reply) => {
      const selection = managerFor(request)!.state();
      if (!visitors) return selection;
      const visit = visitors.countVisits(request.headers.cookie, request.method !== 'GET' || request.query.poll === '1');
      if (visit.setCookie) reply.header('Set-Cookie', visit.setCookie);
      return { ...selection, visitCount: visit.count };
    });
    app.post('/api/registries/select', async request => {
      const body = object(request.body); keys(body, ['id']);
      return managerFor(request)!.select(body.id, actorId(request), request.headers['x-registry-id'], request.headers['x-registry-epoch']);
    });
  }
  app.register(async routes => {
    routes.addHook('preHandler', async request => { actor(request); });
    routes.get<{ Querystring: { q?: string } }>('/people', async request => registry(request).people(actor(request), search(request.query.q)));
    routes.get<{ Params: { id: string } }>('/people/:id', async request => registry(request).person(actor(request), request.params.id));
    routes.get<{ Params: { id: string } }>('/people/:id/connection', async request => registry(request).connectionToHenry(actor(request), request.params.id));
    routes.post('/people', async (request, reply) => reply.code(201).send(registry(request).createPerson(actor(request), request.body)));
    routes.post<{ Params: { id: string } }>('/people/:id/relatives', async (request, reply) => reply.code(201).send(registry(request).createRelative(actor(request), request.params.id, request.body)));
    routes.patch<{ Params: { id: string } }>('/people/:id', async request => registry(request).updatePerson(actor(request), request.params.id, request.body));
    routes.post('/accounts', async (request, reply) => reply.code(201).send(registry(request).createAccount(actor(request), request.body)));
    routes.patch<{ Params: { id: string } }>('/accounts/:id/subscription', async request => registry(request).subscription(actor(request), request.params.id, request.body));
    routes.patch<{ Params: { id: string } }>('/people/:id/steward', async request => registry(request).steward(actor(request), request.params.id, request.body));
    routes.post('/relationships', async (request, reply) => reply.code(201).send(registry(request).addRelationship(actor(request), request.body)));
    routes.delete<{ Params: { id: string } }>('/relationships/:id', async request => registry(request).deleteRelationship(actor(request), request.params.id));
    routes.get<{ Params: { id: string } }>('/family/:id', async request => registry(request).family(actor(request), request.params.id));
    routes.get('/requests', async request => registry(request).requests(actor(request)));
    routes.get('/inbox', async request => registry(request).inbox(actor(request)));
    routes.get<{ Querystring: { personId?: string; businessId?: string } }>('/associations', async request => registry(request).consent.associations(actor(request), request.query.personId === undefined ? undefined : text(request.query.personId, 'Person', 100, true), request.query.businessId === undefined ? undefined : text(request.query.businessId, 'Business', 100, true)));
    routes.post('/associations', async (request, reply) => reply.code(201).send(registry(request).consent.associationProposal(actor(request), request.body)));
    routes.patch<{ Params: { id: string } }>('/associations/:id', async request => registry(request).consent.changeAssociation(actor(request), request.params.id, request.body));
    routes.post<{ Params: { id: string } }>('/associations/:id/role', async (request, reply) => reply.code(201).send(registry(request).consent.roleProposal(actor(request), request.params.id, request.body)));
    routes.post('/relationship-proposals', async (request, reply) => reply.code(201).send(registry(request).consent.familyProposal(actor(request), request.body)));
    routes.post<{ Params: { id: string } }>('/relationships/:id/end', async request => registry(request).consent.endRelationship(actor(request), request.params.id, request.body));
    routes.patch<{ Params: { id: string } }>('/proposals/:id', async request => registry(request).consent.decide(actor(request), request.params.id, request.body));
    routes.post('/request-bundles', async (request, reply) => reply.code(201).send(registry(request).createRequestBundle(actor(request), request.body)));
    routes.post('/grants', async (request, reply) => reply.code(201).send(registry(request).createGrants(actor(request), request.body)));
    routes.post('/grants/revoke', async request => registry(request).revokeGrants(actor(request), request.body));
    routes.post('/requests', async (request, reply) => reply.code(201).send(registry(request).createRequest(actor(request), request.body)));
    routes.patch<{ Params: { id: string } }>('/requests/:id', async request => registry(request).decideRequest(actor(request), request.params.id, request.body));
    routes.get<{ Querystring: { q?: string; available?: string; looking?: string; district?: string } }>('/professionals', async request => registry(request).work.professionals(actor(request), search(request.query.q), availability(request.query.available), availability(request.query.looking), search(request.query.district)));
    routes.get('/work-profile', async request => registry(request).work.ownProfile(actor(request)));
    routes.put('/work-profile', async request => registry(request).work.saveProfile(actor(request), request.body));
    routes.get('/work-counts', async request => registry(request).work.counts(actor(request)));
    routes.get('/adverts', async request => registry(request).work.adverts(actor(request)));
    routes.get<{ Params: { id: string } }>('/adverts/:id', async request => registry(request).work.advert(actor(request), request.params.id));
    routes.post('/adverts', async (request, reply) => reply.code(201).send(registry(request).work.createAdvert(actor(request), request.body)));
    routes.post<{ Params: { id: string } }>('/adverts/:id/close', async request => registry(request).work.closeAdvert(actor(request), request.params.id));
    routes.put<{ Params: { id: string } }>('/people/:id/professional', async request => registry(request).professional(actor(request), request.params.id, request.body));
    routes.get<{ Querystring: { q?: string; available?: string } }>('/businesses', async request => registry(request).businesses(actor(request), search(request.query.q), availability(request.query.available)));
    routes.post('/businesses', async (request, reply) => reply.code(201).send(registry(request).createBusiness(actor(request), request.body)));
    routes.patch<{ Params: { id: string } }>('/businesses/:id', async request => registry(request).updateBusiness(actor(request), request.params.id, request.body));
    routes.get('/insights', async request => registry(request).insights(actor(request)));
    routes.get('/visualisations', async request => registry(request).visualisations(actor(request)));
    routes.post('/reset', async request => registry(request).reset(publicDemo ? registry(request).actor(PUBLIC_ACTOR_ID) : actor(request), request.body,
      publicDemo ? () => managerFor(request)!.invalidateAfterReset() : undefined));
  }, { prefix: '/api' });
  const dist = resolve(options.clientDirectory ?? 'dist');
  if (existsSync(resolve(dist, 'index.html'))) {
    app.register(fastifyStatic, { root: dist, prefix: '/' });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/') || request.method !== 'GET' || /\.[a-z0-9]+(?:\?|$)/i.test(request.url)) return reply.code(404).send({ error: 'Route not found.' });
      return reply.sendFile('index.html');
    });
  } else app.setNotFoundHandler((_request, reply) => reply.code(404).send({ error: 'Route not found.' }));
  return app;
}
