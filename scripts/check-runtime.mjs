import { readFileSync } from 'node:fs';

try {
  const expected = JSON.parse(readFileSync('package.json', 'utf8')).version;
  if (typeof expected !== 'string' || !expected) throw new Error('The project package.json has no version.');
  const origin = new URL(process.argv[2] || 'http://127.0.0.1:3001');
  if (origin.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) || origin.username || origin.password) {
    throw new Error('Choose a local HTTP server, for example http://127.0.0.1:3001.');
  }
  const health = new URL('/api/health', origin);
  let response;
  try {
    response = await fetch(health, { signal: AbortSignal.timeout(3000), redirect: 'error' });
  } catch {
    console.error(`Unreachable server: ${health}. Start it or check the address; no process was changed.`);
    process.exitCode = 1;
  }
  if (response) {
    let value;
    try { value = await response.json(); } catch { /* Report malformed health responses below. */ }
    if (!response.ok || typeof value?.version !== 'string' || !value.version.trim()) {
      console.error(`Invalid health response: ${health} (HTTP ${response.status}).`);
      process.exitCode = 1;
    } else if (value.version !== expected) {
      console.error(`Mismatched version: running ${value.version}, project ${expected}. Restart the backend to load the delivered version.`);
      process.exitCode = 1;
    } else {
      console.log(`Matching version: ${expected} at ${origin.origin}. This checks version agreement, not source or built-asset identity.`);
    }
  }
} catch (error) {
  console.error(`Runtime check failed: ${error.message}`);
  process.exitCode = 1;
}
