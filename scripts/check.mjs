import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { npmCommand } from './npm-command.mjs';

const phases = ['typecheck', 'test', 'build:client', 'test:e2e'].map(script => ({ script, status: 'pending' }));
const report = resolve(process.env.ACHOLIWEB_PHASE_REPORT || '.scratch/check-phases.json');
mkdirSync(dirname(report), { recursive: true });
const save = () => writeFileSync(report, JSON.stringify(phases, null, 2));
save();
for (const phase of phases) {
  const started = Date.now();
  Object.assign(phase, { status: 'running', startedAt: new Date(started).toISOString() });
  save();
  let exitCode = 1;
  try {
    const [command, args] = npmCommand(['run', phase.script]);
    exitCode = await new Promise((done, reject) => {
      const child = spawn(command, args, { windowsHide: true, stdio: 'inherit' });
      child.once('error', reject);
      child.once('close', (code, signal) => { phase.signal = signal; done(code ?? 1); });
    });
  } catch (error) { console.error(error.message); phase.error = error.message; }
  Object.assign(phase, { status: exitCode === 0 ? 'passed' : 'failed', exitCode, durationMs: Date.now() - started, finishedAt: new Date().toISOString() });
  console.log(`Phase ${phase.script}: ${phase.status} (${phase.durationMs} ms)`);
  if (exitCode !== 0) {
    for (const remaining of phases) if (remaining.status === 'pending') remaining.status = 'skipped';
    process.exitCode = exitCode;
    save();
    break;
  }
  save();
}
