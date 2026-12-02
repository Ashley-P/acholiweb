import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { RegistryManager } from './registry-manager';
import { fail } from './validation';
import { transaction } from './database';

const week = 7 * 24 * 60 * 60 * 1000;
const idleClose = 5 * 60 * 1000;
const cookieName = 'acholi_demo';
const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const migrations = ['001-visitors.sql', '002-visit-counter.sql'];
interface Entry { manager: RegistryManager; leases: number; lastUse: number }

/** Only server-minted IDs in this separate catalogue can own visitor directories. */
export class VisitorStore {
  private readonly directory: string;
  private readonly db: DatabaseSync;
  private readonly visitCookie: string;
  private readonly open = new Map<string, Entry>();
  private readonly sweepTimer: ReturnType<typeof setInterval>;

  constructor(registryDirectory: string, private readonly now: () => number = Date.now) {
    this.directory = resolve(registryDirectory, 'visitor-demo-v1');
    if (this.directory.startsWith('\\\\') || this.directory.startsWith('//')) throw new Error('Use local storage for private visitor copies.');
    mkdirSync(this.directory, { recursive: true });
    this.db = new DatabaseSync(resolve(this.directory, 'visitors.sqlite'));
    try {
      // As for the operator registries, one backend owns this directory. A second
      // process must not clean files while the first process holds a request lease.
      this.db.exec('PRAGMA locking_mode=EXCLUSIVE; PRAGMA busy_timeout=1000; BEGIN EXCLUSIVE; COMMIT;');
      const version = Number(this.db.prepare('PRAGMA user_version').get()!.user_version);
      if (version > migrations.length) throw new Error('Unsupported visitor catalogue version.');
      for (let index = version; index < migrations.length; index++) transaction(this.db, () => {
        this.db.exec(readFileSync(new URL('../../migrations/visitor-store/' + migrations[index], import.meta.url), 'utf8'));
        this.db.exec('PRAGMA user_version=' + (index + 1));
      });
      const counter = this.db.prepare('SELECT cookie_suffix FROM visit_counter WHERE id=1').get()!;
      // Browser cookies are shared across ports, so each local store needs its own name.
      this.visitCookie = 'acholi_visit_' + counter.cookie_suffix;
      this.sweep();
    } catch (error) { this.db.close(); throw error; }
    this.sweepTimer = setInterval(() => this.sweep(), 60_000);
    this.sweepTimer.unref();
  }

  private remove(id: string) {
    if (this.open.get(id)?.leases) return;
    this.open.get(id)?.manager.close();
    this.open.delete(id);
    if (!/^[a-f0-9]{64}$/.test(id)) throw new Error('Invalid visitor storage identifier.');
    // A locked file can be retried by the next sweep. It remains inaccessible
    // as its persisted activity is already outside the retention window.
    try { rmSync(resolve(this.directory, id), { recursive: true, force: true }); }
    catch (error) {
      if (['EACCES', 'EPERM', 'EBUSY', 'ENOTEMPTY'].includes((error as NodeJS.ErrnoException).code ?? '')) return;
      throw error;
    }
    this.db.prepare('DELETE FROM visitors WHERE id=?').run(id);
  }

  private sweep() {
    const time = this.now();
    for (const row of this.db.prepare('SELECT id FROM visitors WHERE last_activity<=?').all(time - week)) this.remove(String(row.id));
    for (const [id, entry] of this.open) if (!entry.leases && time - entry.lastUse >= idleClose) {
      entry.manager.close();
      this.open.delete(id);
    }
  }

  acquire(cookie: string | undefined, discovery: boolean, passive: boolean) {
    let token = cookie?.split(';').map(value => value.trim()).find(value => value.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    let id = token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : undefined;
    const time = this.now();
    const row = id ? this.db.prepare('SELECT last_activity FROM visitors WHERE id=?').get(id) : undefined;
    if (!row || time - Number(row.last_activity) >= week) {
      if (row) this.remove(id!);
      if (!discovery || passive) fail(410, 'Your demo session has expired. Return to the demo to start again.');
      token = randomBytes(32).toString('hex');
      id = digest(token);
      this.db.prepare('INSERT INTO visitors(id,last_activity) VALUES (?,?)').run(id, time);
    } else if (!passive) this.db.prepare('UPDATE visitors SET last_activity=? WHERE id=?').run(time, id!);
    const key = id!;
    let entry = this.open.get(key);
    if (!entry) {
      const nextEpoch = () => String(this.db.prepare('UPDATE selection_clock SET epoch=max(epoch+1, ?) WHERE id=1 RETURNING epoch').get(this.now())!.epoch);
      entry = { manager: new RegistryManager(resolve(this.directory, key), true, nextEpoch), leases: 0, lastUse: time };
      this.open.set(key, entry);
    }
    entry.leases++;
    if (!passive) entry.lastUse = time;
    // The opaque handle outlives a working copy. A long-running action cannot
    // shorten retention by renewing a browser cookie later than its start.
    // Only discovery sets the handle. Every active request extends server data.
    const setCookie = discovery && !passive ? `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000` : undefined;
    let released = false;
    return {
      manager: entry.manager, setCookie,
      release: () => {
        if (released) return;
        released = true;
        entry.leases--;
      },
    };
  }

  countVisits(cookie: string | undefined, passive: boolean) {
    const marker = this.visitCookie + '=1';
    const seen = cookie?.split(';').some(value => value.trim() === marker);
    if (passive || seen) {
      return { count: Number(this.db.prepare('SELECT total FROM visit_counter WHERE id=1').get()!.total) };
    }
    const { total } = this.db.prepare('UPDATE visit_counter SET total=total+1 WHERE id=1 RETURNING total').get()!;
    return { count: Number(total), setCookie: marker + '; Path=/; HttpOnly; SameSite=Lax' };
  }

  close() {
    clearInterval(this.sweepTimer);
    this.open.forEach(entry => entry.manager.close());
    this.open.clear();
    this.db.close();
  }
}
