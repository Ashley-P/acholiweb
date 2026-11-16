import type { VisualPerson, VisualisationSnapshot } from '../../shared/visualisation-contracts';
export const views = [
  'Comparisons',
  'World map',
  'Diaspora globe',
  'Family explorer',
  'Community network',
  'Constellations',
  'Community galaxy',
  'Connections flow',
  'Relationship matrix',
] as const;
export type ViewName = (typeof views)[number];
export interface ViewProps {
  view: ViewName;
  data: VisualisationSnapshot;
  people: VisualPerson[];
  selectedId: string;
  selectPerson: (id: string) => void;
  clearInspection: () => void;
  inspectGroup: (title: string, ids: string[]) => void;
  go: (view: ViewName) => void;
  settings: Record<string, string>;
  setting: (key: string, value: string) => void;
  paused: boolean;
  resetKey: number;
}
export interface Filters {
  search: string;
  place: string;
  skill: string;
}
export const emptyFilters: Filters = { search: '', place: '', skill: '' };
export function places(person: VisualPerson) {
  return [person.residence, person.homeArea, person.birthplace].filter((p): p is string => Boolean(p));
}
export function matches(p: VisualPerson, filters: Filters) {
  const query = filters.search.trim().toLowerCase();
  return (
    (!query ||
      [p.id, p.displayName, ...places(p), ...(p.skills || [])].some((s) => s.toLowerCase().includes(query))) &&
    (!filters.place || places(p).includes(filters.place)) &&
    (!filters.skill || p.skills?.includes(filters.skill))
  );
}
export interface Exploration {
  inspection?: { title: string; ids: Set<string>; projectionId: string };
  view: ViewName;
  filters: Filters;
  selectedId: string;
  settings: Partial<Record<ViewName, Record<string, string>>>;
  paused: boolean;
}
export function freshExploration(): Exploration {
  return {
    view: 'Diaspora globe',
    filters: emptyFilters,
    selectedId: '',
    settings: {},
    paused: matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}
