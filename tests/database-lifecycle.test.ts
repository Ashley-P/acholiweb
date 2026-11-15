import { it, expect } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { createApp } from '../src/server/app';

it('allows one backend per database and preserves edits when that backend closes and reopens', async () => {
  const temporaryRoot = resolve(tmpdir());
  const directory = mkdtempSync(join(temporaryRoot, 'acholiweb-lifecycle-'));
  const dbPath = join(directory, 'test.sqlite');
  const apps = new Set<ReturnType<typeof createApp>>();
  const open = () => { const app = createApp({ dbPath }); apps.add(app); return app; };
  try {
    const first = open();
    const changed = await first.inject({ method: 'PATCH', url: '/api/people/p001', headers: { 'x-actor-id': 'a-review' }, payload: { residence: 'Lifecycle persistence fixture' } });
    expect(changed.statusCode).toBe(200);
    expect(open).toThrow(/already open.*stop the other AcholiWeb backend/i);
    const stillServing = await first.inject({ url: '/api/people/p001', headers: { 'x-actor-id': 'a-review' } });
    expect(stillServing.statusCode).toBe(200);
    expect(stillServing.json().residence).toBe('Lifecycle persistence fixture');
    await first.close();
    apps.delete(first);
    const reopened = open();
    const persisted = await reopened.inject({ url: '/api/people/p001', headers: { 'x-actor-id': 'a-review' } });
    expect(persisted.statusCode).toBe(200);
    expect(persisted.json().residence).toBe('Lifecycle persistence fixture');
  } finally {
    await Promise.all([...apps].map(app => app.close()));
    if (!resolve(directory).startsWith(temporaryRoot + sep)) throw new Error('Unexpected lifecycle fixture directory');
    rmSync(directory, { recursive: true, force: true });
  }
});
