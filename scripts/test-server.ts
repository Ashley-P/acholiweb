import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createApp } from '../src/server/app.js';

mkdirSync('.scratch', { recursive: true });
const directory = mkdtempSync(resolve('.scratch/browser-'));
const stateFile = resolve('.scratch/browser-server-state.json');
writeFileSync(stateFile, JSON.stringify({ directory }));
const app = await createApp({ registryDirectory: join(directory, 'registries') });
// Playwright's Windows process kill does not reliably deliver POSIX signals.
// This route exists only in the isolated test launcher, never the application.
app.post('/__test/shutdown', async (_request, reply) => {
  await reply.send({ ok: true });
  setTimeout(() => { void close(); }, 20);
});
await app.listen({ host: '127.0.0.1', port: 4173 });
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  await app.close();
  rmSync(directory, { recursive: true, force: true });
  rmSync(stateFile, { force: true });
}
process.on('SIGINT', () => { void close(); });
process.on('SIGTERM', () => { void close(); });
