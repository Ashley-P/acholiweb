import { existsSync, readFileSync } from 'node:fs';
import { basename, resolve, sep } from 'node:path';

export default async function teardown() {
  const state = JSON.parse(readFileSync(resolve('.scratch/browser-server-state.json'), 'utf8')) as { directory: string };
  const directory = resolve(state.directory);
  if (!directory.startsWith(resolve('.scratch') + sep) || !/^browser-[a-zA-Z0-9]{6}$/.test(basename(directory))) {
    throw new Error('Unexpected browser fixture directory.');
  }
  const response = await fetch('http://127.0.0.1:4173/__test/shutdown', { method: 'POST', signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error('The isolated browser server did not accept graceful shutdown.');
  // A blocked event loop is not proof that the app stopped. Observe its completed
  // cleanup instead, allowing FULL-sync checkpointing on slower local storage.
  for (let attempt = 0; attempt < 300; attempt++) {
    if (!existsSync(directory)) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('The isolated browser server did not finish database cleanup.');
}
