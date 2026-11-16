import { useEffect, useMemo, useRef, useState } from 'react';
import { geographicGroups, type GeographicGroups } from './geography-model';
import type { ViewProps } from './workspace';
import './geography.css';
import land from './world-land.json';

const landPaths = land.map(({ code, rings }) => ({
  code,
  path: rings
    .map((ring) => ring.map(([lon, lat], i) => (i ? 'L' : 'M') + lon + ',' + -lat).join('') + 'Z')
    .join(''),
}));

type SceneProps = ViewProps & { groups: GeographicGroups };
const personCount = (n: number) => n.toLocaleString() + (n === 1 ? ' person' : ' people');

function Credits() {
  return (
    <details className="geo-credits">
      <summary>Geographic references</summary>
      <p>
        Reference markers identify a city, municipality or district. Map geometry and overseas reference places
        are from <a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</a> (public
        domain). Uganda references are adapted from <a href="https://www.geonames.org/">GeoNames</a>, rounded
        and labelled for this catalogue, under{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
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
      <Presentation {...props} />
      <Credits />
    </article>
  );
}
function Presentation({ settings, setting }: ViewProps) {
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
        <label>
          <input
            type="checkbox"
            checked={settings.labels !== 'off'}
            onChange={(e) => setting('labels', e.target.checked ? 'on' : 'off')}
          />{' '}
          Show count labels
        </label>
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
export function Geography(props: ViewProps) {
  const groups = useMemo(() => geographicGroups(props.people, 'homeArea'), [props.people]);
  return <WorldMap {...props} groups={groups} />;
}
