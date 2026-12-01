import type { Branch, familyIndex } from './family-tree';

export const cardWidth = 168;
export const cardHeight = 74;
const stepX = 198;
const stepY = 146;
const trackSpacing = 13;

type Node = { branch: Branch; x: number; y: number; parent?: Node };
const linkTypes = {
  Parent: 'parent-child',
  Child: 'parent-child',
  'Current spouse': 'current-spouse',
  'Past spouse': 'past-spouse',
  Sibling: 'sibling',
} as const;
type LinkType = typeof linkTypes[keyof typeof linkTypes];
type Edge = { key: string; from: Node; to: Node; type: LinkType; track?: number };

function linkType(relation: string) {
  return linkTypes[relation.split(' / ')[0] as keyof typeof linkTypes];
}

function radialNodes(root: Node) {
  const nodes = [root];
  function place(parent: Node, from: number, to: number) {
    const children = parent.branch.children;
    children.forEach((branch, i) => {
      const slice = (to - from) / children.length;
      const angle = from + (i + 0.5) * slice;
      const r = branch.depth * Math.max(190, children.length * 35);
      const child = { branch, x: Math.cos(angle) * r * 1.3, y: Math.sin(angle) * r, parent };
      nodes.push(child);
      place(child, from + i * slice, from + (i + 1) * slice);
    });
  }
  place(root, -Math.PI / 2, Math.PI * 1.5);
  return nodes;
}

function generationNodes(root: Node, neighbours: ReturnType<typeof familyIndex>) {
  const nodes = [root];
  const byKey = new Map([[root.branch.key, root]]);
  const occupied = new Map<number, Set<number>>([[0, new Set([0])]]);
  const edges: Edge[] = [];
  const connected = new Set<string>();
  function connect(key: string, from: Node, to: Node, type: LinkType) {
    const pair = [from.branch.key, to.branch.key].sort().join('|') + '|' + type;
    if (connected.has(pair)) return;
    edges.push({ key, from, to, type });
    connected.add(pair);
  }
  for (const parent of nodes) {
    const byRow = new Map<number, Branch[]>();
    for (const child of parent.branch.children) {
      const row = byRow.get(child.generation) ?? [];
      row.push(child);
      byRow.set(child.generation, row);
    }
    for (const [generation, children] of byRow) {
      const used = occupied.get(generation) ?? new Set<number>();
      occupied.set(generation, used);
      const rootPeers = parent === root && generation === 0;
      let left = -children.filter(branch => linkType(branch.relation) === 'current-spouse').length;
      let right = 1;
      children.forEach((branch, i) => {
        const type = linkType(branch.relation);
        const first = branch.referenceTo && byKey.get(branch.referenceTo);
        // Join triangles in the immediate family. Further appearances keep their own
        // card and branch so a distant connection stays readable where it was found.
        const joined = first && branch.depth === 2 && first.branch.depth === 1
          && first.branch.generation === generation && type !== 'sibling';
        let node: Node;
        if (joined) {
          node = first;
        } else {
          const near = rootPeers
            ? type === 'current-spouse' ? left++ : right++
            : Math.round(parent.x / stepX) + i - Math.floor(children.length / 2);
          let lane = near;
          for (let d = 1; used.has(lane); d++) {
            lane = near + (d % 2 ? 1 : -1) * Math.ceil(d / 2);
          }
          used.add(lane);
          node = { branch, x: lane * stepX, y: generation * stepY, parent };
          nodes.push(node);
          byKey.set(branch.key, node);
        }
        connect(branch.key, parent, node, type);
      });
    }
  }
  // A collapsed card still shows its recorded links to other immediate relatives
  // already on the page. Expanding either end adds branches beyond this group.
  const immediate = new Map(nodes.filter(node => node.branch.depth === 1).map(node => [node.branch.person.id, node]));
  for (const [id, from] of immediate) {
    for (const relative of neighbours(id)) {
      const to = immediate.get(relative.id);
      if (!to) continue;
      const type = linkType(relative.meaning);
      const difference = relative.meaning.includes('Parent') ? -stepY : relative.meaning.includes('Child') ? stepY : 0;
      if (type !== 'sibling' && to.y - from.y === difference) {
        connect(from.branch.key + '/' + relative.id, from, to, type);
      }
    }
  }
  return { nodes, edges };
}

function assignTracks(nodes: Node[], edges: Edge[]) {
  const rows = new Map<number, Edge[][]>();
  const longLinks = edges.filter(({ from, to }) => from.y === to.y && Math.abs(from.x - to.x) > stepX);
  longLinks.sort((a, b) => Math.abs(a.from.x - a.to.x) - Math.abs(b.from.x - b.to.x));
  for (const edge of longLinks) {
    const low = Math.min(edge.from.x, edge.to.x);
    const high = Math.max(edge.from.x, edge.to.x);
    const tracks = rows.get(edge.from.y) ?? [];
    rows.set(edge.from.y, tracks);
    let track = tracks.findIndex(links => links.every(({ from, to }) =>
      Math.max(from.x, to.x) < low || Math.min(from.x, to.x) > high));
    if (track < 0) track = tracks.push([]) - 1;
    tracks[track].push(edge);
    edge.track = track + 1;
  }
  // Reserve routing space above a busy row before shifting any card coordinates.
  const offsets = new Map<number, number>();
  let offset = 0;
  for (const row of [...new Set(nodes.map(node => node.y))].sort((a, b) => a - b)) {
    offset += Math.max(0, (rows.get(row)?.length ?? 0) - 2) * trackSpacing;
    offsets.set(row, offset);
  }
  for (const node of nodes) node.y += offsets.get(node.y)!;
}

function generationWires(edges: Edge[]) {
  // Allocate each incident line its own port, in order of the other card's x
  // coordinate. A partnership on the left can terminate before the parent ports.
  const top = new Map<Node, Edge[]>();
  const bottom = new Map<Node, Edge[]>();
  function addPort(ports: Map<Node, Edge[]>, node: Node, edge: Edge) {
    const attached = ports.get(node) ?? [];
    if (!ports.has(node)) ports.set(node, attached);
    attached.push(edge);
  }
  const other = (edge: Edge, node: Node) => edge.from === node ? edge.to : edge.from;
  for (const edge of edges) {
    const { from, to, track } = edge;
    if (from.y === to.y) {
      if (track) {
        addPort(top, from, edge);
        addPort(top, to, edge);
      }
    } else {
      addPort(from.y < to.y ? bottom : top, from, edge);
      addPort(from.y < to.y ? top : bottom, to, edge);
    }
  }
  for (const ports of [top, bottom]) {
    for (const [node, incident] of ports) {
      incident.sort((a, b) => other(a, node).x - other(b, node).x);
    }
  }
  function port(node: Node, edge: Edge, ports: Map<Node, Edge[]>) {
    const incident = ports.get(node)!;
    const spacing = Math.min(29, 128 / incident.length);
    return node.x + (incident.indexOf(edge) - (incident.length - 1) / 2) * spacing;
  }
  return edges.map(edge => {
    const { from, to, track } = edge;
    let path: string;
    if (from.y === to.y) {
      if (track) {
        const y = from.y - cardHeight / 2;
        path = `M${port(from, edge, top)} ${y}v${-track * trackSpacing}H${port(to, edge, top)}V${y}`;
      } else {
        const side = Math.sign(to.x - from.x) * cardWidth / 2;
        path = `M${from.x + side} ${from.y}H${to.x - side}`;
      }
    } else {
      const [upper, lower] = from.y < to.y ? [from, to] : [to, from];
      const ax = port(upper, edge, bottom), ay = upper.y + cardHeight / 2;
      const bx = port(lower, edge, top), by = lower.y - cardHeight / 2;
      const entry = by - trackSpacing * 2 - 3;
      const middle = (ay + entry) / 2;
      path = `M${ax} ${ay}C${ax} ${middle} ${bx} ${middle} ${bx} ${entry}V${by}`;
      if (edge.type === 'parent-child') path += 'm-4 -14l4 7l4 -7';
    }
    return { ...edge, path };
  });
}

function radialPath({ from, to }: Edge) {
  if (from.y === to.y) {
    const side = Math.sign(to.x - from.x) * cardWidth / 2;
    if (Math.abs(to.x - from.x) <= stepX) return `M${from.x + side} ${from.y}H${to.x - side}`;
    const edge = from.y - cardHeight / 2;
    return `M${from.x} ${edge}v-18H${to.x}V${edge}`;
  }
  const sign = to.y > from.y ? 1 : -1;
  const start = from.y + sign * cardHeight / 2;
  const end = to.y - sign * cardHeight / 2;
  const middle = (start + end) / 2;
  return `M${from.x} ${start}C${from.x} ${middle} ${to.x} ${middle} ${to.x} ${end}`;
}

export function familyDiagram(tree: Branch, radial: boolean, neighbours: ReturnType<typeof familyIndex>) {
  const root: Node = { branch: tree, x: 0, y: 0 };
  const { nodes, edges } = radial ? {
    nodes: radialNodes(root),
    edges: [] as Edge[],
  } : generationNodes(root, neighbours);
  if (radial) {
    for (const node of nodes) {
      if (node.parent) edges.push({ key: node.branch.key, from: node.parent, to: node, type: linkType(node.branch.relation) });
    }
  } else {
    assignTracks(nodes, edges);
  }
  const minX = Math.min(...nodes.map(n => n.x)) - cardWidth / 2 - 28;
  const minY = Math.min(...nodes.map(n => n.y - cardHeight / 2 - 32),
    ...edges.map(edge => edge.from.y - cardHeight / 2 - (edge.track ?? 0) * trackSpacing - 12));
  for (const node of nodes) {
    node.x -= minX;
    node.y -= minY;
  }
  return {
    nodes,
    wires: radial ? edges.map(edge => ({ ...edge, path: radialPath(edge) })) : generationWires(edges),
    width: Math.max(...nodes.map(n => n.x)) + cardWidth / 2 + 28,
    height: Math.max(...nodes.map(n => n.y)) + cardHeight / 2 + 32,
  };
}
