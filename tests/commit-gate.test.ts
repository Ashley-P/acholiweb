import { afterEach, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';

const roots: string[] = [];
function run(cwd: string, command: string, args: string[]) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', windowsHide: true });
  if (result.error) throw result.error;
  return result;
}
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'acholiweb-hook-'));
  roots.push(root);
  for (const args of [['init', '--quiet'], ['config', 'user.name', 'Fixture'], ['config', 'user.email', 'fixture@example.test'], ['config', 'commit.gpgsign', 'false'], ['config', 'core.autocrlf', 'false']]) {
    expect(run(root, 'git', args).status).toBe(0);
  }
  mkdirSync(join(root, '.githooks')); mkdirSync(join(root, 'scripts'));
  for (const script of ['pre-commit.mjs', 'npm-command.mjs', 'install-hooks.mjs']) copyFileSync(resolve('scripts', script), join(root, 'scripts', script));
  copyFileSync(resolve('.githooks/pre-commit'), join(root, '.githooks/pre-commit'));
  chmodSync(join(root, '.githooks/pre-commit'), 0o755);
  writeFileSync(join(root, 'package.json'), JSON.stringify({ scripts: { typecheck: 'node types.cjs', test: 'node full-suite-must-not-run.cjs' } }));
  writeFileSync(join(root, 'types.cjs'), "const fs=require('node:fs');fs.appendFileSync('types-called','1');if(fs.existsSync('type-error'))process.exitCode=7;");
  return root;
}
afterEach(() => {
  for (const root of roots.splice(0)) {
    if (!resolve(root).startsWith(resolve(tmpdir()) + sep)) throw new Error('Unexpected hook fixture directory.');
    rmSync(root, { recursive: true, force: true });
  }
});

it('installs a local gate that passes valid commits, blocks type failures and checks staged whitespace first', () => {
  const root = fixture();
  expect(run(root, process.execPath, ['scripts/install-hooks.mjs']).status).toBe(0);
  expect(run(root, 'git', ['config', '--local', '--get', 'core.hooksPath']).stdout.trim()).toBe('.githooks');
  writeFileSync(join(root, 'note.txt'), 'Valid staged text\n');
  expect(run(root, 'git', ['add', 'note.txt']).status).toBe(0);
  const passed = run(root, 'git', ['commit', '-m', 'Valid fixture']);
  expect(passed.status, passed.stdout + passed.stderr).toBe(0);
  expect(readFileSync(join(root, 'types-called'), 'utf8')).toBe('1');
  const head = run(root, 'git', ['rev-parse', 'HEAD']).stdout;
  writeFileSync(join(root, 'type-error'), 'Working-tree type failure');
  writeFileSync(join(root, 'note.txt'), 'Another valid staged text\n');
  run(root, 'git', ['add', 'note.txt']);
  expect(run(root, 'git', ['commit', '-m', 'Must fail types']).status).not.toBe(0);
  expect(run(root, 'git', ['rev-parse', 'HEAD']).stdout).toBe(head);
  expect(readFileSync(join(root, 'types-called'), 'utf8')).toBe('11');
  rmSync(join(root, 'type-error'));
  writeFileSync(join(root, 'note.txt'), 'Trailing whitespace \n');
  run(root, 'git', ['add', 'note.txt']);
  expect(run(root, 'git', ['commit', '-m', 'Must fail whitespace']).status).not.toBe(0);
  expect(readFileSync(join(root, 'types-called'), 'utf8')).toBe('11');
}, 15000);

it('leaves an existing different local hooks path unchanged', () => {
  const root = fixture();
  run(root, 'git', ['config', '--local', 'core.hooksPath', 'other-hooks']);
  expect(run(root, process.execPath, ['scripts/install-hooks.mjs']).status).toBe(1);
  expect(run(root, 'git', ['config', '--local', '--get', 'core.hooksPath']).stdout.trim()).toBe('other-hooks');
});
