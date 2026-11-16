import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export function npmCommand(args) {
  const npmCli = process.env.npm_execpath || [
    resolve(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'),
    resolve(dirname(process.execPath), '../lib/node_modules/npm/bin/npm-cli.js'),
  ].find(existsSync);
  if (!npmCli || !existsSync(npmCli)) throw new Error('Cannot locate npm. Run this tool through npm.');
  return [process.execPath, [npmCli, ...args]];
}
