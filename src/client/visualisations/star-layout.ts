import { Color, Vector3 } from 'three';
import { arrange, type Basis, type Group } from './arrangements';
import type { VisualPerson, VisualisationSnapshot } from '../../shared/visualisation-contracts';

export interface StarCluster extends Group {
  centre: Vector3;
  radius: number;
  colour: Color;
}

export function starLayout(people: VisualPerson[], data: VisualisationSnapshot, basis: Basis) {
  const source = arrange(people, data, basis);
  const family = basis === 'Family connections';
  const palette = ['#ffc285', '#66d4ff', '#aa93ff', '#79dfeb', '#ffab9a', '#71a8ff'];
  const clusters = new Map<string, StarCluster>();
  source.groups.forEach((group, i) => {
    const r = source.groups.length < 2 ? 0 : Math.sqrt((i + 0.55) / source.groups.length);
    const theta = ((i % 3) * Math.PI * 2) / 3 + r * 4.2 + Math.sin(i * 2.36) * 0.12;
    const centre = new Vector3(
      Math.cos(theta) * r * 1.55,
      Math.sin(theta) * r * 0.76 + Math.cos(theta) * r * 0.24,
      Math.sin(theta + 0.3) * r * 0.52,
    );
    clusters.set(group.id, {
      ...group,
      centre,
      radius: 0,
      colour: new Color(palette[family ? Math.floor(r * 9) % palette.length : i % palette.length]),
    });
  });
  const positions = new Float32Array(people.length * 3);
  const colours = new Float32Array(people.length * 3);
  const index = new Map<string, number>();
  const position = new Vector3();
  source.stars.forEach((star, i) => {
    index.set(star.person.id, i);
    position.set(0, 0, 0);
    const groups = star.groups.map((id) => clusters.get(id)!);
    const jitter = new Vector3(star.x, star.y, star.z);
    for (const group of groups) {
      position.addScaledVector(group.centre, 1 / groups.length);
      const original = source.anchors.get(group.id)!;
      jitter.x -= original.x / groups.length;
      jitter.y -= original.y / groups.length;
      jitter.z -= original.z / groups.length;
    }
    // Keep distinct records scattered around their common (or shared-membership) anchor.
    const spread = family ? 1.75 : 1.1;
    position.addScaledVector(jitter, spread).toArray(positions, i * 3);
    const colour = groups.length > 1 ? new Color('#ffdb93') : groups[0].colour;
    colour.toArray(colours, i * 3);
    for (const group of groups) group.radius = Math.max(group.radius, group.centre.distanceTo(position));
  });
  return { positions, colours, index, clusters, stars: source.stars };
}
export type StarLayout = ReturnType<typeof starLayout>;
