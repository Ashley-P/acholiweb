import type { VisualPerson, VisualisationSnapshot } from '../../shared/visualisation-contracts';
import type { FamilyConnection } from '../../shared/contracts';

export type RecordedRoute = ReadonlyArray<Pick<FamilyConnection['path'][number], 'id' | 'via'>>;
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
export const responsiveViews: readonly ViewName[] = ['Comparisons', 'World map', 'Family explorer'];
export type GroupMode = 'highlight' | 'only';
type Group = { title: string; ids: ReadonlySet<string>; projectionId: string };
type InspectedGroup = Group & { detail?: string };
export type CarriedGroup = Group & {
  mode: GroupMode; anonymousIds: ReadonlySet<string>; lostMembers?: boolean;
};

export function revalidateGroup(group: CarriedGroup, data: VisualisationSnapshot): CarriedGroup {
  if (group.projectionId === data.projectionId) return group;
  const eligible = data.people.filter((p) => group.ids.has(p.id) &&
    (!p.identityHidden || group.anonymousIds.has(p.id)));
  return {
    ...group,
    title: 'Carried group',
    ids: new Set(eligible.map((p) => p.id)),
    anonymousIds: new Set(eligible.filter((p) => p.identityHidden).map((p) => p.id)),
    projectionId: data.projectionId,
    lostMembers: group.lostMembers || eligible.length < group.ids.size,
  };
}

export function highlightedCount(ids: Iterable<string>, highlighted: ReadonlySet<string> | undefined) {
  let count = 0;
  if (highlighted?.size) for (const id of ids) if (highlighted.has(id)) count++;
  return count;
}

export function highlightedLabel(count: number) {
  return count ? count.toLocaleString() + ' highlighted' : '';
}

export function highlightedSuffix(ids: Iterable<string>, highlighted?: ReadonlySet<string>) {
  const count = highlightedCount(ids, highlighted);
  return count ? ' · ' + highlightedLabel(count) : '';
}

export interface ViewProps {
  view: ViewName;
  data: VisualisationSnapshot;
  people: VisualPerson[];
  highlighted?: ReadonlySet<string>;
  groupOnly?: boolean;
  carrying?: boolean;
  selectedId: string;
  visitorPersonId?: string;
  recordedRoute?: RecordedRoute;
  recordedRouteUnavailable?: boolean;
  findSequence?: number;
  selectPerson: (id: string) => void;
  clearInspection: () => void;
  inspectGroup: (title: string, ids: string[], detail?: string) => void;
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
  recordedRoute?: RecordedRoute;
  inspection?: InspectedGroup;
  carried?: CarriedGroup;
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
