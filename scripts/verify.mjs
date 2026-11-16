import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const [script = 'check', ...forwarded] = process.argv.slice(2);
const args = forwarded[0] === '--' ? forwarded.slice(1) : forwarded;
const allowed = ['check', 'typecheck', 'test', 'build', 'test:e2e'];

try {
  if (!allowed.includes(script)) throw new Error(`Choose a verification script: ${allowed.join(', ')}.`);
  const directory = resolve('.scratch/verification', `${new Date().toISOString().replaceAll(':', '-')}-${randomUUID()}`);
  mkdirSync(directory, { recursive: true });
  const logPath = resolve(directory, 'output.log');
  const summaryPath = resolve(directory, 'summary.json');
  const started = Date.now();
  const command = ['npm', 'run', script, ...(args.length ? ['--', ...args] : [])];
  const summary = { script, args, command, startedAt: new Date(started).toISOString(), status: 'running', exitCode: null, durationMs: null, logPath };
  writeFileSync(logPath, '');
  writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  let stdoutTail = '';
  let stderrTail = '';
  function record(text, stderr = false) {
    appendFileSync(logPath, text);
    if (stderr) stderrTail = (stderrTail + text).slice(-900);
    else stdoutTail = (stdoutTail + text).slice(-900);
  }
  const npmCli = process.env.npm_execpath || [
    resolve(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'),
    resolve(dirname(process.execPath), '../lib/node_modules/npm/bin/npm-cli.js'),
  ].find(existsSync);
  let launchError;
  let signal;
  let exitCode = 1;
  if (!npmCli || !existsSync(npmCli)) {
    launchError = 'Cannot locate npm. Run this tool through npm run verify.';
    record(launchError, true);
  } else {
    await new Promise(resolveExit => {
      // Invoke npm through Node rather than a shell or a Windows .cmd shim.
      const child = spawn(process.execPath, [npmCli, ...command.slice(1)], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', record);
      child.stderr.on('data', text => record(text, true));
      child.on('error', error => { launchError = error.message; record(`\nLaunch failed: ${launchError}\n`, true); });
      child.on('close', (code, terminatedBy) => { exitCode = code ?? 1; signal = terminatedBy; resolveExit(); });
    });
  }
  Object.assign(summary, {
    status: launchError ? 'launch-error' : exitCode === 0 ? 'passed' : 'failed',
    exitCode, signal, launchError, finishedAt: new Date().toISOString(), durationMs: Date.now() - started,
  });
  writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  console.log(`${JSON.stringify(command)}: ${summary.status} (exit ${exitCode}, ${summary.durationMs} ms)`);
  console.log(`Log: ${logPath}\nSummary: ${summaryPath}`);
  if (exitCode !== 0) console.error(`Failure excerpt (last 900 characters per stream):\n${stdoutTail}\n${stderrTail}`);
  process.exitCode = exitCode;
} catch (error) {
  console.error(`Verification failed: ${error.message}`);
  process.exitCode = 1;
}
