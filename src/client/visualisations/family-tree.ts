import type { Relationship } from '../../shared/contracts';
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
  reference: boolean;
  children: Branch[];
  available: number;
  expanded: boolean;
}

/** A sibling shares a recorded parent. A path always follows recorded links. */
export function familyIndex(relationships: Relationship[]) {
  const edges = new Map<string, Neighbour[]>();
  const parents = new Map<string, string[]>();
  const children = new Map<string, string[]>();
  function append<T>(map: Map<string, T[]>, id: string, item: T) {
    if (!map.has(id)) map.set(id, []);
    map.get(id)!.push(item);
  }
  for (const { fromId, toId, type, status } of relationships) {
    if (type === 'parent') {
      append(parents, toId, fromId);
      append(children, fromId, toId);
      append(edges, toId, { id: fromId, meaning: 'Parent' });
      append(edges, fromId, { id: toId, meaning: 'Child' });
    } else {
      const meaning = status === 'past' ? 'Past spouse' : 'Current spouse';
      append(edges, fromId, { id: toId, meaning });
      append(edges, toId, { id: fromId, meaning });
    }
  }
  return (id: string): Neighbour[] => {
    const relatives = new Map<string, Set<string>>();
    function include(relative: string, meaning: string) {
      if (!relatives.has(relative)) relatives.set(relative, new Set());
      relatives.get(relative)!.add(meaning);
    }
    for (const edge of edges.get(id) ?? []) include(edge.id, edge.meaning);
    for (const parent of parents.get(id) ?? []) {
      for (const sibling of children.get(parent) ?? []) if (sibling !== id) include(sibling, 'Sibling');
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
    reference: false,
    children: [],
    available: 0,
    expanded: true,
  };
  // Give a person's closest visible appearance the full branch. Additional paths
  // retain their own meanings without duplicating its entire descendant tree.
  const seen = new Set([root.id]);
  const queue = [tree];
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (node.reference) continue;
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
        reference: seen.has(edge.id),
        expanded: expanded.has(edge.id),
        available: 0,
        children: [],
      };
      seen.add(edge.id);
      node.children.push(child);
      queue.push(child);
    }
  }
  return tree;
}
