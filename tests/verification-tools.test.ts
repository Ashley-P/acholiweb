import { afterEach, expect, it } from 'vitest';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer, type Server } from 'node:http';
import { once } from 'node:events';

const directories: string[] = [];
function fixture() {
  const directory = mkdtempSync(join(tmpdir(), 'acholiweb-tools-'));
  directories.push(directory);
  writeFileSync(join(directory, 'package.json'), JSON.stringify({ version: '0.2.0', scripts: { test: 'node fixture.cjs' } }));
  return directory;
}
function cli(script: string, args: string[], cwd: string, env = process.env) {
  return new Promise<{ code: number | null; output: string }>((resolveResult, reject) => {
    const child = spawn(process.execPath, [resolve('scripts', script), ...args], { cwd, env, windowsHide: true });
    let output = '';
    child.stdout.on('data', chunk => { output += chunk; });
    child.stderr.on('data', chunk => { output += chunk; });
    child.on('error', reject);
    child.on('close', code => resolveResult({ code, output }));
  });
}
async function listen(server: Server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Fixture did not listen.');
  return {
    url: `http://127.0.0.1:${address.port}`,
    async close() {
      server.closeAllConnections();
      await new Promise<void>((resolveClose, reject) => server.close(error => error ? reject(error) : resolveClose()));
    },
  };
}
afterEach(() => {
  for (const directory of directories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

it('keeps a failed focused command failed, captures full output and forwards its arguments', async () => {
  const cwd = fixture();
  writeFileSync(join(cwd, 'fixture.cjs'), `console.log('BEGIN ' + JSON.stringify(process.argv.slice(2))); console.log('x'.repeat(20000)); console.error('FAILURE_SENTINEL'); process.exitCode = 7;`);
  const result = await cli('verify.mjs', ['test', '--', 'a file.test.ts', '--reporter=verbose'], cwd);
  expect(result.code).toBe(7);
  expect(result.output).toContain('FAILURE_SENTINEL');
  expect(result.output.length).toBeLessThan(4000);
  const root = join(cwd, '.scratch/verification');
  const runs = readdirSync(root);
  expect(runs).toHaveLength(1);
  const summary = JSON.parse(readFileSync(join(root, runs[0], 'summary.json'), 'utf8'));
  expect(summary).toMatchObject({ status: 'failed', exitCode: 7, script: 'test', args: ['a file.test.ts', '--reporter=verbose'] });
  expect(summary.durationMs).toBeGreaterThanOrEqual(0);
  expect(readFileSync(summary.logPath, 'utf8')).toContain('x'.repeat(20000));
  expect(readFileSync(summary.logPath, 'utf8')).toContain('BEGIN ["a file.test.ts","--reporter=verbose"]');
  expect(readFileSync(summary.logPath, 'utf8')).toContain('FAILURE_SENTINEL');
}, 15000);

it('records successful commands without dumping their output', async () => {
  const cwd = fixture();
  writeFileSync(join(cwd, 'fixture.cjs'), `console.log('SUCCESS_SENTINEL');`);
  const result = await cli('verify.mjs', ['test'], cwd);
  expect(result.code).toBe(0);
  expect(result.output).toContain('passed');
  expect(result.output).not.toContain('SUCCESS_SENTINEL');
  const root = join(cwd, '.scratch/verification');
  const summary = JSON.parse(readFileSync(join(root, readdirSync(root)[0], 'summary.json'), 'utf8'));
  expect(summary).toMatchObject({ status: 'passed', exitCode: 0 });
  expect(readFileSync(summary.logPath, 'utf8')).toContain('SUCCESS_SENTINEL');
});

it('records missing npm tooling as a launch failure', async () => {
  const cwd = fixture();
  // Windows selects only one spelling of case-insensitive environment keys.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toLowerCase() !== 'npm_execpath'));
  const result = await cli('verify.mjs', ['test'], cwd, { ...env, npm_execpath: join(cwd, 'missing-npm.cjs') });
  expect(result.code).not.toBe(0);
  const root = join(cwd, '.scratch/verification');
  const summary = JSON.parse(readFileSync(join(root, readdirSync(root)[0], 'summary.json'), 'utf8'));
  expect(summary).toMatchObject({ status: 'launch-error', exitCode: 1 });
  expect(result.output).toContain('Cannot locate npm');
});

it('checks a matching running version through a read-only health request', async () => {
  const cwd = fixture();
  const requests: string[] = [];
  const server = createServer((request, response) => {
    requests.push(`${request.method} ${request.url}`);
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify({ version: '0.2.0' }));
  });
  const runtime = await listen(server);
  try {
    const result = await cli('check-runtime.mjs', [runtime.url], cwd);
    expect(result.code).toBe(0);
    expect(result.output).toContain('Matching version: 0.2.0');
    expect(requests).toEqual(['GET /api/health']);
  } finally {
    await runtime.close();
  }
});

it.each([
  { body: '{"version":"0.1.1"}', status: 200, expected: 'Mismatched version: running 0.1.1, project 0.2.0' },
  { body: '{}', status: 200, expected: 'Invalid health response' },
  { body: 'not JSON', status: 200, expected: 'Invalid health response' },
  { body: '{"version":"0.2.0"}', status: 503, expected: 'Invalid health response' },
])('rejects an unhealthy runtime: $expected ($body, HTTP $status)', async ({ body, status, expected }) => {
  const cwd = fixture();
  const server = createServer((_request, response) => { response.writeHead(status); response.end(body); });
  const runtime = await listen(server);
  try {
    const result = await cli('check-runtime.mjs', [runtime.url], cwd);
    expect(result.code).toBe(1);
    expect(result.output).toContain(expected);
  } finally {
    await runtime.close();
  }
});

it('reports an unreachable runtime without starting a server', async () => {
  const cwd = fixture();
  const runtime = await listen(createServer());
  await runtime.close();
  const result = await cli('check-runtime.mjs', [runtime.url], cwd);
  expect(result.code).toBe(1);
  expect(result.output).toContain('Unreachable server');
});
