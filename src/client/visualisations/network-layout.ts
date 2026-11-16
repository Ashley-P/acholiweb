import { network, type NetNode } from './arrangements';
import type { VisualPerson, VisualisationSnapshot } from '../../shared/visualisation-contracts';

const turn = Math.PI * (3 - Math.sqrt(5));

/** Separate recorded family components first; optional layers never move a person's point. */
export function networkLayout(data: VisualisationSnapshot, people: VisualPerson[]) {
  const { nodes, edges } = network(data, people);
  const neighbours = new Map(people.map((p) => [p.id, new Set<string>()]));
  const incident = new Map([...nodes.keys()].map((id) => [id, [] as typeof edges]));
  for (const edge of edges) {
    incident.get(edge.from.id)!.push(edge);
    incident.get(edge.to.id)!.push(edge);
    if (edge.to.person) {
      neighbours.get(edge.from.id)!.add(edge.to.id);
      neighbours.get(edge.to.id)!.add(edge.from.id);
    }
  }
  const components: NetNode[][] = [];
  const visited = new Set<string>();
  for (const p of people) {
    if (visited.has(p.id)) continue;
    const component = [nodes.get(p.id)!];
    visited.add(p.id);
    for (const member of component) {
      for (const id of neighbours.get(member.id)!) {
        if (!visited.has(id)) {
          visited.add(id);
          component.push(nodes.get(id)!);
        }
      }
    }
    components.push(component);
  }
  // Allocate area in proportion to the size of each connected component.
  // Consecutive components occupy successive areas of a golden-angle disc.
  components.sort((a, b) => b.length - a.length);
  let placed = 0;
  const colourIndex = new Map<string, number>();
  components.forEach((component, i) => {
    const angle = i * turn;
    const radius = i === 0 ? 0 : Math.sqrt((placed + component.length / 2) / people.length) * 0.87;
    const cx = Math.cos(angle) * radius;
    const cy = Math.sin(angle) * radius;
    const spread = 0.7 * Math.sqrt(component.length / people.length);
    const local = new Map(
      component.map((n, j) => {
        const r = Math.sqrt((j + 0.2) / component.length);
        return [n.id, { x: Math.cos(j * turn + angle) * r, y: Math.sin(j * turn + angle) * r }];
      }),
    );
    // Small neighbourhoods resolve overlapping siblings and close up family edges.
    // The large-component path remains linear in the number of memberships.
    if (component.length <= 50 && component.length > 1) {
      for (let step = 0; step < 30; step++)
        for (const member of component) {
          const p = local.get(member.id)!;
          for (const id of neighbours.get(member.id)!) {
            const other = local.get(id)!;
            const dx = other.x - p.x,
              dy = other.y - p.y;
            const k = (1 - 0.52 / Math.max(0.03, Math.hypot(dx, dy))) * 0.055;
            p.x += dx * k;
            p.y += dy * k;
          }
          for (const other of local.values()) {
            const dx = p.x - other.x,
              dy = p.y - other.y;
            const push = 0.003 / Math.max(0.02, dx * dx + dy * dy);
            p.x += dx * push;
            p.y += dy * push;
          }
        }
    }
    for (const member of component) {
      const p = local.get(member.id)!;
      member.x = cx + spread * p.x;
      member.y = cy + spread * p.y;
      colourIndex.set(member.id, component.length === 1 ? -1 : i % 6);
    }
    placed += component.length;
  });
  let ordinal = 0;
  for (const n of nodes.values()) {
    if (n.person) continue;
    const members = [...new Set(n.members)].map((id) => nodes.get(id)!);
    const distance = Math.min(0.13, 1.4 / Math.sqrt(Math.max(1, people.length)));
    n.x = members.reduce((sum, p) => sum + p.x, 0) / members.length + Math.sin(ordinal * turn) * distance;
    n.y = members.reduce((sum, p) => sum + p.y, 0) / members.length + Math.cos(ordinal * turn) * distance;
    ordinal++;
  }

  let bound = 1;
  for (const n of nodes.values()) bound = Math.max(bound, Math.abs(n.x), Math.abs(n.y));
  for (const n of nodes.values()) {
    n.x /= bound;
    n.y /= bound;
  }
  return { nodes, edges, incident, colourIndex, personCount: people.length };
}
export type NetworkLayout = ReturnType<typeof networkLayout>;
