import { fork } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { basename, resolve, sep } from 'node:path';

export async function startBrowserServer({ startupTimeoutMs = 30000, clientDirectory = process.env.ACHOLIWEB_TEST_CLIENT, publicDemo = false, feedbackAddress = '' } = {}) {
  mkdirSync('.scratch', { recursive: true });
  const directory = mkdtempSync(resolve('.scratch/browser-'));
  const remove = () => {
    if (!directory.startsWith(resolve('.scratch') + sep) || !/^browser-[a-zA-Z0-9]{6}$/.test(basename(directory))) throw new Error('Unexpected browser fixture directory.');
    rmSync(directory, { recursive: true, force: true });
  };
  let child;
  try {
    child = fork(resolve('scripts/test-server.ts'), [], {
      execArgv: ['--import', 'tsx'], silent: true, windowsHide: true,
      env: { ...process.env, ACHOLIWEB_TEST_MODE: publicDemo ? 'public' : 'operator', DEMO_FEEDBACK_ADDRESS: feedbackAddress, ACHOLIWEB_BROWSER_DIRECTORY: directory, ACHOLIWEB_TEST_CLIENT: clientDirectory },
    });
  } catch (error) { remove(); throw error; }
  let output = '';
  child.stdout!.on('data', chunk => { output = (output + chunk).slice(-2500); });
  child.stderr!.on('data', chunk => { output = (output + chunk).slice(-2500); });
  // Failed spawn has close without exit; explicit IPC disconnect on Windows can
  // have exit without close. Both mean the child no longer owns database handles.
  const closed = new Promise<number | null>(done => {
    child.once('exit', code => done(code));
    child.once('close', code => done(code));
  });
  let ready: { origin: string; directory: string };
  try {
    ready = await new Promise((done, reject) => {
      const timer = setTimeout(() => reject(new Error(`Browser server startup timed out. ${output}`)), startupTimeoutMs);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('close', code => { clearTimeout(timer); reject(new Error(`Browser server exited (${code}). ${output}`)); });
      child.on('message', message => {
        const value = message as { type?: string; origin: string; directory: string };
        if (value.type === 'ready') { clearTimeout(timer); done(value); }
      });
    });
    if (resolve(ready.directory) !== directory) throw new Error('Unexpected browser fixture directory.');
    const origin = new URL(ready.origin);
    if (origin.protocol !== 'http:' || origin.hostname !== '127.0.0.1') throw new Error('Unexpected browser fixture address.');
  } catch (error) {
    if (child.pid && child.connected) child.disconnect();
    const fallback = setTimeout(() => child.kill(), 2000);
    await closed;
    clearTimeout(fallback);
    remove();
    throw new Error(`${(error as Error).message}\nFixture directory: ${directory}`, { cause: error });
  }
  return {
    ...ready,
    async stop() {
      if (child.connected) child.send({ type: 'shutdown' });
      const fallback = setTimeout(() => child.kill(), 30000);
      const code = await closed;
      clearTimeout(fallback);
      const leftover = existsSync(directory);
      remove();
      if (code !== 0 || leftover) throw new Error(`Browser server did not cleanly close its isolated registry. ${output}`);
    },
  };
}
