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
  // Pack disjoint island envelopes. The inner area grows with membership and
  // the fixed gutter keeps even the smallest recorded family links distinct.
  const singletons = components.filter((c) => c.length === 1);
  const islands = components.filter((c) => c.length > 1)
    .sort((a, b) => b.length - a.length || a[0].id.localeCompare(b[0].id))
    .map((members) => ({ members, radius: Math.sqrt(members.length) * 0.84, x: 0, y: 0 }));
  const diameter = (radius: number) => 2 * radius + 1.12;
  const rowWidth = Math.max(
    2.4,
    diameter(islands[0]?.radius ?? 0),
    Math.sqrt(1.7 * islands.reduce((sum, island) => sum + diameter(island.radius) ** 2, singletons.length * 0.45)),
  );
  const rows: { width: number; height: number; items: typeof islands }[] = [];
  for (const island of islands) {
    const side = diameter(island.radius);
    let row = rows.find((candidate) => candidate.width + side <= rowWidth);
    if (!row) {
      row = { width: 0, height: side, items: [] };
      rows.push(row);
    }
    island.x = row.width + side / 2;
    row.width += side;
    row.items.push(island);
  }
  let height = 0;
  for (const row of rows) {
    for (const island of row.items) {
      // Small deterministic offsets soften the shelves within their reserved gutters.
      island.y = height + row.height / 2 + Math.sin(island.x * 2.41 + height) * 0.25;
      island.x += (rowWidth - row.width) / 2 + Math.cos(island.y * 1.19 + island.x) * 0.25;
    }
    height += row.height;
  }
  if (singletons.length) {
    const spacingY = islands.length ? 1.42 : 0.84;
    const columns = Math.min(singletons.length, Math.max(1, Math.floor(rowWidth / 0.9)),
      Math.ceil(Math.sqrt(singletons.length) * 3.8));
    const spacingX = Math.min(1.4, rowWidth / columns);
    height += islands.length ? 1.8 : 0;
    singletons.forEach(([node], i) => {
      const count = Math.min(columns, singletons.length - Math.floor(i / columns) * columns);
      node.x = rowWidth / 2 + (i % columns - (count - 1) / 2) * spacingX + Math.sin(i * turn) * 0.13;
      node.y = height + (Math.floor(i / columns) + 0.5) * spacingY + Math.cos(i * turn) * 0.13;
    });
    height += Math.ceil(singletons.length / columns) * spacingY;
  }
  const islandIndex = new Map<string, number>();
  const colourIndex = new Map<string, number>();
  islands.forEach(({ members: component, radius, x: cx, y: cy }, i) => {
    const angle = i * turn;
    const local = new Map(
      component.map((n, j) => {
        const r = Math.sqrt((j + 0.2) / component.length);
        return [n.id, { x: Math.cos(j * turn + angle) * r, y: Math.sin(j * turn + angle) * r }];
      }),
    );
    // Small neighbourhoods resolve overlapping siblings and close up family edges.
    // The large-component path remains linear in the number of memberships.
    if (component.length <= 50) {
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
    let extent = 0.6;
    for (const p of local.values()) extent = Math.max(extent, Math.hypot(p.x, p.y));
    for (const member of component) {
      const p = local.get(member.id)!;
      member.x = cx + (radius - 0.22) * p.x / extent;
      member.y = cy + (radius - 0.22) * p.y / extent;
      islandIndex.set(member.id, i);
      colourIndex.set(member.id, i % 6);
    }
  });
  const halfWidth = rowWidth / 2;
  const halfHeight = Math.max(height / 2, halfWidth * 0.45);
  for (const p of people) {
    const node = nodes.get(p.id)!;
    node.x = (node.x - halfWidth) / halfWidth;
    node.y = (node.y - height / 2) / halfHeight;
  }
  let ordinal = 0;
  for (const n of nodes.values()) {
    if (n.person) continue;
    const members = [...new Set(n.members)].map((id) => nodes.get(id)!);
    const distance = Math.min(0.13, 1.4 / Math.sqrt(Math.max(1, people.length)));
    n.x = members.reduce((sum, p) => sum + p.x, 0) / members.length + Math.sin(ordinal * turn) * distance;
    n.y = members.reduce((sum, p) => sum + p.y, 0) / members.length + Math.cos(ordinal * turn) * distance;
    ordinal++;
  }

  return {
    nodes, edges, incident, colourIndex, islandIndex,
    islands: islands.map(({ x, y, radius }) => ({
      x: (x - halfWidth) / halfWidth, y: (y - height / 2) / halfHeight,
      rx: radius / halfWidth, ry: radius / halfHeight,
    })),
    isolated: singletons.length,
    personCount: people.length,
  };
}
export type NetworkLayout = ReturnType<typeof networkLayout>;
