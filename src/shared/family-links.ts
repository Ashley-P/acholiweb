import type { FamilyStep, Relationship } from './contracts';

export interface RelativeStep { id: string; via: FamilyStep }

/** Only recorded parent and spouse links. A sibling can be traced through a shared parent. */
export function recordedFamilyLinks(relationships: Relationship[]) {
  const edges = new Map<string, RelativeStep[]>();
  function append(from: string, id: string, via: FamilyStep) {
    const links = edges.get(from);
    if (links) links.push({ id, via });
    else edges.set(from, [{ id, via }]);
  }
  for (const { type, fromId, toId, status } of relationships) {
    if (type === 'parent') {
      append(toId, fromId, 'Parent');
      append(fromId, toId, 'Child');
    } else {
      const via = status === 'past' ? 'Past spouse' : 'Current spouse';
      append(fromId, toId, via);
      append(toId, fromId, via);
    }
  }
  return edges;
}
