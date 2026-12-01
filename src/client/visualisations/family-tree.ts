import type { Relationship } from '../../shared/contracts';
import { recordedFamilyLinks } from '../../shared/family-links';
import type { VisualPerson } from '../../shared/visualisation-contracts';

interface Neighbour {
  id: string;
  meaning: string;
}
export interface Branch {
  person: VisualPerson;
  key: string;
  path: string;
  depth: number;
  generation: number;
  relation: string;
  referenceTo?: string;
  children: Branch[];
  available: number;
  expanded: boolean;
}

/** A sibling shares a recorded parent. A path always follows recorded links. */
export function familyIndex(relationships: Relationship[]) {
  const edges = recordedFamilyLinks(relationships);
  return (id: string): Neighbour[] => {
    const relatives = new Map<string, Set<string>>();
    function include(relative: string, meaning: string) {
      if (!relatives.has(relative)) relatives.set(relative, new Set());
      relatives.get(relative)!.add(meaning);
    }
    const direct = edges.get(id) ?? [];
    for (const edge of direct) include(edge.id, edge.via);
    for (const parent of direct.filter(step => step.via === 'Parent')) {
      for (const child of edges.get(parent.id) ?? []) {
        if (child.via === 'Child' && child.id !== id) include(child.id, 'Sibling');
      }
    }
    return [...relatives].map(([relative, meanings]) => ({
      id: relative,
      meaning: [...meanings].join(' / '),
    }));
  };
}

export function familyBranches(
  root: VisualPerson,
  people: Map<string, VisualPerson>,
  neighbours: ReturnType<typeof familyIndex>,
  expanded: Set<string>,
  limits: Record<string, string>,
) {
  const tree: Branch = {
    person: root,
    key: root.id,
    path: 'Focus',
    depth: 0,
    generation: 0,
    relation: 'Starting person',
    children: [],
    available: 0,
    expanded: true,
  };
  // Give a person's closest visible appearance the full branch. Additional paths
  // retain their own meanings without duplicating its entire descendant tree.
  const seen = new Map([[root.id, tree.key]]);
  const queue = [tree];
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (node.referenceTo) continue;
    const ancestors = new Set(node.key.split('/'));
    const next = neighbours(node.person.id).filter((n) => people.has(n.id) && !ancestors.has(n.id));
    node.available = next.length;
    if (!node.expanded) continue;
    for (const edge of next.slice(0, Number(limits['limit-' + node.key] ?? 8))) {
      const relation = edge.meaning;
      const generation = relation.includes('Parent') ? -1 : relation.includes('Child') ? 1 : 0;
      const child: Branch = {
        person: people.get(edge.id)!,
        key: node.key + '/' + edge.id,
        path: node.depth ? node.path + ' → ' + relation.toLowerCase() : relation,
        depth: node.depth + 1,
        generation: node.generation + generation,
        relation,
        referenceTo: seen.get(edge.id),
        expanded: expanded.has(edge.id),
        available: 0,
        children: [],
      };
      if (!child.referenceTo) seen.set(edge.id, child.key);
      node.children.push(child);
      queue.push(child);
    }
  }
  return tree;
}
