import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { seedDatabase } from './seed.js';
import { applyPublicBaseline } from './public-baseline.js';
import { isRegistryId, type RegistryId } from '../shared/registry-contracts.js';

export { PLACES } from './seed.js';

const migrations = [new URL('../../migrations/001-initial.sql', import.meta.url), new URL('../../migrations/002-consent-workflows.sql', import.meta.url), new URL('../../migrations/003-work-opportunities.sql', import.meta.url)];

export function transaction<T>(db: DatabaseSync, operation: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Opens persistent local state; seeding never overwrites an existing baseline. */
export function openDatabase(path: string, profile?: RegistryId, publicDemo = false): DatabaseSync {
  if (path.startsWith('\\\\') || path.startsWith('//')) throw new Error('Use a local filesystem path for the AcholiWeb database; network shares are unsupported.');
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 1000;');
    // Set EXCLUSIVE before the first database read or WAL access. One owning
    // connection avoids cross-process WAL writers on the bundled SQLite 3.51.2.
    if (path !== ':memory:') db.exec('PRAGMA locking_mode = EXCLUSIVE;');
    const schemaVersion = Number((db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version);
    if (schemaVersion > migrations.length) throw new Error(`Database schema ${schemaVersion} is newer than this application supports (${migrations.length}).`);
    if (profile) {
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all() as { name: string }[];
      if (tables.length) {
        const recorded = tables.some(table => table.name === 'meta')
          ? db.prepare("SELECT value FROM meta WHERE key='registry_profile'").get() as { value: string } | undefined
          : undefined;
        if (recorded?.value !== profile) throw new Error(`This file is not a recognised ${profile} registry. Existing data was not replaced.`);
      }
    }
    if (path !== ':memory:') {
      const journal = db.prepare('PRAGMA journal_mode = WAL').get() as { journal_mode: string };
      if (journal.journal_mode !== 'wal') throw new Error('AcholiWeb requires SQLite WAL support on a local filesystem. The database was not opened.');
    }
    db.exec('PRAGMA synchronous = FULL; PRAGMA busy_timeout = 5000;');
    for (let index = schemaVersion; index < migrations.length; index++) {
      transaction(db, () => {
        db.exec(readFileSync(migrations[index], 'utf8'));
        db.exec(`PRAGMA user_version = ${index + 1}`);
      });
    }
    const baseline = db.prepare("SELECT value FROM meta WHERE key = 'baseline_version'").get();
    if (!baseline) {
      const count = Number((db.prepare('SELECT count(*) AS count FROM people').get() as { count: number }).count);
      if (count !== 0) throw new Error('Existing records have no recognized baseline metadata. Refusing to replace them.');
      transaction(db, () => seed(db, profile, publicDemo));
    }
    return db;
  } catch (error) {
    db.close();
    if (error instanceof Error && /database.*(?:locked|busy)/i.test(error.message)) {
      throw new Error('The local database is already open or locked. Stop the other AcholiWeb backend before starting another.', { cause: error });
    }
    throw error;
  }
}

/** Restore every mutable table in one transaction, or leave existing state intact. */
export function resetDatabase(db: DatabaseSync, publicDemo = false, invalidateContext?: () => void): void {
  const profile = (db.prepare("SELECT value FROM meta WHERE key='registry_profile'").get() as { value: string } | undefined)?.value;
  if (profile !== undefined && !isRegistryId(profile)) throw new Error('The registry baseline is not recognised.');
  transaction(db, () => {
    // Deferred stewardship references permit the people/accounts cycle to be
    // replaced atomically without temporarily disabling foreign-key validation.
    db.exec('DELETE FROM adverts; DELETE FROM request_updates; DELETE FROM proposals; DELETE FROM associations; DELETE FROM grants; DELETE FROM requests; DELETE FROM businesses; DELETE FROM professions; DELETE FROM relationships; DELETE FROM accounts; DELETE FROM people; DELETE FROM meta;');
    seed(db, profile, publicDemo);
    invalidateContext?.();
  });
}

function seed(db: DatabaseSync, profile: RegistryId | undefined, publicDemo: boolean) {
  seedDatabase(db, profile);
  if (publicDemo) {
    if (!profile) throw new Error('A visitor copy requires a named synthetic baseline.');
    applyPublicBaseline(db, profile);
  }
}
