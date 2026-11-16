import { expect, it } from 'vitest';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { startBrowserServer } from './helpers/browser-server';
import { spawn } from 'node:child_process';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

async function startupFailure(mode: 'missing' | 'timeout' | 'lost-ready') {
  const directory = mkdtempSync(join(tmpdir(), 'acholiweb-ready-'));
  const marker = join(directory, 'ready-produced');
  const preload = join(directory, 'drop-ready.cjs');
  // Drop the real launcher's readiness at the IPC boundary after it has opened
  // SQLite and listened. Its shutdown/disconnect behavior remains real.
  writeFileSync(preload, `const fs=require('node:fs');const send=process.send;process.send=function(message,...args){if(message?.type==='ready'){fs.writeFileSync(${JSON.stringify(marker)},'ready');return true;}return send?.call(this,message,...args);};`);
  const source = `
    import { startBrowserServer } from ${JSON.stringify(pathToFileURL(resolve('tests/helpers/browser-server.ts')).href)};
    const watchdog = setTimeout(() => { console.log('Startup never settled'); process.exit(2); }, 3000);
    ${mode === 'missing' ? "process.execPath = 'Z:/acholiweb-nonexistent-node.exe';" : ''}
    ${mode === 'lost-ready' ? `process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, '--import', ${JSON.stringify(pathToFileURL(preload).href)}].filter(Boolean).join(' ');` : ''}
    try {
      const server = await startBrowserServer(${mode === 'timeout' ? '{ startupTimeoutMs: 1 }' : mode === 'lost-ready' ? '{ startupTimeoutMs: 1500 }' : ''});
      await server.stop(); process.exitCode = 1;
    } catch (error) { console.log(JSON.stringify({ message: error.message })); }
    finally { clearTimeout(watchdog); }
  `;
  try { return await new Promise<{ code: number | null; output: string; readyProduced: boolean }>((done, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', source], { windowsHide: true });
    let output = '';
    child.stdout.on('data', value => { output += value; });
    child.stderr.on('data', value => { output += value; });
    child.once('error', reject);
    child.once('close', code => done({ code, output, readyProduced: existsSync(marker) }));
  }); } finally {
    if (!resolve(directory).startsWith(resolve(tmpdir()) + sep)) throw new Error('Unexpected readiness fixture directory.');
    rmSync(directory, { recursive: true, force: true });
  }
}

it.each(['missing', 'timeout', 'lost-ready'] as const)('settles %s startup failures and removes the reported fixture directory', async mode => {
  const result = await startupFailure(mode);
  expect(result.code, result.output).toBe(0);
  const { message } = JSON.parse(result.output.trim());
  expect(message).toContain(mode === 'missing' ? 'ENOENT' : 'startup timed out');
  const directory = message.split('\nFixture directory: ')[1];
  expect(directory).toBeTruthy();
  expect(existsSync(directory)).toBe(false);
  if (mode === 'lost-ready') expect(result.readyProduced).toBe(true);
}, 10000);

it('keeps two worker servers independent and gracefully removes both registry directories', async () => {
  const first = await startBrowserServer();
  let second: Awaited<ReturnType<typeof startBrowserServer>> | undefined;
  try {
    second = await startBrowserServer();
    expect(second.origin).not.toBe(first.origin);
    expect(second.directory).not.toBe(first.directory);
    const context = async (origin: string) => (await fetch(`${origin}/api/registries`)).json() as Promise<{activeId: string;epoch: string}>;
    const a = await context(first.origin), b = await context(second.origin);
    const headers = (state: typeof a) => ({ 'content-type': 'application/json', 'x-actor-id': 'a-review', 'x-registry-id': state.activeId, 'x-registry-epoch': state.epoch });
    expect((await fetch(`${first.origin}/api/people/p001`, { method: 'PATCH', headers: headers(a), body: JSON.stringify({ displayName: 'Only first worker' }) })).status).toBe(200);
    expect((await fetch(`${second.origin}/api/people/p001`, { headers: headers(b) })).status).toBe(200);
    expect((await (await fetch(`${second.origin}/api/people/p001`, { headers: headers(b) })).json()).displayName).toBe('Henry Otim');
    expect((await fetch(`${second.origin}/api/registries/select`, { method: 'POST', headers: headers(b), body: JSON.stringify({ id: 'population' }) })).status).toBe(200);
    expect((await context(first.origin)).activeId).toBe('scenario');
    const visible = await (await fetch(`${first.origin}/api/people/p001`, { headers: headers(a) })).json();
    expect(visible.displayName).toBe('Only first worker');
  } finally {
    await Promise.all([first.stop(), second?.stop()]);
  }
  expect(existsSync(first.directory)).toBe(false);
  expect(existsSync(second!.directory)).toBe(false);
}, 30000);

it('continues serving the selected client while another client bundle is rebuilt', async () => {
  const firstBuild = mkdtempSync(join(tmpdir(), 'acholiweb-client-'));
  const nextBuild = mkdtempSync(join(tmpdir(), 'acholiweb-client-'));
  let first: Awaited<ReturnType<typeof startBrowserServer>> | undefined;
  let second: typeof first;
  try {
    writeFileSync(join(firstBuild, 'index.html'), '<script src="/first.js"></script>');
    writeFileSync(join(firstBuild, 'first.js'), 'document.title = "first"');
    first = await startBrowserServer({ clientDirectory: firstBuild });
    const index = await (await fetch(first.origin)).text();
    expect(index).toContain('/first.js');

    writeFileSync(join(nextBuild, 'index.html'), '<script src="/second.js"></script>');
    second = await startBrowserServer({ clientDirectory: nextBuild });
    expect(await (await fetch(second.origin)).text()).toContain('/second.js');
    expect(await (await fetch(first.origin + '/first.js')).text()).toBe('document.title = "first"');
    expect((await fetch(second.origin + '/first.js')).status).toBe(404);
  } finally {
    try { await Promise.all([first?.stop(), second?.stop()]); }
    finally {
      rmSync(firstBuild, { recursive: true, force: true });
      rmSync(nextBuild, { recursive: true, force: true });
    }
  }
}, 30000);
