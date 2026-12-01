import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { Registry } from './registry';
import { fail } from './validation';
import { REGISTRY_BASELINE_VERSIONS } from '../shared/contracts';
import { isRegistryId, PUBLIC_BASELINE_VERSIONS, type RegistryDescriptor, type RegistryId, type RegistrySelection } from '../shared/registry-contracts';

const descriptors: RegistryDescriptor[] = [
  { id: 'scenario', label: 'Scenario demo', description: 'A compact cast covering the demonstration workflows.', baselineVersion: REGISTRY_BASELINE_VERSIONS.scenario, baselinePeople: 20 },
  { id: 'population', label: 'Population demo', description: 'The same scenarios within a larger synthetic community.', baselineVersion: REGISTRY_BASELINE_VERSIONS.population, baselinePeople: 5000 },
  { id: 'extended-family', label: 'Extended family demo', description: 'A synthetic Population with one large extended family across nine generations.', baselineVersion: REGISTRY_BASELINE_VERSIONS['extended-family'], baselinePeople: 5000 },
];
type Selection = Pick<RegistrySelection, 'activeId' | 'epoch'>;

/** Owns the datasets and captured operations for one storage directory. */
export class RegistryManager {
  private registries = new Map<RegistryId, Registry>();
  private current: Selection;
  private writes = 0;
  private draining: (() => void)[] = [];
  private switching = false;
  private resetting = false;
  private switches: Promise<unknown> = Promise.resolve();
  private directory: string;
  private selectionPath: string;

  constructor(directory: string, private publicDemo = false,
    private nextEpoch = (previous: number) => String(Math.max(Date.now(), previous + 1))) {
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
    this.current = saved ?? { activeId: 'scenario', epoch: this.nextEpoch(0) };
    try {
      if (!publicDemo) this.open(this.current.activeId);
      if (!saved) this.persist(this.current);
    } catch (error) { this.close(); throw error; }
  }

  state(): RegistrySelection {
    return { ...this.current, publicDemo: this.publicDemo, registries: descriptors.map(item => ({
      ...item, baselineVersion: this.publicDemo ? PUBLIC_BASELINE_VERSIONS[item.id] : item.baselineVersion,
    })) };
  }
  private open(id: RegistryId) {
    let registry = this.registries.get(id);
    if (!registry) {
      registry = new Registry(resolve(this.directory, `${id}.sqlite`), id, this.publicDemo);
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
  private commitSelection(id: RegistryId) {
    const next = { activeId: id, epoch: this.nextEpoch(Number(this.current.epoch)) };
    this.persist(next);
    this.current = next;
  }
  invalidateAfterReset() {
    if (!this.resetting) throw new Error('An exclusive reset lease is required.');
    this.commitSelection(this.current.activeId);
  }
  private assertContext(id: unknown, epoch: unknown, allowUnscoped = false) {
    if (allowUnscoped && id === undefined && epoch === undefined) return;
    if (id !== this.current.activeId || epoch !== this.current.epoch) fail(409, 'The registry changed. Reload its context before trying this action.');
  }
  capture(id: unknown, epoch: unknown, write: boolean, allowUnscoped = false, reset = false) {
    this.assertContext(id, epoch, allowUnscoped);
    if (write && this.switching) fail(409, 'A registry switch is in progress. Retry after it finishes.');
    if (write && (this.resetting || (reset && this.writes > 0))) fail(409, 'Another change is in progress. Try again when it finishes.');
    const state = this.state();
    const registry = this.open(state.activeId);
    if (write) this.writes++;
    if (reset) this.resetting = true;
    let released = false;
    return {
      registry,
      context: { id: state.activeId, epoch: state.epoch, label: state.registries.find(item => item.id === state.activeId)!.label },
      release: () => {
        if (released) return;
        released = true;
        if (reset) this.resetting = false;
        if (write && --this.writes === 0) this.draining.splice(0).forEach(resolveDrain => resolveDrain());
      },
    };
  }
  select(target: unknown, actorId: unknown, sourceId: unknown, sourceEpoch: unknown): Promise<RegistrySelection> {
    const operation = async () => {
      if (!isRegistryId(target)) fail(400, 'Choose one of the available demo registries.');
      this.assertContext(sourceId, sourceEpoch);
      if (!this.publicDemo) this.open(this.current.activeId).actor(actorId);
      if (target === this.current.activeId) return this.state();
      this.switching = true;
      const existed = this.registries.has(target);
      try {
        if (this.writes > 0) await new Promise<void>(resolveDrain => this.draining.push(resolveDrain));
        this.open(target);
        this.commitSelection(target);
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
