import { afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { createApp } from '../../src/server/app';

type Profile = 'scenario' | 'population' | 'legacy';
const fixtures: { app: ReturnType<typeof createApp>; directory: string }[] = [];

afterEach(async () => {
  for (const fixture of fixtures.splice(0)) {
    await fixture.app.close();
    if (!resolve(fixture.directory).startsWith(resolve(tmpdir()) + sep)) throw new Error('Unexpected HTTP fixture directory.');
    rmSync(fixture.directory, { recursive: true, force: true });
  }
});

/** File-backed, isolated and compact unless a test explicitly needs another seed. */
export function httpFixture(profile: Profile = 'scenario') {
  const directory = mkdtempSync(join(tmpdir(), 'acholiweb-http-'));
  const dbPath = join(directory, 'test.sqlite');
  const open = () => createApp({ dbPath, seedProfile: profile === 'legacy' ? undefined : profile });
  let app: ReturnType<typeof createApp>;
  try { app = open(); }
  catch (error) { rmSync(directory, { recursive: true, force: true }); throw error; }
  const owned = { app, directory };
  fixtures.push(owned);
  return {
    get app() { return owned.app; }, directory, dbPath,
    async reopen() {
      await owned.app.close();
      owned.app = open();
      return owned.app;
    },
  };
}
