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
    return [...relatives].map(([relative, meanings]) => ({ id: relative, meaning: [...meanings].join(' / ') }));
  };
}

export function familyBranches(
  root: VisualPerson,
  people: Map<string, VisualPerson>,
  neighbours: ReturnType<typeof familyIndex>,
  expanded: Set<string>,
  limits: Record<string, string>,
) {
  const seen = new Set<string>();
  function branch(person: VisualPerson, key: string, path: string, ancestors: string[]): Branch {
    const reference = seen.has(person.id);
    seen.add(person.id);
    const next = reference
      ? []
      : neighbours(person.id).filter((n) => people.has(n.id) && !ancestors.includes(n.id));
    const open = ancestors.length === 0 || expanded.has(person.id);
    const limit = Number(limits['limit-' + key] ?? 8);
    const children = open
      ? next
          .slice(0, limit)
          .map((n) =>
            branch(
              people.get(n.id)!,
              key + '/' + n.id,
              ancestors.length ? path + ' → ' + n.meaning.toLowerCase() : n.meaning,
              [...ancestors, person.id],
            ),
          )
      : [];
    return {
      person,
      key,
      path,
      depth: ancestors.length,
      reference,
      children,
      available: next.length,
      expanded: open,
    };
  }
  return branch(root, root.id, 'Focus', []);
}
