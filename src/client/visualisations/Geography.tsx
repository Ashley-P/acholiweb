import { useEffect, useMemo, useRef, useState } from 'react';
import { geographicGroups, landPaths, type Endpoint, type GeographicGroups, type Place } from './geography-model';
import { createGlobe, startingCamera, type Camera } from './globe-renderer';
import type { ViewProps } from './workspace';
import './geography.css';

type SceneProps = ViewProps & { groups: GeographicGroups };
const personCount = (n: number) => n.toLocaleString() + (n === 1 ? ' person' : ' people');

function Credits() {
  return (
    <details className="geo-credits">
      <summary>Geographic references</summary>
      <p>
        Reference markers identify a city, municipality or district. Map geometry and overseas reference places are
        from <a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</a> (public domain).
        Uganda references are adapted from <a href="https://www.geonames.org/">GeoNames</a>, rounded and labelled
        for this catalogue, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
      </p>
    </details>
  );
}

function Counts({ groups, people, inspectGroup }: SceneProps) {
  const { unmapped, unavailable } = groups;
  return (
    <div className="geo-counts" aria-label="Residence coverage">
      <strong>
        {people.length - unmapped.length - unavailable.length} of {personCount(people.length)} mapped
      </strong>
      <button disabled={!unmapped.length} onClick={() => inspectGroup('Unmapped residences', unmapped)}>
        Unmapped · {unmapped.length}
      </button>
      <button disabled={!unavailable.length} onClick={() => inspectGroup('Residence unavailable', unavailable)}>
        Unavailable · {unavailable.length}
      </button>
    </div>
  );
}
function WorldMap(props: SceneProps) {
  const { groups, settings, setting, inspectGroup } = props;
  const current = groups.countries.find((c) => c.name === settings.country);
  const country = current?.name;
  const visible = groups.places.filter((g) => g.place.country === country);
  const codes = new Map(groups.countries.map((c) => [c.code, c]));
  const frame = useMemo(() => {
    if (!current) return [-180, -90, 360, 180];
    const xs = current.places.map((p) => p.lon),
      ys = current.places.map((p) => -p.lat);
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys);
    const width = Math.max(3.5, (right - left) * 1.35, (bottom - top) * 2.75);
    return [(left + right - width) / 2, (top + bottom - width / 2) / 2, width, width / 2];
  }, [current]);
  function openCountry(name: string) {
    const c = groups.countries.find((c) => c.name === name);
    if (c) {
      setting('country', name);
      inspectGroup(name + ' residences', c.ids);
    }
  }
  const markers = current
    ? visible.map((g) => ({
        place: g.place,
        ids: g.ids,
        name: g.place.label,
        open: () => inspectGroup(g.place.label, g.ids),
      }))
    : groups.countries.map((c) => ({
        place: groups.places.find((g) => g.place.country === c.name)!.place,
        ids: c.ids,
        name: c.name,
        open: () => openCountry(c.name),
      }));
  const map = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(900);
  useEffect(() => {
    const svg = map.current;
    if (!svg) return;
    const observer = new ResizeObserver(() => setWidth(Math.max(1, svg.clientWidth)));
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);
  const scale = frame[2] / width,
    markerScale = Number(settings.markerSize || 1);
  const labelled: { lon: number; lat: number; r: number }[] = [];
  const symbols = markers
    .map((marker) => {
      const { place, ids } = marker;
      const r = scale * markerScale * (7 + Math.min(8, Math.log2(ids.length + 1) * 0.85));
      const label =
        settings.labels !== 'off' &&
        labelled.every((p) => Math.hypot(p.lon - place.lon, p.lat - place.lat) > r + p.r + scale * 3);
      if (label) labelled.push({ lon: place.lon, lat: place.lat, r });
      return { ...marker, label, r: label ? r : Math.max(scale * 3, r * 0.4) };
    })
    .reverse();
  const maxPeople = groups.countries[0]?.ids.length || 1;
  function countryFill(code: string) {
    if (current?.code === code) return '#a4c7ad';
    const total = codes.get(code)?.ids.length;
    if (!total) return '#d6e2d7';
    return 'hsl(154, 23%, ' + (80 - 29 * Math.sqrt(total / maxPeople)) + '%)';
  }
  return (
    <article className="geo-scene">
      <div className="geo-heading">
        <div>
          <h2>{country ? country + ' reference places' : 'Residences by country'}</h2>
          <p>
            {country
              ? 'Select a place to inspect its members.'
              : 'Select a country to explore its recorded places.'}
          </p>
        </div>
        {country && (
          <button className="button secondary" onClick={() => setting('country', '')}>
            World extent
          </button>
        )}
      </div>
      <Counts {...props} />
      <svg
        ref={map}
        className="geo-world"
        viewBox={frame.join(' ')}
        role="group"
        aria-label={country ? 'Reference places in ' + country : 'World residence map'}
      >
        <defs>
          <pattern id="geo-graticule" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M30 0H0V30" fill="none" stroke="#cae1dd" strokeWidth=".3" />
          </pattern>
        </defs>
        <rect x="-180" y="-90" width="360" height="180" fill="url(#geo-graticule)" />
        {landPaths.map(({ code, path }) => {
          const c = codes.get(code);
          return (
            <path
              key={code}
              fill={countryFill(code)}
              stroke="#fafbf3"
              strokeWidth={0.65 * scale}
              d={path}
              fillRule="evenodd"
              onClick={c ? () => openCountry(c.name) : undefined}
              style={c ? { cursor: 'pointer' } : undefined}
            />
          );
        })}
        {symbols.map(({ place, ids, name, open, r, label }) => {
          return (
            <g
              key={name}
              role="button"
              aria-label={'Map group ' + name + ', ' + personCount(ids.length)}
              tabIndex={0}
              transform={'translate(' + place.lon + ' ' + -place.lat + ')'}
              onClick={open}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  open();
                }
              }}
            >
              <title>
                {name} · {personCount(ids.length)}
              </title>
              <circle r={r + scale} fill="#fffdf0" opacity=".85" />
              <circle r={r} fill="#275e52" />
              {label && (
                <text
                  fontSize={Math.max(scale * 8, Math.min(scale * 13, r * 1.15))}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="white"
                >
                  {ids.length}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <p className="geo-caption">
        {current
          ? 'Markers group people at their recorded reference place.'
          : 'Country counts sit at the most frequent recorded residence in each country.'}{' '}
        Labels show people counts where space permits. All groups are available below.
      </p>
      <div className="geo-lists">
        <label>
          {current ? 'Inspect reference place' : 'Explore country'}
          <select value="" onChange={(e) => markers.find((m) => m.name === e.target.value)?.open()}>
            <option value="">Choose {current ? 'a place' : 'a country'}</option>
            {markers.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name}
                {current ? ' · ' + m.place.kind : ''} · {personCount(m.ids.length)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Presentation {...props} globe={false} />
      <Credits />
    </article>
  );
}
function Presentation({ settings, setting, globe }: ViewProps & { globe: boolean }) {
  return (
    <details className="geo-presentation">
      <summary>Presentation</summary>
      <div className="geo-lists">
        <label>
          Marker size
          <select value={settings.markerSize || '1'} onChange={(e) => setting('markerSize', e.target.value)}>
            <option value=".75">Small</option>
            <option value="1">Standard</option>
            <option value="1.5">Large</option>
          </select>
        </label>
        {globe ? (
          <>
            <label>
              Line opacity
              <select value={settings.opacity || '.3'} onChange={(e) => setting('opacity', e.target.value)}>
                <option value=".3">Low</option>
                <option value=".65">Medium</option>
                <option value="1">High</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={settings.ambient === 'on'}
                onChange={(e) => setting('ambient', e.target.checked ? 'on' : 'off')}
              />{' '}
              Ambient rotation
            </label>
          </>
        ) : (
          <label>
            <input
              type="checkbox"
              checked={settings.labels !== 'off'}
              onChange={(e) => setting('labels', e.target.checked ? 'on' : 'off')}
            />{' '}
            Show count labels
          </label>
        )}
        <button
          onClick={() => {
            for (const key of ['markerSize', 'opacity', 'ambient', 'labels']) setting(key, '');
          }}
        >
          Reset presentation
        </button>
      </div>
    </details>
  );
}
function readCamera(value: string | undefined): Camera {
  const nums = value?.split(',').map(Number);
  return nums?.length === 2 && nums.every(Number.isFinite) ? [nums[0], nums[1]] : [...startingCamera];
}

function Globe(props: SceneProps) {
  const { settings, setting, groups, paused, inspectGroup, go } = props;
  const canvas = useRef<HTMLCanvasElement>(null),
    renderer = useRef<ReturnType<typeof createGlobe> | null>(null);
  const orientation = useRef<Camera>(readCamera(settings.camera));
  const pointer = useRef<{ x: number; y: number; camera: Camera; moved: boolean } | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const markerScale = Number(settings.markerSize || 1),
    opacity = Number(settings.opacity || 0.3);
  const style = useRef({ markerScale, opacity });
  style.current = { markerScale, opacity };
  const paint = () =>
    renderer.current?.draw(orientation.current, style.current.markerScale, style.current.opacity);
  function turn(lon: number, lat: number) {
    orientation.current = [((((lon + 540) % 360) + 360) % 360) - 180, Math.max(-89, Math.min(89, lat))];
    paint();
  }
  const persist = () => setting('camera', orientation.current.join(','));
  const nudge = (horizontal: number, vertical: number) => {
    turn(orientation.current[0] + horizontal, orientation.current[1] + vertical);
    persist();
  };
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    try {
      renderer.current = createGlobe(node);
    } catch {
      setUnavailable(true);
      return;
    }
    const resize = new ResizeObserver(paint);
    resize.observe(node);
    const lost = () => setUnavailable(true);
    node.addEventListener('webglcontextlost', lost);
    return () => {
      node.removeEventListener('webglcontextlost', lost);
      resize.disconnect();
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [unavailable]);
  useEffect(() => {
    renderer.current?.setData(groups.places, groups.pairs, settings.pair);
    paint();
  }, [groups, settings.pair]);
  useEffect(() => {
    orientation.current = readCamera(settings.camera);
    paint();
  }, [props.resetKey, settings.camera]);
  useEffect(() => {
    paint();
  }, [markerScale, opacity]);
  useEffect(() => {
    if (paused || settings.ambient !== 'on' || unavailable) return;
    let id = 0,
      previous = 0;
    const frame = (time: number) => {
      if (previous && !pointer.current)
        turn(orientation.current[0] + Math.min(time - previous, 80) * 0.003, orientation.current[1]);
      previous = time;
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [paused, settings.ambient, unavailable]);
  function focus(place: Place, title: string, ids: string[]) {
    turn(place.lon, place.lat);
    persist();
    inspectGroup(title, ids);
  }
  if (unavailable)
    return (
      <article className="panel">
        <h2>3D globe unavailable</h2>
        <p>This browser could not display the WebGL globe. Explore recorded residences on the World map.</p>
        <button className="button secondary" onClick={() => go('World map')}>
          Open World map
        </button>
      </article>
    );
  return (
    <article className="geo-scene">
      <div className="geo-heading">
        <div>
          <h2>Residence and recorded endpoints</h2>
          <p>Arcs join recorded endpoints. Travel routes and relocation histories are unknown.</p>
        </div>
      </div>
      <Counts {...props} />
      <div className="geo-stage">
        <canvas
          aria-label="Rotatable 3D residence globe"
          data-renderer="webgl"
          ref={canvas}
          tabIndex={0}
          onKeyDown={(e) => {
            const axes: Record<string, Camera> = {
              ArrowLeft: [-12, 0],
              ArrowRight: [12, 0],
              ArrowUp: [0, 12],
              ArrowDown: [0, -12],
            };
            if (axes[e.key]) {
              e.preventDefault();
              nudge(...axes[e.key]);
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current = { x: e.clientX, y: e.clientY, camera: [...orientation.current], moved: false };
          }}
          onPointerMove={(e) => {
            const p = pointer.current;
            if (!p) return;
            const dx = e.clientX - p.x,
              dy = e.clientY - p.y;
            if (Math.hypot(dx, dy) > 3) p.moved = true;
            if (p.moved) turn(p.camera[0] - dx * 0.45, p.camera[1] + dy * 0.45);
          }}
          onPointerUp={(e) => {
            const p = pointer.current;
            pointer.current = null;
            if (!p) return;
            if (!p.moved) {
              const rect = e.currentTarget.getBoundingClientRect();
              const hit = renderer.current?.hit(
                e.clientX - rect.left,
                e.clientY - rect.top,
                orientation.current,
                markerScale,
              );
              const group = groups.places.find((g) => g.place === hit);
              if (group) {
                focus(group.place, group.place.label, group.ids);
                return;
              }
            }
            persist();
          }}
          onPointerCancel={() => {
            pointer.current = null;
            persist();
          }}
        />
        <div className="geo-compass">
          <button aria-label="Rotate globe west" onClick={() => nudge(-18, 0)}>
            ←
          </button>
          <button aria-label="Rotate globe east" onClick={() => nudge(18, 0)}>
            →
          </button>
          <button aria-label="Rotate globe north" onClick={() => nudge(0, 15)}>
            ↑
          </button>
          <button aria-label="Rotate globe south" onClick={() => nudge(0, -15)}>
            ↓
          </button>
        </div>
      </div>
      <p className="geo-caption">
        <span className="geo-dot" /> Residence · size reflects people <span className="geo-line" /> Recorded
        endpoint pair · {groups.pairs.length} distinct pairs. The selected arc is mint. Same-place pairs share a
        marker.
      </p>
      <div className="geo-lists">
        <label>
          Globe endpoints
          <select
            value={settings.endpoint || 'homeArea'}
            onChange={(e) => {
              setting('endpoint', e.target.value);
              setting('pair', '');
            }}
          >
            <option value="homeArea">Home area → residence</option>
            <option value="birthplace">Birthplace → residence</option>
          </select>
        </label>
        <label>
          Inspect residence
          <select
            value=""
            onChange={(e) => {
              const g = groups.places.find((g) => g.place.label === e.target.value);
              if (g) focus(g.place, g.place.label, g.ids);
            }}
          >
            <option value="">Choose a place</option>
            {groups.places.map((g) => (
              <option value={g.place.label} key={g.place.label}>
                {g.place.label} · {personCount(g.ids.length)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Inspect endpoint pair
          <select
            value=""
            onChange={(e) => {
              const p = groups.pairs[Number(e.target.value)];
              if (p) {
                setting('pair', p.from.label + '|' + p.to.label);
                focus(p.to, p.from.label + ' → ' + p.to.label, p.ids);
              }
            }}
          >
            <option value="">Choose a pair</option>
            {groups.pairs.map((p, i) => (
              <option key={p.from.label + p.to.label} value={i}>
                {p.from.label} → {p.to.label} · {personCount(p.ids.length)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="geo-counts">
        <strong>
          {props.people.length - groups.incompletePairs.length - groups.unresolvedPairs.length} of{' '}
          {personCount(props.people.length)} have mapped pairs
        </strong>
        <button
          disabled={!groups.unresolvedPairs.length}
          onClick={() => inspectGroup('Unmapped endpoint pairs', groups.unresolvedPairs)}
        >
          Unmapped pair · {groups.unresolvedPairs.length}
        </button>
        <button
          disabled={!groups.incompletePairs.length}
          onClick={() => inspectGroup('Endpoint unavailable', groups.incompletePairs)}
        >
          Endpoint unavailable · {groups.incompletePairs.length}
        </button>
      </div>
      <Presentation {...props} globe />
      <Credits />
    </article>
  );
}
export function Geography(props: ViewProps) {
  const endpoint: Endpoint = props.settings.endpoint === 'birthplace' ? 'birthplace' : 'homeArea';
  const groups = useMemo(() => geographicGroups(props.people, endpoint), [props.people, endpoint]);
  return props.view === 'World map' ? (
    <WorldMap {...props} groups={groups} />
  ) : (
    <Globe {...props} groups={groups} />
  );
}
