import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'vite';

// All workers inherit this build. Concurrent runs and local builds own separate directories.
export default async function setup() {
  await mkdir('.scratch', { recursive: true });
  const directory = await mkdtemp(resolve('.scratch/browser-client-'));
  const cleanup = () => rm(directory, { recursive: true, force: true });
  try {
    await build({ build: { outDir: directory } });
    process.env.ACHOLIWEB_TEST_CLIENT = directory;
    return cleanup;
  } catch (error) {
    await cleanup();
    throw error;
  }
}
