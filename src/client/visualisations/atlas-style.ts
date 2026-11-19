import type { FeatureCollection, LineString, Point } from 'geojson';
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl';
import type { GeographicGroups, Pair } from './geography-model';
import { highlightedCount } from './workspace';

type PointData = FeatureCollection<Point>;
type Lines = FeatureCollection<LineString>;
export const emptyPoints: PointData = { type: 'FeatureCollection', features: [] };
const emptyLines: Lines = { type: 'FeatureCollection', features: [] };
export const pairKey = (p: Pair) => p.from.label + '|' + p.to.label;
export function atlasPoints(groups: GeographicGroups, highlighted?: ReadonlySet<string>): PointData {
  return {
    type: 'FeatureCollection',
    features: groups.places.map(({ place, ids }) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [place.lon, place.lat] },
      properties: {
        label: place.label, name: place.label.split(',')[0], count: ids.length, kind: place.kind,
        carried: highlightedCount(ids, highlighted),
      },
    })),
  };
}

// Interpolate along the sphere and unwrap longitudes at the date line.
function connection(pair: Pair): number[][] {
  const rad = Math.PI / 180;
  function vector(lon: number, lat: number) {
    return [
      Math.cos(lat * rad) * Math.cos(lon * rad),
      Math.cos(lat * rad) * Math.sin(lon * rad),
      Math.sin(lat * rad),
    ];
  }
  const a = vector(pair.from.lon, pair.from.lat),
    b = vector(pair.to.lon, pair.to.lat);
  const angle = Math.acos(
    Math.max(
      -1,
      Math.min(
        1,
        a.reduce((sum, x, i) => sum + x * b[i], 0),
      ),
    ),
  );
  const steps = Math.max(2, Math.ceil(angle * 28));
  let longitude = pair.from.lon;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const v = a.map((x, j) => x * Math.sin((1 - t) * angle) + b[j] * Math.sin(t * angle));
    const raw = Math.atan2(v[1], v[0]) / rad;
    longitude += ((raw - longitude + 540) % 360) - 180;
    return [longitude, Math.atan2(v[2], Math.hypot(v[0], v[1])) / rad];
  });
}
export function atlasLines(groups: GeographicGroups, selected: string): Lines {
  const pairs = groups.pairs.filter((p) => p.from.lon !== p.to.lon || p.from.lat !== p.to.lat);
  const active = pairs.find((p) => pairKey(p) === selected);
  // Give each destination country one visible connection before filling spare slots.
  const countries = new Set<string>();
  const firstByCountry = pairs.filter((p) => {
    if (countries.has(p.to.country)) return false;
    countries.add(p.to.country);
    return true;
  });
  const shown = [...new Set([...firstByCountry, ...pairs])].slice(0, 24);
  if (active && !shown.includes(active)) shown.push(active);
  return {
    type: 'FeatureCollection',
    features: shown.map((p) => ({
      type: 'Feature',
      properties: { key: pairKey(p), active: p === active },
      geometry: { type: 'LineString', coordinates: connection(p) },
    })),
  };
}

export function atlasStyle(): StyleSpecification {
  const count: ExpressionSpecification = ['coalesce', ['get', 'people'], ['get', 'count']];
  const radius: ExpressionSpecification = ['interpolate', ['linear'], count, 1, 4, 50, 6.2, 500, 10, 2500, 14];
  const labels = { 'text-color': '#fff5dc', 'text-halo-color': '#1b3436', 'text-halo-width': 1.6 };
  return {
    version: 8,
    projection: { type: 'globe' },
    sky: {
      'sky-color': '#071822',
      'horizon-color': '#649b9a',
      'fog-color': '#b7c6bc',
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.92, 4, 0.12, 6, 0],
      'sky-horizon-blend': 0.12,
      'fog-ground-blend': 0.06,
    },
    sources: {
      relief: {
        type: 'raster',
        tiles: [location.origin + '/atlas/relief/{z}/{x}/{y}.jpg'],
        tileSize: 256,
        maxzoom: 3,
      },
      countries: { type: 'geojson', data: '/atlas/countries.geojson' },
      countryLabels: { type: 'geojson', data: '/atlas/country-labels.geojson' },
      water: { type: 'geojson', data: '/atlas/water.geojson' },
      rivers: { type: 'geojson', data: '/atlas/rivers.geojson' },
      districts: { type: 'geojson', data: '/atlas/districts.geojson' },
      towns: { type: 'geojson', data: '/atlas/places.geojson' },
      residences: {
        type: 'geojson',
        data: emptyPoints,
        cluster: true,
        clusterRadius: 34,
        clusterMaxZoom: 7,
        clusterProperties: { people: ['+', ['get', 'count']], carried: ['+', ['get', 'carried']] },
      },
      arcs: { type: 'geojson', data: emptyLines },
      focus: { type: 'geojson', data: emptyPoints },
    },
    layers: [
      { id: 'ocean', type: 'background', paint: { 'background-color': '#477984' } },
      {
        id: 'terrain',
        type: 'raster',
        source: 'relief',
        paint: {
          'raster-saturation': -0.22,
          'raster-contrast': 0.16,
          'raster-brightness-max': 0.96,
          'raster-opacity': ['interpolate', ['linear'], ['zoom'], 1, 0.83, 4, 0.82, 7, 0.24, 9, 0],
          'raster-fade-duration': 0,
        },
      },
      {
        id: 'local-land',
        type: 'fill',
        source: 'countries',
        minzoom: 4,
        paint: {
          'fill-color': '#819c81',
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0, 7, 0.66, 9, 0.9],
        },
      },
      {
        id: 'borders',
        type: 'line',
        source: 'countries',
        paint: {
          'line-color': '#ffffdd',
          'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.45, 6, 1.25],
          'line-opacity': 0.62,
        },
      },
      {
        id: 'lakes',
        type: 'fill',
        source: 'water',
        minzoom: 3,
        paint: { 'fill-color': '#4b869a', 'fill-opacity': 0.84, 'fill-outline-color': '#b4d0d0' },
      },
      {
        id: 'rivers',
        type: 'line',
        source: 'rivers',
        minzoom: 4,
        paint: { 'line-color': '#4a8599', 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1, 8, 2.8] },
      },
      {
        id: 'district-fill',
        type: 'fill',
        source: 'districts',
        minzoom: 5,
        paint: { 'fill-color': '#356a58', 'fill-opacity': 0.12 },
      },
      {
        id: 'district-line',
        type: 'line',
        source: 'districts',
        minzoom: 5,
        paint: { 'line-color': '#fbedd1', 'line-width': 1.5, 'line-dasharray': [3, 2] },
      },
      {
        id: 'district-focus',
        type: 'fill',
        source: 'districts',
        filter: ['==', 'name', ''],
        paint: { 'fill-color': '#efb759', 'fill-opacity': 0.37 },
      },
      {
        id: 'district-focus-line',
        type: 'line',
        source: 'districts',
        filter: ['==', 'name', ''],
        paint: { 'line-color': '#ffe0a0', 'line-width': 3 },
      },
      {
        id: 'links',
        type: 'line',
        source: 'arcs',
        paint: {
          'line-color': ['case', ['get', 'active'], '#fff5b0', '#f6cf8c'],
          'line-width': ['case', ['get', 'active'], 3.3, 1.45],
          'line-opacity': [
            'interpolate',
            ['linear'],
            ['zoom'],
            3,
            ['case', ['get', 'active'], 1, 0.78],
            7,
            ['case', ['get', 'active'], 1, 0.25],
            9,
            ['case', ['get', 'active'], 1, 0.08],
          ],
        },
      },
      {
        id: 'settlement-points',
        type: 'circle',
        source: 'towns',
        minzoom: 8,
        filter: ['>=', ['zoom'], ['case', ['==', ['get', 'rank'], 9], 10, 8]],
        paint: {
          'circle-radius': 2.5,
          'circle-color': '#f4e9c8',
          'circle-stroke-color': '#36574e',
          'circle-stroke-width': 1,
        },
      },
      {
        id: 'context-label',
        type: 'symbol',
        source: 'towns',
        minzoom: 3,
        filter: ['>=', ['zoom'], ['case', ['==', ['get', 'rank'], 9], 10, 3]],
        layout: {
          'text-field': ['get', 'name'],
          'text-size': 12,
          'text-offset': [0, 0.45],
          'text-anchor': 'top',
          'symbol-sort-key': ['get', 'rank'],
          'text-font': ['Arial'],
          'text-padding': 7,
        },
        paint: labels,
      },
      {
        id: 'country-label',
        type: 'symbol',
        source: 'countryLabels',
        minzoom: 2.9,
        maxzoom: 7,
        layout: {
          'text-field': ['upcase', ['get', 'name']],
          'text-size': 11,
          'text-letter-spacing': 0.12,
          'text-font': ['Arial'],
          'text-padding': 15,
        },
        paint: labels,
      },
      {
        id: 'residence-glow',
        type: 'circle',
        source: 'residences',
        paint: {
          'circle-radius': ['+', radius, 5],
          'circle-color': '#193e45',
          'circle-opacity': 0.48,
          'circle-blur': 0.5,
        },
      },
      {
        id: 'residence',
        type: 'circle',
        source: 'residences',
        paint: {
          'circle-radius': radius,
          'circle-color': ['case', ['has', 'cluster_id'], '#176563', '#e9b65f'],
          'circle-stroke-color': '#ffefce',
          'circle-stroke-width': 1.35,
        },
      },
      {
        id: 'residence-carried-share',
        type: 'circle',
        source: 'residences',
        filter: ['>', ['get', 'carried'], 0],
        paint: {
          'circle-radius': ['*', radius, ['^', ['/', ['number', ['get', 'carried']], count], 0.5]],
          'circle-color': '#75eeff',
        },
      },
      {
        id: 'cluster-count',
        type: 'symbol',
        source: 'residences',
        filter: ['has', 'cluster_id'],
        layout: {
          'text-field': ['to-string', ['get', 'people']],
          'text-font': ['Arial'],
          'text-size': 10,
          'text-anchor': 'bottom',
          'text-offset': [0, -1.05],
          'text-allow-overlap': false,
        },
        paint: labels,
      },
      {
        id: 'place-label',
        type: 'symbol',
        source: 'residences',
        filter: ['!', ['has', 'cluster_id']],
        minzoom: 3,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Arial'],
          'text-size': 13,
          'text-anchor': 'left',
          'text-offset': [0.75, 0],
          'text-padding': 4,
        },
        paint: labels,
      },
      {
        id: 'focus-halo',
        type: 'circle',
        source: 'focus',
        paint: {
          'circle-radius': 16,
          'circle-color': '#eaba68',
          'circle-opacity': 0.25,
          'circle-stroke-color': '#ffe5a1',
          'circle-stroke-width': 2,
        },
      },
      {
        id: 'focus-label',
        type: 'symbol',
        source: 'focus',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Arial'],
          'text-size': 15,
          'text-offset': [0, 1.2],
          'text-anchor': 'top',
          'text-allow-overlap': true,
        },
        paint: labels,
      },
    ],
  };
}
