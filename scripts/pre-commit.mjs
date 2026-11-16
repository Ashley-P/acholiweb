import { spawnSync } from 'node:child_process';
import { npmCommand } from './npm-command.mjs';

const staged = spawnSync('git', ['diff', '--cached', '--check'], { windowsHide: true, stdio: 'inherit' });
if (staged.status !== 0) process.exitCode = staged.status ?? 1;
else {
  console.log('Pre-commit: checking working-tree types. Full tests remain an explicit finishing check.');
  try {
    const [command, args] = npmCommand(['run', 'typecheck']);
    const result = spawnSync(command, args, { windowsHide: true, stdio: 'inherit' });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
