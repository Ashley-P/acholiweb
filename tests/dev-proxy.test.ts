import { it, expect } from 'vitest';
import { createServer } from 'vite';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import config from '../vite.config';
import { createApp } from '../src/server/app';

it('accepts same-origin browser writes through the actual development proxy configuration', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'acholiweb-proxy-'));
  const app = createApp({ dbPath: join(directory, 'test.sqlite') });
  const target = await app.listen({ host: '127.0.0.1', port: 0 });
  const configured = config.server?.proxy?.['/api'];
  if (!configured) throw new Error('The documented development proxy is missing.');
  // Keep the checked-in proxy behavior; replace only the isolated upstream port.
  const proxy = typeof configured === 'string' ? target : { ...configured, target };
  const vite = await createServer({ configFile: false, server: { host: '127.0.0.1', port: 0, proxy: { '/api': proxy } }, logLevel: 'silent' });
  try {
    await vite.listen();
    const address = vite.httpServer!.address();
    if (!address || typeof address === 'string') throw new Error('Vite did not bind a local TCP port.');
    const origin = `http://127.0.0.1:${address.port}`;
    const response = await fetch(`${origin}/api/people`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'x-actor-id': 'a-review' }, body: JSON.stringify({ displayName: 'Development proxy fixture', birthYear: 1990 }) });
    expect(response.status).toBe(201);
    const person = await response.json() as { id: string };
    const read = await fetch(`${origin}/api/people/${person.id}`, { headers: { 'x-actor-id': 'a-review' } });
    expect(await read.json()).toMatchObject({ displayName: 'Development proxy fixture' });
  } finally {
    await vite.close();
    await app.close();
    rmSync(directory, { recursive: true, force: true });
  }
}, 15000);
