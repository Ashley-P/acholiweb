import places from './reference-places.json';
import land from './world-land.json';
import type { VisualPerson } from '../../shared/visualisation-contracts';

export type Place = (typeof places)[number];
export interface PlaceGroup {
  place: Place;
  ids: string[];
}
export interface Pair {
  from: Place;
  to: Place;
  ids: string[];
}
export type Endpoint = 'homeArea' | 'birthplace';

const normalise = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
const catalogue = new Map(places.map((place) => [normalise(place.label), place]));
export const lookup = (value: string | null) => (value ? catalogue.get(normalise(value)) : undefined);
export const landPaths = land.map(({ code, rings }) => ({
  code,
  path: rings
    .map((ring) => ring.map(([lon, lat], i) => (i ? 'L' : 'M') + lon + ',' + -lat).join('') + 'Z')
    .join(''),
}));

export function geographicGroups(people: VisualPerson[], endpoint: Endpoint) {
  const byPlace = new Map<string, PlaceGroup>();
  const byCountry = new Map<string, { code: string; name: string; ids: string[]; places: Place[] }>();
  const pairs = new Map<string, Pair>();
  const unmapped: string[] = [],
    unavailable: string[] = [],
    incompletePairs: string[] = [],
    unresolvedPairs: string[] = [];
  for (const person of people) {
    const place = lookup(person.residence);
    if (place) {
      if (!byPlace.has(place.label)) {
        byPlace.set(place.label, { place, ids: [] });
        if (!byCountry.has(place.country))
          byCountry.set(place.country, { code: place.code, name: place.country, ids: [], places: [] });
        byCountry.get(place.country)!.places.push(place);
      }
      byPlace.get(place.label)!.ids.push(person.id);
      byCountry.get(place.country)!.ids.push(person.id);
    } else (person.residence?.trim() ? unmapped : unavailable).push(person.id);

    const from = lookup(person[endpoint]);
    if (!person[endpoint]?.trim() || !person.residence?.trim()) incompletePairs.push(person.id);
    else if (!from || !place) unresolvedPairs.push(person.id);
    else {
      const key = from.label + '|' + place.label;
      if (!pairs.has(key)) pairs.set(key, { from, to: place, ids: [] });
      pairs.get(key)!.ids.push(person.id);
    }
  }
  const byCount = (a: { ids: string[] }, b: { ids: string[] }) => b.ids.length - a.ids.length;
  return {
    places: [...byPlace.values()].sort(byCount),
    countries: [...byCountry.values()].sort(byCount),
    pairs: [...pairs.values()].sort(byCount),
    unmapped,
    unavailable,
    incompletePairs,
    unresolvedPairs,
  };
}
export type GeographicGroups = ReturnType<typeof geographicGroups>;
