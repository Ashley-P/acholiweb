import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { npmCommand } from './npm-command.mjs';

const [script = 'check', ...forwarded] = process.argv.slice(2);
const args = forwarded[0] === '--' ? forwarded.slice(1) : forwarded;
const allowed = ['check', 'typecheck', 'test', 'build', 'test:e2e'];

try {
  if (!allowed.includes(script)) throw new Error(`Choose a verification script: ${allowed.join(', ')}.`);
  const directory = resolve('.scratch/verification', `${new Date().toISOString().replaceAll(':', '-')}-${randomUUID()}`);
  mkdirSync(directory, { recursive: true });
  const logPath = resolve(directory, 'output.log');
  const summaryPath = resolve(directory, 'summary.json');
  const phasePath = resolve(directory, 'phases.json');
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
  let launchError;
  let signal;
  let exitCode = 1;
  let launch;
  try { launch = npmCommand(command.slice(1)); }
  catch (error) {
    launchError = error.message;
    record(launchError, true);
  }
  if (launch) {
    await new Promise(resolveExit => {
      // Invoke npm through Node rather than a shell or a Windows .cmd shim.
      const child = spawn(launch[0], launch[1], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ACHOLIWEB_PHASE_REPORT: phasePath } });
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
  if (existsSync(phasePath)) summary.phases = JSON.parse(readFileSync(phasePath, 'utf8'));
  writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  console.log(`${JSON.stringify(command)}: ${summary.status} (exit ${exitCode}, ${summary.durationMs} ms)`);
  console.log(`Log: ${logPath}\nSummary: ${summaryPath}`);
  if (summary.phases) console.log(summary.phases.map(phase => `${phase.script}: ${phase.status}${phase.durationMs === undefined ? '' : ` ${phase.durationMs}ms`}`).join(' | '));
  if (exitCode !== 0) console.error(`Failure excerpt (last 900 characters per stream):\n${stdoutTail}\n${stderrTail}`);
  process.exitCode = exitCode;
} catch (error) {
  console.error(`Verification failed: ${error.message}`);
  process.exitCode = 1;
}
