import type { Relationship } from '../../shared/contracts';
import { recordedFamilyLinks } from '../../shared/family-links';
import type { VisualPerson, VisualisationSnapshot } from '../../shared/visualisation-contracts';
import type { RecordedRoute } from './workspace';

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
  routeStep?: number;
}

export function validRecordedRoute(route: RecordedRoute, data: VisualisationSnapshot, visitorId?: string) {
  if (route.length < 2 || route[0].id !== visitorId || route[0].via !== null) return false;
  const people = new Set(data.people.map(person => person.id));
  const ids = new Set(route.map(step => step.id));
  if (ids.size !== route.length || route.some(step => !people.has(step.id))) return false;
  const links = recordedFamilyLinks(data.relationships);
  return route.every((step, i) => i === 0 || links.get(route[i - 1].id)
    ?.some(link => link.id === step.id && link.via === step.via));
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
  route?: RecordedRoute,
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
    routeStep: route ? 0 : undefined,
  };
  // Give a person's closest visible appearance the full branch. Additional paths
  // retain their own meanings without duplicating its entire descendant tree.
  const seen = new Map([[root.id, tree.key]]);
  // Reserve each route card at its recorded position. An earlier appearance
  // through a sibling shortcut or another parent can still show as a repeat.
  let routeKey = tree.key;
  for (const step of route?.slice(1) ?? []) {
    routeKey += '/' + step.id;
    seen.set(step.id, routeKey);
  }
  const queue = [tree];
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (node.referenceTo) continue;
    const ancestors = new Set(node.key.split('/'));
    const next = neighbours(node.person.id).filter((n) => people.has(n.id) && !ancestors.has(n.id));
    const nextIndex = node.routeStep === undefined ? undefined : node.routeStep + 1;
    const nextStep = nextIndex === undefined ? undefined : route?.[nextIndex];
    node.available = next.length;
    if (!node.expanded) continue;
    const visible = next.slice(0, Number(limits['limit-' + node.key] ?? 8));
    const required = next.find(edge => edge.id === nextStep?.id);
    if (required && !visible.includes(required)) visible.push(required);
    for (const edge of visible) {
      const followsRoute = edge.id === nextStep?.id;
      const relation = followsRoute ? nextStep.via ?? edge.meaning : edge.meaning;
      const generation = relation.includes('Parent') ? -1 : relation.includes('Child') ? 1 : 0;
      const key = node.key + '/' + edge.id;
      const first = seen.get(edge.id);
      const child: Branch = {
        person: people.get(edge.id)!,
        key,
        path: node.depth ? node.path + ' → ' + relation.toLowerCase() : relation,
        depth: node.depth + 1,
        generation: node.generation + generation,
        relation,
        referenceTo: first === key ? undefined : first,
        expanded: expanded.has(edge.id) || (followsRoute && nextIndex !== undefined && Boolean(route?.[nextIndex + 1])),
        available: 0,
        children: [],
        routeStep: followsRoute ? nextIndex : undefined,
      };
      if (!child.referenceTo) seen.set(edge.id, child.key);
      node.children.push(child);
      queue.push(child);
    }
  }
  return tree;
}
