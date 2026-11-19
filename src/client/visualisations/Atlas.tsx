import { useEffect, useMemo, useRef, useState } from 'react';
import { LngLatBounds, Map as AtlasMap, setWorkerCount, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { atlasLines, atlasPoints, atlasStyle, emptyPoints, pairKey } from './atlas-style';
import { geographicGroups, lookup, type GeographicGroups } from './geography-model';
import { highlightedSuffix, type ViewProps } from './workspace';
import './atlas.css';

type Camera = [longitude: number, latitude: number, zoom: number, bearing: number, pitch: number];
type Frame = { camera: Camera; subject: string; personId?: string };
const regions = {
  'Northern Uganda': {
    camera: [32.62, 3.0, 7.05, 0, 0] as Camera,
    contains: (lon: number, lat: number) => lon >= 30 && lon <= 35 && lat >= 2 && lat <= 4.5,
  },
  Europe: {
    camera: [11.3, 51.8, 4.05, 0, 0] as Camera,
    contains: (lon: number, lat: number) => lon >= -25 && lon <= 35 && lat >= 38 && lat <= 67,
  },
};
const home = (height: number, width: number): Camera => [
  32,
  10,
  Math.max(0.55, Math.min(3.5, Math.log2(Math.min(height * 0.84, width * 0.82) / 160))),
  0,
  0,
];
const cameraOf = (map: AtlasMap): Camera => [
  map.getCenter().lng,
  map.getCenter().lat,
  map.getZoom(),
  map.getBearing(),
  map.getPitch(),
];
const cameraOptions = ([lon, lat, zoom, bearing, pitch]: Camera) => ({
  center: [lon, lat] as [number, number],
  zoom,
  bearing,
  pitch,
});
function readCamera(raw?: string) {
  if (!raw) return;
  const values = raw.split(',').map(Number);
  if (values.length === 5 && values.every(Number.isFinite)) return values as Camera;
}
function readHistory(raw?: string): Frame[] {
  try {
    return JSON.parse(raw || '[]');
  } catch {
    return [];
  }
}
function coverageGroups(groups: GeographicGroups) {
  return [
    ['Unmapped residences', groups.unmapped],
    ['Residence unavailable', groups.unavailable],
    ['Unmapped endpoint pairs', groups.unresolvedPairs],
    ['Endpoint unavailable', groups.incompletePairs],
  ] as const;
}
function endpointSubject(key: string) {
  return key.includes('|') || key === 'Unmapped endpoint pairs' || key === 'Endpoint unavailable';
}
function resolveSubject(key: string, groups: GeographicGroups) {
  const coverage = coverageGroups(groups).find(([title]) => title === key);
  if (coverage) return { title: coverage[0], ids: coverage[1] };
  if (key.startsWith('cluster:')) {
    const names = new Set(key.slice(8).split(';'));
    const members = groups.places.filter((g) => names.has(g.place.label));
    if (!members.length) return;
    const first = members[0].place.label.split(',')[0];
    return {
      title: first + (members.length > 1 ? ' and ' + (members.length - 1) + ' nearby places' : ''),
      ids: members.flatMap((g) => g.ids),
    };
  }
  const region = regions[key as keyof typeof regions];
  if (region)
    return {
      title: key,
      ids: groups.places.filter(({ place }) => region.contains(place.lon, place.lat)).flatMap((g) => g.ids),
    };
  const place = groups.places.find((g) => g.place.label === key);
  if (place) return { title: place.place.label, ids: place.ids };
  const pair = groups.pairs.find((p) => pairKey(p) === key);
  if (pair) return { title: pair.from.label + ' → ' + pair.to.label, ids: pair.ids };
}
setWorkerCount(1);
setWorkerUrl(workerUrl);

export function Atlas(props: ViewProps) {
  const { settings, setting, people, highlighted } = props;
  const endpoint = settings.endpoint === 'birthplace' ? 'birthplace' : 'homeArea';
  const groups = useMemo(() => geographicGroups(people, endpoint), [people, endpoint]);
  const points = useMemo(() => atlasPoints(groups, highlighted), [groups, highlighted]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tools, setTools] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<AtlasMap | null>(null);
  const pending = useRef(0);
  const subject = settings.atlasSubject || '';
  const frame = resolveSubject(subject, groups);
  const focused = (frame && lookup(subject)) || groups.pairs.find((p) => pairKey(p) === subject)?.to;
  const person = people.find((p) => p.id === props.selectedId);
  const personPlace = lookup(person?.residence ?? null);
  const highlight = personPlace || focused;
  const latest = useRef({ props, groups, subject });
  latest.current = { props, groups, subject };
  const lastId = useRef(props.selectedId);
  const lastReset = useRef(props.resetKey);
  const record = (map: AtlasMap, personId = latest.current.props.selectedId) => {
    const { props, subject } = latest.current;
    const history = readHistory(props.settings.atlasHistory);
    props.setting(
      'atlasHistory',
      JSON.stringify([...history.slice(-15), { camera: cameraOf(map), subject, personId }]),
    );
  };
  function fly(map: AtlasMap, camera: Camera) {
    const options = cameraOptions(camera);
    if (latest.current.props.paused) map.jumpTo(options);
    else map.flyTo({ ...options, duration: 1050, essential: false });
  }
  function navigate(key: string, camera: Camera) {
    const map = mapRef.current;
    if (!map) return;
    pending.current++;
    record(map);
    const { props, groups } = latest.current;
    const target = resolveSubject(key, groups);
    props.setting('atlasSubject', key);
    if (target) props.inspectGroup(target.title, target.ids);
    else props.clearInspection();
    fly(map, camera);
  }
  async function openPlace(key: string) {
    const place = lookup(key);
    const map = mapRef.current;
    if (!place || !map) return;
    let destination: Camera = [place.lon, place.lat, 8.6, 0, 0];
    if (place.country === 'Uganda' && (place.kind === 'district' || place.label === 'Gulu City, Uganda')) {
      const seq = ++pending.current;
      const source = map.getSource<GeoJSONSource>('districts');
      const areas = await source?.getData();
      if (
        seq !== pending.current ||
        mapRef.current !== map ||
        !latest.current.groups.places.some((g) => g.place.label === key)
      )
        return;
      if (areas?.type === 'FeatureCollection') {
        const feature = areas.features.find((f) => f.properties?.name === place.label.split(',')[0]);
        const geometry = feature?.geometry;
        if (geometry?.type === 'Polygon' || geometry?.type === 'MultiPolygon') {
          const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
          const extent = new LngLatBounds();
          for (const ring of rings) for (const [lon, lat] of ring) extent.extend([lon, lat]);
          const fit = map.cameraForBounds(extent, {
            padding: Math.min(132, Math.max(65, map.getCanvas().clientHeight * 0.13)),
            maxZoom: 12,
          });
          if (fit?.center && 'lng' in fit.center)
            destination = [fit.center.lng, fit.center.lat, fit.zoom ?? 8.6, 0, 0];
        }
      }
    }
    navigate(key, destination);
  }
  function back() {
    const map = mapRef.current;
    const history = readHistory(settings.atlasHistory);
    const prior = history.pop();
    if (!map || !prior) return;
    pending.current++;
    setting('atlasHistory', JSON.stringify(history));
    const previous = resolveSubject(prior.subject, groups);
    setting('atlasSubject', previous ? prior.subject : '');
    const person = people.find((p) => p.id === prior.personId);
    // Back restores the saved camera. Skip the finder flight for this selection.
    if (person) {
      lastId.current = person.id;
      props.selectPerson(person.id);
    } else if (previous) props.inspectGroup(previous.title, previous.ids);
    else props.clearInspection();
    fly(map, prior.camera);
  }
  function openPair(key: string) {
    const map = mapRef.current,
      pair = groups.pairs.find((p) => pairKey(p) === key);
    if (!map || !pair) return;
    const west = pair.from.lon,
      east = west + ((pair.to.lon - west + 540) % 360) - 180;
    const bounds = map.cameraForBounds(
      [
        [Math.min(west, east), Math.min(pair.from.lat, pair.to.lat)],
        [Math.max(west, east), Math.max(pair.from.lat, pair.to.lat)],
      ],
      { padding: 70, maxZoom: 8 },
    );
    const centre = bounds?.center;
    if (centre && 'lng' in centre) navigate(key, [centre.lng, centre.lat, bounds.zoom ?? 3, 0, 0]);
    else navigate(key, [pair.to.lon, pair.to.lat, 4, 0, 0]);
  }
  const clickPair = useRef(openPair);
  clickPair.current = openPair;
  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let map: AtlasMap;
    try {
      map = new AtlasMap({
        container,
        style: atlasStyle(),
        ...cameraOptions(
          readCamera(latest.current.props.settings.camera) ||
            home(container.clientHeight, container.clientWidth),
        ),
        minZoom: 0.2,
        maxZoom: 12,
        maxPitch: 45,
        attributionControl: false,
        canvasContextAttributes: { antialias: true },
        dragRotate: false,
        pitchWithRotate: false,
        pixelRatio: Math.min(devicePixelRatio, 1.5),
      });
    } catch {
      setFailed(true);
      return;
    }
    mapRef.current = map;
    const canvas = map.getCanvas();
    canvas.setAttribute('aria-label', 'Rotatable 3D residence globe');
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(container);
    map.on('load', () => setReady(true));
    map.on('movestart', () => {
      delete container.dataset.settledSubject;
    });
    map.on('idle', () => {
      if (!map.getLayer('residence')) return;
      const features = map.queryRenderedFeatures({ layers: ['residence', 'focus-halo', 'context-label'] });
      const places = features.filter((feature) => feature.layer.id === 'residence').length;
      container.dataset.renderedPlaces = String(places);
      container.dataset.renderedSettlements = String(
        features.filter((feature) => feature.layer.id === 'context-label').length,
      );
      const key = latest.current.subject;
      const selected = lookup(key) || latest.current.groups.pairs.find((p) => pairKey(p) === key)?.to;
      const focused = features.some(
        (feature) =>
          feature.layer.id === 'focus-halo' && feature.properties.name === selected?.label.split(',')[0],
      );
      if (places && (!selected || focused)) container.dataset.settledSubject = key || 'World overview';
      else delete container.dataset.settledSubject;
    });
    const lost = () => setFailed(true);
    canvas.addEventListener('webglcontextlost', lost);
    map.on('moveend', () => latest.current.props.setting('camera', cameraOf(map).join(',')));
    map.on('click', async (e) => {
      if (!map.getLayer('residence')) return;
      const feature = map.queryRenderedFeatures(e.point, { layers: ['residence'] })[0];
      if (!feature) {
        const link = map.queryRenderedFeatures(e.point, { layers: ['links'] })[0];
        if (link) clickPair.current(String(link.properties.key));
        return;
      }
      if (!feature.properties.cluster) {
        openPlace(String(feature.properties.label));
        return;
      }
      if (feature.geometry.type !== 'Point') return;
      const [lon, lat] = feature.geometry.coordinates;
      const source = map.getSource<GeoJSONSource>('residences')!;
      const seq = ++pending.current;
      const snapshot = latest.current.groups;
      const id = Number(feature.properties.cluster_id);
      try {
        const [zoom, leaves] = await Promise.all([
          source.getClusterExpansionZoom(id),
          source.getClusterLeaves(id, Number(feature.properties.point_count), 0),
        ]);
        if (seq !== pending.current || mapRef.current !== map || latest.current.groups !== snapshot) return;
        const labels = leaves.map((leaf) => String(leaf.properties?.label)).sort();
        navigate('cluster:' + labels.join(';'), [
          lon,
          lat,
          Math.min(9, Math.max(zoom + 0.35, map.getZoom() + 1)),
          0,
          0,
        ]);
      } catch {
        // A filter or a newer landing can replace this source while its worker resolves the cluster.
        return;
      }
    });
    map.on('mousemove', (e) => {
      if (map.getLayer('residence'))
        canvas.style.cursor = map.queryRenderedFeatures(e.point, { layers: ['residence', 'links'] }).length
          ? 'pointer'
          : '';
    });
    return () => {
      pending.current++;
      resize.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      mapRef.current = null;
      map.remove();
    };
  }, [failed]);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.getSource<GeoJSONSource>('residences')?.setData(points);
  }, [ready, points]);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.getSource<GeoJSONSource>('arcs')?.setData(atlasLines(groups, subject));
    map.setLayoutProperty('links', 'visibility', settings.arcs === 'off' ? 'none' : 'visible');
  }, [ready, groups, subject, settings.arcs]);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.getSource<GeoJSONSource>('focus')?.setData(
      highlight
        ? {
            type: 'FeatureCollection',
            features: [
              {
                type: 'Feature',
                geometry: { type: 'Point', coordinates: [highlight.lon, highlight.lat] },
                properties: { name: highlight.label.split(',')[0] },
              },
            ],
          }
        : emptyPoints,
    );
    // Only matched Uganda reference areas have verified outlines in the local edition.
    const district =
      highlight?.country === 'Uganda' &&
      (highlight.kind === 'district' || highlight.label === 'Gulu City, Uganda')
        ? highlight.label.split(',')[0]
        : '';
    for (const id of ['district-focus', 'district-focus-line']) map.setFilter(id, ['==', 'name', district]);
    map.setFilter('place-label', [
      'all',
      ['!', ['has', 'cluster_id']],
      ['!=', ['get', 'label'], highlight?.label ?? ''],
    ]);
    if (props.selectedId && lastId.current !== props.selectedId) {
      record(map, lastId.current);
      if (personPlace) fly(map, [personPlace.lon, personPlace.lat, 8, 0, 0]);
    }
    lastId.current = props.selectedId;
  }, [ready, highlight, personPlace, props.selectedId]);
  useEffect(() => {
    if (props.paused) mapRef.current?.stop();
  }, [props.paused]);
  useEffect(() => {
    if (lastReset.current === props.resetKey) return;
    lastReset.current = props.resetKey;
    const map = mapRef.current,
      el = host.current;
    if (map && el) {
      pending.current++;
      setting('atlasHistory', '[]');
      setting('atlasSubject', '');
      props.clearInspection();
      fly(map, home(el.clientHeight, el.clientWidth));
    }
  }, [props.resetKey]);
  if (failed)
    return (
      <div className="atlas-fallback">
        <h2>3D globe unavailable</h2>
        <p>Explore recorded residences on the offline World map.</p>
        <button onClick={() => props.go('World map')}>Open World map</button>
      </div>
    );
  const mapped = people.length - groups.unavailable.length - groups.unmapped.length;
  return (
    <section className="atlas" aria-label="Residence atlas">
      <div className="atlas-map" ref={host} data-atlas-ready={ready} data-camera={settings.camera || ''} />
      <div className="atlas-navigate" aria-label="Atlas navigation">
        <button disabled={!readHistory(settings.atlasHistory).length} onClick={back}>
          ← Back
        </button>
        {Object.entries(regions).map(([key, region]) => (
          <button key={key} onClick={() => navigate(key, region.camera)} aria-pressed={subject === key}>
            {key}
          </button>
        ))}
      </div>
      <div className="atlas-instruments">
        {tools && (
          <div className="atlas-menu">
            <label>
              Inspect residence
              <select
                value={groups.places.some((g) => g.place.label === subject) ? subject : ''}
                onChange={(e) => openPlace(e.target.value)}
              >
                <option value="">Choose a place</option>
                {groups.places.map((g) => (
                  <option key={g.place.label} value={g.place.label}>
                    {g.place.label} · {g.ids.length}{highlightedSuffix(g.ids, highlighted)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Globe endpoints
              <select
                value={endpoint}
                onChange={(e) => {
                  setting('endpoint', e.target.value);
                  if (endpointSubject(subject)) {
                    setting('atlasSubject', '');
                    props.clearInspection();
                  }
                }}
              >
                <option value="homeArea">Home area → residence</option>
                <option value="birthplace">Birthplace → residence</option>
              </select>
            </label>
            <label>
              Inspect endpoint pair
              <select
                value={groups.pairs.some((p) => pairKey(p) === subject) ? subject : ''}
                onChange={(e) => openPair(e.target.value)}
              >
                <option value="">Choose a pair</option>
                {groups.pairs.map((p) => (
                  <option value={pairKey(p)} key={pairKey(p)}>
                    {p.from.label} → {p.to.label} · {p.ids.length}{highlightedSuffix(p.ids, highlighted)}
                  </option>
                ))}
              </select>
            </label>
            <label className="atlas-check">
              <input
                type="checkbox"
                checked={settings.arcs !== 'off'}
                onChange={(e) => setting('arcs', e.target.checked ? 'on' : 'off')}
              />{' '}
              Show recorded endpoint arcs
            </label>
            <p>
              Up to 24 connections are drawn across destination countries, plus the selected pair. Arcs join
              recorded endpoints. Travel routes are unknown.
            </p>
            <div className="atlas-missing">
              {coverageGroups(groups).map(([label, ids]) => (
                <button
                  key={label}
                  disabled={!ids.length}
                  onClick={() => {
                    if (mapRef.current) record(mapRef.current);
                    setting('atlasSubject', label);
                    props.inspectGroup(label, ids);
                  }}
                >
                  {label} · {ids.length}{highlightedSuffix(ids, highlighted)}
                </button>
              ))}
            </div>
          </div>
        )}
        <button aria-expanded={tools} onClick={() => setTools(!tools)}>
          Atlas controls {tools ? '−' : '+'}
        </button>
        <span className="atlas-coverage">{mapped.toLocaleString()} mapped</span>
      </div>
      <div className="atlas-zoom">
        <button
          aria-label="Zoom in"
          onClick={() => mapRef.current?.zoomIn({ duration: props.paused ? 0 : 300 })}
        >
          +
        </button>
        <button
          aria-label="Zoom out"
          onClick={() => mapRef.current?.zoomOut({ duration: props.paused ? 0 : 300 })}
        >
          −
        </button>
      </div>
      <details className="atlas-credit">
        <summary>Map credits</summary>
        <p>
          World boundaries and water · Natural Earth. Earth imagery · NASA Earth Observatory / Reto Stöckli.
          Uganda boundaries · <a href="https://github.com/kakandemanwell/uganda">uganda-locale</a>. Place
          references · <a href="https://www.geonames.org/">GeoNames</a>. Uganda boundaries and GeoNames
          references · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Reference locations
          are approximate.
        </p>
      </details>
      <div className="atlas-location" aria-live="polite">
        {personPlace?.label || frame?.title || 'World overview'}
      </div>
    </section>
  );
}
