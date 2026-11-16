import { spawnSync } from 'node:child_process';

function git(args) {
  const result = spawnSync('git', args, { encoding: 'utf8', windowsHide: true });
  if (result.error) throw result.error;
  return result;
}
try {
  const current = git(['config', '--local', '--get', 'core.hooksPath']);
  if (current.status !== 0 && current.status !== 1) throw new Error(current.stderr || 'Cannot read the local hook configuration.');
  if (current.stdout.trim() && current.stdout.trim() !== '.githooks') throw new Error('A different local hooks path is configured; it was left unchanged.');
  const result = git(['config', '--local', 'core.hooksPath', '.githooks']);
  if (result.status !== 0) throw new Error(result.stderr || 'Cannot install the local hooks path.');
  console.log('Installed this repository’s .githooks path. No global configuration was changed.');
} catch (error) { console.error(error.message); process.exitCode = 1; }
