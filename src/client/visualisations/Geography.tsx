import { useMemo } from 'react';
import { geographicGroups, lookup, type GeographicGroups } from './geography-model';
import { RegionalInset, regionBounds } from './RegionalInset';
import { highlightedCount, highlightedLabel, highlightedSuffix, type ViewProps } from './workspace';
import land from './world-land.json';
import './geography.css';

const landPaths = land.map(({ code, rings }) => ({
  code,
  d: rings.map((r) => r.map(([x, y], i) => (i ? 'L' : 'M') + x + ',' + -y).join('') + 'Z').join(''),
}));
const number = (n: number) => n.toLocaleString();
const peopleLabel = (n: number) => number(n) + (n === 1 ? ' person' : ' people');

function WorldSheet({
  groups,
  region,
  frame,
  open,
  labels,
  size,
  highlighted,
}: {
  groups: GeographicGroups;
  region: string;
  frame?: number[];
  open: (country: string) => void;
  labels: boolean;
  size: number;
  highlighted: ViewProps['highlighted'];
}) {
  const countries = new Map(groups.countries.map((c) => [c.code, c]));
  const markers = groups.countries.map((c) => {
    const place = groups.places.find((p) => p.place.country === c.name)!.place;
    return {
      ...c,
      x: place.lon,
      y: -place.lat,
      r: (1.7 + Math.min(2.7, Math.sqrt(c.ids.length) * 0.09)) * size,
    };
  });
  const printed: typeof markers = [];
  const textBoxes: { x: number; y: number; width: number }[] = [];
  function countryLabel(m: (typeof markers)[number]) {
    if (!labels || region) return;
    const x = m.x + m.r + 1.2,
      y = m.y + 0.7,
      width = m.name.length * 1.26;
    if (
      x + width > 178 ||
      markers.some((p) => p !== m && p.x + p.r > x && p.x - p.r < x + width && Math.abs(p.y - y) < p.r + 1.5)
    )
      return;
    if (textBoxes.some((b) => x < b.x + b.width + 1 && x + width > b.x - 1 && Math.abs(b.y - y) < 3)) return;
    textBoxes.push({ x, y, width });
    return (
      <text x={x - m.x} y={y - m.y} className="geo-country-name">
        {m.name}
      </text>
    );
  }
  return (
    <svg className="geo-world" viewBox="-180 -87 360 164" role="group" aria-label="World residence map">
      <defs>
        <pattern id="daylight-grid" width="30" height="15" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V15" fill="none" stroke="#6f9ba6" strokeWidth=".18" opacity=".6" />
        </pattern>
      </defs>
      <rect x="-180" y="-87" width="360" height="180" fill="url(#daylight-grid)" />
      {landPaths.map(({ code, d }) => {
        const country = countries.get(code);
        return (
          <path
            key={code}
            className={'geo-continent' + (country ? ' inhabited' : '')}
            d={d}
            fillRule="evenodd"
            onClick={country ? () => open(country.name) : undefined}
          />
        );
      })}
      {(
        [
          ['PACIFIC OCEAN', -139, 0],
          ['ATLANTIC OCEAN', -36, 13],
          ['INDIAN OCEAN', 78, 31],
        ] as const
      ).map(([name, x, y]) => (
        <text key={name} x={x} y={y} className="geo-ocean-name">
          {name}
        </text>
      ))}
      {markers.map((m) => {
        const count = highlightedCount(m.ids, highlighted);
        // Give the highest-count labels room first; all countries are keyboard-selectable.
        const print = printed.every((p) => Math.hypot(p.x - m.x, p.y - m.y) > p.r + m.r + 2);
        if (print) printed.push(m);
        return (
          <g
            key={m.code}
            role="button"
            tabIndex={0}
            className="geo-country-mark"
            aria-label={'Map group ' + m.name + ', ' + peopleLabel(m.ids.length) + (count ? ', ' + highlightedLabel(count) : '')}
            transform={'translate(' + m.x + ' ' + m.y + ')'}
            onClick={() => open(m.name)}
            onKeyDown={(event) => {
              if (['Enter', ' '].includes(event.key)) {
                event.preventDefault();
                open(m.name);
              }
            }}
          >
            <title>
              {m.name} · {peopleLabel(m.ids.length)}{count > 0 && ' · ' + highlightedLabel(count)}
            </title>
            <circle r={m.r} />
            {count > 0 && <circle className="geo-carried-share" r={m.r * Math.sqrt(count / m.ids.length)} />}
            {print && countryLabel(m)}
            {labels && print && !region && (
              <text y=".2" textAnchor="middle" dominantBaseline="central" fontSize={m.r * 0.82}>
                {m.ids.length}
              </text>
            )}
          </g>
        );
      })}
      {frame && (
        <g className="geo-frame" pointerEvents="none">
          <rect
            x={frame[0] - 2}
            y={-frame[3] - 2}
            width={Math.max(5, frame[2] - frame[0] + 4)}
            height={Math.max(5, frame[3] - frame[1] + 4)}
          />
          <circle cx={(frame[0] + frame[2]) / 2} cy={-(frame[1] + frame[3]) / 2} r="5" />
        </g>
      )}
    </svg>
  );
}

export function Geography(props: ViewProps) {
  const { people, highlighted, settings, setting, inspectGroup, clearInspection } = props;
  const groups = useMemo(() => geographicGroups(people, 'homeArea'), [people]);
  const region =
    settings.country === 'Northern Uganda'
      ? 'Northern Uganda'
      : groups.countries.find((c) => c.name === settings.country)?.name || '';
  const country = region === 'Northern Uganda' ? 'Uganda' : region;
  const local = groups.places.filter(
    (g) => g.place.country === country && (region !== 'Northern Uganda' || g.place.lat > 2),
  );
  const savedPlace = lookup(settings.geoPlace);
  const selected = savedPlace?.country === country ? savedPlace.label : '';
  const bounds = region ? regionBounds(region, local, selected) : undefined;
  function open(name: string) {
    setting('country', name);
    setting('geoPlace', '');
    const match =
      name === 'Northern Uganda'
        ? groups.places.filter((p) => p.place.country === 'Uganda' && p.place.lat > 2).flatMap((p) => p.ids)
        : groups.countries.find((c) => c.name === name)?.ids || [];
    inspectGroup(name + ' residences', match);
  }
  function inspect(name: string) {
    setting('geoPlace', name);
    inspectGroup(name, local.find((p) => p.place.label === name)?.ids || []);
  }
  function world() {
    setting('country', '');
    setting('geoPlace', '');
    clearInspection();
  }
  return (
    <article className={'geo-scene' + (region ? ' regional' : '')}>
      <div className="geo-command">
        <div>
          <h2>{region ? region + ' reference places' : 'Residences by country'}</h2>
          <span>
            {number(people.length - groups.unavailable.length - groups.unmapped.length)} of{' '}
            {peopleLabel(people.length)} mapped
          </span>
        </div>
        <div className="geo-controls">
          <label className="sr-only" htmlFor="geo-country">
            Explore country
          </label>
          <select
            id="geo-country"
            value={country}
            onChange={(e) => (e.target.value ? open(e.target.value) : world())}
          >
            <option value="">World extent</option>
            {groups.countries.map((c) => (
              <option key={c.code} value={c.name}>
                {c.name} · {number(c.ids.length)}{highlightedSuffix(c.ids, highlighted)}
              </option>
            ))}
          </select>
          {region !== 'Northern Uganda' && (
            <button onClick={() => open('Northern Uganda')}>Northern Uganda</button>
          )}
          {region && <button onClick={world}>World extent</button>}
        </div>
      </div>
      <div className="geo-plates">
        <figure className="geo-world-plate">
          <WorldSheet
            groups={groups}
            region={region}
            frame={bounds}
            open={open}
            labels={settings.labels !== 'off'}
            size={Number(settings.markerSize || 1)}
            highlighted={highlighted}
          />
          {region && <figcaption>World extent · {region}</figcaption>}
        </figure>
        {region && bounds && (
          <figure className="geo-regional-plate">
            <RegionalInset
              region={region}
              bounds={bounds}
              places={local}
              selected={selected}
              select={inspect}
              highlighted={highlighted}
            />
            <figcaption>
              <label>
                Inspect reference place{' '}
                <select value={selected} onChange={(e) => e.target.value && inspect(e.target.value)}>
                  <option value="">Choose a place</option>
                  {selected && !local.some((p) => p.place.label === selected) && (
                    <option value={selected}>{selected} · 0 people</option>
                  )}
                  {local.map((p) => (
                    <option key={p.place.label} value={p.place.label}>
                      {p.place.label} · {peopleLabel(p.ids.length)}{highlightedSuffix(p.ids, highlighted)}
                    </option>
                  ))}
                </select>
              </label>
            </figcaption>
          </figure>
        )}
      </div>
      <div className="geo-foot">
        <div className="geo-coverage" aria-label="Residence coverage">
          <button
            disabled={!groups.unmapped.length}
            onClick={() => inspectGroup('Unmapped residences', groups.unmapped)}
          >
            Unmapped · {groups.unmapped.length}{highlightedSuffix(groups.unmapped, highlighted)}
          </button>
          <button
            disabled={!groups.unavailable.length}
            onClick={() => inspectGroup('Residence unavailable', groups.unavailable)}
          >
            Unavailable · {groups.unavailable.length}{highlightedSuffix(groups.unavailable, highlighted)}
          </button>
        </div>
        <details className="geo-options">
          <summary>Map settings &amp; credits</summary>
          <div>
            <label>
              Marker size{' '}
              <select
                value={settings.markerSize || '1'}
                onChange={(e) => setting('markerSize', e.target.value)}
              >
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
                setting('markerSize', '1');
                setting('labels', 'on');
              }}
            >
              Reset presentation
            </button>
            <p>
              Natural Earth · public domain. Settlement references from{' '}
              <a href="https://www.geonames.org/">GeoNames</a>. Uganda boundaries from{' '}
              <a href="https://github.com/kakandemanwell/uganda">uganda-locale</a>. Both adapted under{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
            </p>
          </div>
        </details>
      </div>
    </article>
  );
}
