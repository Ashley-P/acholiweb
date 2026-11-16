import type { VisualisationSnapshot, VisualPerson } from '../../shared/visualisation-contracts';

export const bases = [
  'Family connections',
  'Current residence',
  'Home area',
  'Recorded skills',
  'Business sector',
  'Birth decade',
] as const;
export type Basis = (typeof bases)[number];
export type Point = { x: number; y: number; z: number };
export interface Group {
  id: string;
  label: string;
  members: string[];
}
export interface Star extends Point {
  person: VisualPerson;
  groups: string[];
  colour: string;
}
export const colours = ['#64d6cf', '#eead72', '#98bafd', '#df99d6', '#b5cf81', '#bcabfc', '#ebb5ad', '#7bc8ed'];
const golden = Math.PI * (3 - Math.sqrt(5));

function familyLabels(data: VisualisationSnapshot) {
  const parent = new Map(data.people.map((p) => [p.id, p.id]));
  function root(id: string) {
    let key = id;
    while (parent.get(key) !== key) key = parent.get(key)!;
    parent.set(id, key);
    return key;
  }
  const linked = new Set<string>();
  for (const edge of data.relationships) {
    if (!parent.has(edge.fromId) || !parent.has(edge.toId)) continue;
    parent.set(root(edge.toId), root(edge.fromId));
    linked.add(edge.fromId);
    linked.add(edge.toId);
  }
  const first = new Map<string, VisualPerson>();
  const groups = new Map<string, string>();
  for (const person of data.people) {
    if (!linked.has(person.id)) continue;
    const key = root(person.id);
    if (!first.has(key)) first.set(key, person);
    const example = first.get(key)!;
    groups.set(person.id, `Family links · ${example.displayName} (${example.id})`);
  }
  return groups;
}

export function visibleBusinessLinks(data: VisualisationSnapshot) {
  const businesses = new Map(data.businesses.map((b) => [b.id, b]));
  const links = data.businesses.map((b) => ({
    personId: b.managerPersonId,
    business: b,
    layer: 'Management' as Layer,
  }));
  for (const association of data.associations) {
    const business = businesses.get(association.businessId);
    if (business) links.push({ personId: association.personId, business, layer: 'Confirmed associations' });
  }
  return links;
}

export function arrange(people: VisualPerson[], data: VisualisationSnapshot, basis: Basis) {
  const family = basis === 'Family connections' ? familyLabels(data) : new Map<string, string>();
  const sectors = new Map<string, Set<string>>();
  if (basis === 'Business sector')
    for (const { personId, business } of visibleBusinessLinks(data)) {
      const values = sectors.get(personId) ?? new Set();
      values.add(business.category);
      sectors.set(personId, values);
    }
  const groups = new Map<string, Group>();
  const memberships = people.map((person) => {
    let values: string[];
    switch (basis) {
      case 'Family connections':
        values = [family.get(person.id) ?? 'No recorded family link'];
        break;
      case 'Current residence':
        values = person.residence ? [person.residence] : [];
        break;
      case 'Home area':
        values = person.homeArea ? [person.homeArea] : [];
        break;
      case 'Recorded skills':
        values = person.skills ?? [];
        break;
      case 'Business sector':
        values = Array.from(sectors.get(person.id) ?? []);
        break;
      case 'Birth decade':
        values = person.birthYear !== null ? [`${Math.floor(person.birthYear / 10) * 10}s`] : [];
        break;
    }
    const entries = values.length
      ? [...new Set(values)].map((value) => ({ id: 'value:' + value, label: value }))
      : [
          {
            id: 'unavailable',
            label: basis === 'Business sector' ? 'No visible sector' : 'Unavailable / unrecorded',
          },
        ];
    for (const entry of entries) {
      const group = groups.get(entry.id) ?? { ...entry, members: [] };
      group.members.push(person.id);
      groups.set(entry.id, group);
    }
    return entries.map((e) => e.id);
  });
  const ordered = [...groups.values()].sort(
    (a, b) => b.members.length - a.members.length || a.label.localeCompare(b.label),
  );
  const anchors = new Map(
    ordered.map((g, i) => {
      const radius = ordered.length === 1 ? 0 : 0.95 * Math.sqrt((i + 0.5) / ordered.length);
      const angle = i * golden + 0.36;
      return [
        g.id,
        {
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius,
          z: Math.sin(angle * 2) * 0.24,
          colour: colours[i % colours.length],
        },
      ];
    }),
  );
  const local = new Map<string, number>();
  const stars: Star[] = people.map((person, i) => {
    const ids = memberships[i],
      anchorsForPerson = ids.map((id) => anchors.get(id)!);
    const key = JSON.stringify(ids.toSorted());
    const within = local.get(key) ?? 0;
    local.set(key, within + 1);
    const members = Math.min(...ids.map((id) => groups.get(id)!.members.length));
    const spread = Math.min(0.8, 1.2 / Math.sqrt(Math.max(2, ordered.length)));
    const radius = spread * Math.sqrt((within + 0.5) / members);
    const angle = within * golden + i * 0.007;
    const mean = (axis: keyof Point) => anchorsForPerson.reduce((total, a) => total + a[axis], 0) / ids.length;
    return {
      person,
      groups: ids,
      x: mean('x') + Math.cos(angle) * radius,
      y: mean('y') + Math.sin(angle) * radius,
      z: mean('z') + Math.sin(angle * 1.7) * radius * 0.56,
      colour: ids.length > 1 ? '#f2ddae' : anchorsForPerson[0].colour,
    };
  });
  return { groups: ordered, anchors, stars };
}

export const layers = [
  'Parent / child',
  'Current spouses',
  'Past spouses',
  'Management',
  'Confirmed associations',
  'Recorded places',
  'Recorded skills',
] as const;
export type Layer = (typeof layers)[number];
export const layerColour: Record<Layer, string> = {
  'Parent / child': '#245b67',
  'Current spouses': '#985c33',
  'Past spouses': '#96618c',
  Management: '#505b9c',
  'Confirmed associations': '#36787f',
  'Recorded places': '#57803c',
  'Recorded skills': '#ac6829',
};
export interface NetNode {
  id: string;
  label: string;
  person: boolean;
  members: string[];
  x: number;
  y: number;
}
export interface NetEdge {
  from: NetNode;
  to: NetNode;
  layer: Layer;
  label: string;
}
export const PAGE_SIZE = 48;

export function network(
  data: VisualisationSnapshot,
  people: VisualPerson[],
  selectedId: string,
  page: number,
  active: Layer[],
) {
  const visible = new Map(people.map((p) => [p.id, p]));
  const ordered = new Set<string>();
  if (visible.has(selectedId)) {
    ordered.add(selectedId);
    for (const edge of data.relationships) {
      if (edge.fromId === selectedId && visible.has(edge.toId)) ordered.add(edge.toId);
      if (edge.toId === selectedId && visible.has(edge.fromId)) ordered.add(edge.fromId);
    }
  }
  for (const p of people) ordered.add(p.id);
  const pagePeople = Array.from(ordered)
    .slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
    .map((id) => visible.get(id)!);
  const nodes = new Map<string, NetNode>(),
    edges: NetEdge[] = [];
  function node(id: string, label: string, person = false) {
    if (!nodes.has(id)) nodes.set(id, { id, label, person, members: [], x: 0, y: 0 });
    return nodes.get(id)!;
  }
  for (const person of pagePeople) node(person.id, person.displayName, true);
  function edge(from: NetNode, to: NetNode, layer: Layer, meaning: string) {
    edges.push({ from, to, layer, label: from.label + ' · ' + meaning + ' · ' + to.label });
  }
  for (const relation of data.relationships) {
    const from = nodes.get(relation.fromId),
      to = nodes.get(relation.toId);
    const layer =
      relation.type === 'parent'
        ? 'Parent / child'
        : relation.status === 'past'
          ? 'Past spouses'
          : 'Current spouses';
    if (from && to && active.includes(layer))
      edge(from, to, layer, layer === 'Parent / child' ? 'parent of' : layer);
  }
  function membership(personId: string, anchorId: string, label: string, layer: Layer, meaning: string) {
    const from = nodes.get(personId);
    if (!from || !active.includes(layer)) return;
    const to = node(anchorId, label);
    to.members.push(personId);
    edge(from, to, layer, meaning);
  }
  for (const { personId, business, layer } of visibleBusinessLinks(data)) {
    membership(
      personId,
      'business:' + business.id,
      business.name,
      layer,
      layer === 'Management' ? 'manages' : 'confirmed associate of',
    );
  }
  for (const person of pagePeople) {
    for (const skill of new Set(person.skills))
      membership(person.id, 'skill:' + skill, skill, 'Recorded skills', 'recorded skill');
    for (const [field, place] of [
      ['residence', person.residence],
      ['home area', person.homeArea],
      ['birthplace', person.birthplace],
    ]) {
      if (place) membership(person.id, 'place:' + place, place, 'Recorded places', field!);
    }
  }
  const listed = Array.from(nodes.values());
  // Place connected endpoints near one another; keep the solver bounded to this page.
  listed.forEach((n, i) => {
    n.x = 450 + Math.cos(i * golden) * 310 * Math.sqrt((i + 1) / listed.length);
    n.y = 225 + Math.sin(i * golden) * 175 * Math.sqrt((i + 1) / listed.length);
  });
  if (listed.length < 220)
    for (let step = 0; step < 38; step++) {
      for (let i = 0; i < listed.length; i++)
        for (let j = 0; j < i; j++) {
          const a = listed[i],
            b = listed[j],
            dx = a.x - b.x,
            dy = a.y - b.y;
          const push = Math.min(0.7, 16 / Math.max(1, dx * dx + dy * dy));
          a.x += dx * push;
          a.y += dy * push;
          b.x -= dx * push;
          b.y -= dy * push;
        }
      for (const { from, to } of edges) {
        const dx = to.x - from.x,
          dy = to.y - from.y;
        const pull = (1 - 62 / Math.max(1, Math.hypot(dx, dy))) * 0.035;
        from.x += dx * pull;
        from.y += dy * pull;
        to.x -= dx * pull;
        to.y -= dy * pull;
      }
      for (const n of listed) {
        n.x = Math.max(28, Math.min(872, n.x));
        n.y = Math.max(22, Math.min(428, n.y));
      }
    }
  return { nodes: listed, edges, count: pagePeople.length };
}
