import type { FamilyStep, Relationship } from '../shared/contracts';
import { recordedFamilyLinks, type RelativeStep } from '../shared/family-links';

/** One shortest path through recorded edges, including branches closed in the diagram. */
export function recordedPath(relationships: Relationship[], start: string, target: string) {
  if (start === target) return [];
  const neighbours = recordedFamilyLinks(relationships);
  const queue = [start];
  const previous = new Map<string, { from: string; via: FamilyStep }>();
  for (let i = 0; i < queue.length; i++) {
    const from = queue[i];
    for (const { id, via } of neighbours.get(from) ?? []) {
      if (id === start || previous.has(id)) continue;
      previous.set(id, { from, via });
      if (id === target) {
        const path: RelativeStep[] = [];
        let cursor = id;
        while (cursor !== start) {
          const step = previous.get(cursor)!;
          path.push({ id: cursor, via: step.via });
          cursor = step.from;
        }
        return path.reverse();
      }
      queue.push(id);
    }
  }
  return null;
}

function generations(up: boolean, count: number) {
  if (count === 1) return up ? 'Parent' : 'Child';
  const grand = up ? 'grandparent' : 'grandchild';
  if (count === 2) return up ? 'Grandparent' : 'Grandchild';
  return (count === 3 ? 'Great-' : `${count - 2}× great-`) + grand;
}

function collateral(up: number, down: number) {
  if (up === 1 && down === 1) return 'Sibling';
  if (up === 1 || down === 1) {
    const base = up > down ? 'aunt or uncle' : 'niece or nephew';
    const greats = Math.max(up, down) - 2;
    if (!greats) return base[0].toUpperCase() + base.slice(1);
    return (greats === 1 ? 'Great-' : `${greats}× great-`) + base;
  }
  const degree = Math.min(up, down) - 1;
  const names = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
  const cousin = names[degree - 1] ? names[degree - 1] + ' cousin' : `Cousin (degree ${degree})`;
  const removed = Math.abs(up - down);
  return cousin + (removed === 0 ? '' : removed === 1 ? ' once removed' : removed === 2 ? ' twice removed' : ` ${removed} times removed`);
}

function descentRelation(steps: FamilyStep[]): string | undefined {
  const firstDescent = steps.indexOf('Child');
  const up = firstDescent < 0 ? steps.length : firstDescent;
  if (steps.slice(0, up).every(step => step === 'Parent') && steps.slice(up).every(step => step === 'Child')) {
    const down = steps.length - up;
    return up && down ? collateral(up, down) : generations(up > 0, steps.length);
  }
}

/** Name what this path establishes. No sex, marriage, or full-sibling status is inferred. */
export function describePath(steps: FamilyStep[]): string {
  if (!steps.length) return 'You';
  if (steps.length === 1) return steps[0];
  const descent = descentRelation(steps);
  if (descent) return descent;
  const first = steps[0];
  const last = steps[steps.length - 1];
  if (steps.length === 2 && first === 'Child' && last === 'Parent') return 'Co-parent';
  if (first === 'Current spouse' || first === 'Past spouse') {
    const relative = descentRelation(steps.slice(1));
    if (relative) return `${first === 'Current spouse' ? 'Spouse' : first}’s ${relative.toLowerCase()}`;
  }
  if (last === 'Current spouse' || last === 'Past spouse') {
    const relative = descentRelation(steps.slice(0, -1));
    if (relative) return `${relative}’s ${last === 'Current spouse' ? 'spouse' : 'past spouse'}`;
  }
  return 'Connected through family';
}
