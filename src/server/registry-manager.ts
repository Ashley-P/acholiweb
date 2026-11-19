import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { Registry } from './registry';
import { fail } from './validation';
import { REGISTRY_BASELINE_VERSIONS } from '../shared/contracts';
import { isRegistryId, type RegistryDescriptor, type RegistryId, type RegistrySelection } from '../shared/registry-contracts';

const descriptors: RegistryDescriptor[] = [
  { id: 'scenario', label: 'Scenario demo', description: 'A compact cast covering the demonstration workflows.', baselineVersion: REGISTRY_BASELINE_VERSIONS.scenario, baselinePeople: 20 },
  { id: 'population', label: 'Population demo', description: 'The same scenarios within a larger synthetic community.', baselineVersion: REGISTRY_BASELINE_VERSIONS.population, baselinePeople: 5000 },
  { id: 'extended-family', label: 'Extended family demo', description: 'A synthetic Population with one large extended family across nine generations.', baselineVersion: REGISTRY_BASELINE_VERSIONS['extended-family'], baselinePeople: 5000 },
];
type Selection = Pick<RegistrySelection, 'activeId' | 'epoch'>;

/** Owns fixed registry files, captured operation context and the global switch. */
export class RegistryManager {
  private registries = new Map<RegistryId, Registry>();
  private current: Selection;
  private writes = 0;
  private draining: (() => void)[] = [];
  private switching = false;
  private switches: Promise<unknown> = Promise.resolve();
  private directory: string;
  private selectionPath: string;

  constructor(directory: string) {
    this.directory = resolve(directory);
    if (this.directory.startsWith('\\\\') || this.directory.startsWith('//')) throw new Error('Use a local directory for registry storage.');
    mkdirSync(this.directory, { recursive: true });
    this.selectionPath = resolve(this.directory, 'selection.json');
    let saved: Selection | undefined;
    try { saved = JSON.parse(readFileSync(this.selectionPath, 'utf8')); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw new Error('The saved registry selection is invalid; it was not replaced.', { cause: error });
    }
    if (saved !== undefined && (!saved || !isRegistryId(saved.activeId) || typeof saved.epoch !== 'string' || !/^\d+$/.test(saved.epoch) || !Number.isSafeInteger(Number(saved.epoch)))) {
      throw new Error('The saved registry selection is invalid; it was not replaced.');
    }
    this.current = saved ?? { activeId: 'scenario', epoch: String(Date.now()) };
    try {
      this.open(this.current.activeId);
      if (!saved) this.persist(this.current);
    } catch (error) { this.close(); throw error; }
  }

  state(): RegistrySelection {
    return { ...this.current, registries: descriptors.map(item => ({ ...item })) };
  }
  private open(id: RegistryId) {
    let registry = this.registries.get(id);
    if (!registry) {
      registry = new Registry(resolve(this.directory, `${id}.sqlite`), id);
      this.registries.set(id, registry);
    }
    return registry;
  }
  private persist(selection: Selection) {
    const temporary = resolve(this.directory, `.selection-${randomUUID()}.tmp`);
    try {
      writeFileSync(temporary, JSON.stringify(selection) + '\n', { flag: 'wx' });
      renameSync(temporary, this.selectionPath);
    } catch (error) {
      try { unlinkSync(temporary); } catch { /* A failed write may not create it. */ }
      throw error;
    }
  }
  private assertContext(id: unknown, epoch: unknown, allowUnscoped = false) {
    if (allowUnscoped && id === undefined && epoch === undefined) return;
    if (id !== this.current.activeId || epoch !== this.current.epoch) fail(409, 'The registry changed. Reload its context before trying this action.');
  }
  capture(id: unknown, epoch: unknown, write: boolean, allowUnscoped = false) {
    this.assertContext(id, epoch, allowUnscoped);
    if (write && this.switching) fail(409, 'A registry switch is in progress. Retry after it finishes.');
    const state = this.state();
    const registry = this.open(state.activeId);
    if (write) this.writes++;
    let released = false;
    return {
      registry,
      context: { id: state.activeId, epoch: state.epoch, label: state.registries.find(item => item.id === state.activeId)!.label },
      release: () => {
        if (released) return;
        released = true;
        if (write && --this.writes === 0) this.draining.splice(0).forEach(resolveDrain => resolveDrain());
      },
    };
  }
  select(target: unknown, actorId: unknown, sourceId: unknown, sourceEpoch: unknown): Promise<RegistrySelection> {
    const operation = async () => {
      if (!isRegistryId(target)) fail(400, 'Choose one of the available demo registries.');
      this.assertContext(sourceId, sourceEpoch);
      this.open(this.current.activeId).actor(actorId);
      if (target === this.current.activeId) return this.state();
      this.switching = true;
      const existed = this.registries.has(target);
      try {
        if (this.writes > 0) await new Promise<void>(resolveDrain => this.draining.push(resolveDrain));
        this.open(target);
        const next = { activeId: target, epoch: String(Math.max(Date.now(), Number(this.current.epoch) + 1)) };
        this.persist(next);
        this.current = next;
        return this.state();
      } catch (error) {
        if (!existed) { this.registries.get(target)?.close(); this.registries.delete(target); }
        throw error;
      } finally { this.switching = false; }
    };
    const result = this.switches.then(operation);
    this.switches = result.catch(() => undefined);
    return result;
  }
  close() {
    this.registries.forEach(registry => registry.close());
    this.registries.clear();
  }
}
