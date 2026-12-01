import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { basename, join, resolve, sep } from 'node:path';
import { createApp } from '../src/server/app.js';

mkdirSync('.scratch', { recursive: true });
const directory = process.env.ACHOLIWEB_BROWSER_DIRECTORY ? resolve(process.env.ACHOLIWEB_BROWSER_DIRECTORY) : mkdtempSync(resolve('.scratch/browser-'));
if (!directory.startsWith(resolve('.scratch') + sep) || !/^browser-[a-zA-Z0-9]{6}$/.test(basename(directory))) throw new Error('Unexpected browser fixture directory.');
let app: ReturnType<typeof createApp>;
const publicDemo = process.env.ACHOLIWEB_TEST_MODE === 'public';
let clockOffset = 0;
try { app = createApp({ publicDemo, now: () => Date.now() + clockOffset, registryDirectory: join(directory, 'registries'), clientDirectory: process.env.ACHOLIWEB_TEST_CLIENT }); }
catch (error) { rmSync(directory, { recursive: true, force: true }); throw error; }
if (publicDemo) app.post<{ Body: { days: number } }>('/__test/advance-clock', async (request, reply) => {
  const days = request.body?.days;
  if (!Number.isFinite(days) || days < 0 || days > 365) return reply.code(400).send({ error: 'Expected 0 to 365 days.' });
  clockOffset += Math.round(days * 86_400_000);
  return { ok: true };
});
// Playwright's Windows process kill does not reliably deliver POSIX signals.
// This route exists only in the isolated test launcher, never the application.
app.post('/__test/shutdown', async (_request, reply) => {
  await reply.send({ ok: true });
  setTimeout(() => { void close(); }, 20);
});
let closing: Promise<void> | undefined;
function close() {
  return closing ??= (async () => {
    await app.close();
    rmSync(directory, { recursive: true, force: true });
    if (process.connected) process.disconnect();
  })();
}
process.on('SIGINT', () => { void close(); });
process.on('SIGTERM', () => { void close(); });
process.on('disconnect', () => { void close(); });
process.on('message', message => { if ((message as { type?: string })?.type === 'shutdown') void close(); });
try {
  const origin = await app.listen({ host: '127.0.0.1', port: 0 });
  const ready = { type: 'ready', origin, directory };
  if (process.send) {
    if (process.connected) process.send(ready, error => { if (error) void close(); });
    else await close();
  }
  else console.log(JSON.stringify(ready));
} catch (error) { await close(); throw error; }
