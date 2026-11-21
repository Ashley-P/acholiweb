import { useEffect, useMemo, useRef, useState } from 'react';
import { lookup } from './geography-model';
import { highlightedCount, highlightedLabel, type ViewProps } from './workspace';
import './analytical-scenes.css';

type Pair = { from: string; to: string; ids: string[]; key: string };
type Endpoint = { name: string; count: number; top: number; height: number };
const colours = [
  '#087e83',
  '#ae5f3a',
  '#6760a8',
  '#3170a7',
  '#a54174',
  '#94913b',
  '#aa7133',
  '#417568',
  '#815d84',
  '#4c7e93',
  '#9b574f',
  '#607747',
];
function bands(pairs: Pair[], side: 'from' | 'to', scale: number, height: number) {
  const totals = new Map<string, number>();
  for (const pair of pairs) totals.set(pair[side], (totals.get(pair[side]) ?? 0) + pair.ids.length);
  const sorted = [...totals].sort(([a, n], [b, m]) => m - n || a.localeCompare(b));
  const used = sorted.reduce((sum, [, n]) => sum + n * scale, 0);
  const gap = sorted.length > 1 ? (height - used) / (sorted.length - 1) : 0;
  let y = sorted.length === 1 ? (height - used) / 2 : 0;
  return sorted.map(([name, count]): Endpoint => {
    const size = count * scale;
    const top = y;
    y += size + gap;
    return { name, count, top, height: size };
  });
}
const endpointKey = (side: string, name: string) => JSON.stringify([side, name]);
const unmappedResidence = 'Unmapped residences';

export function ConnectionsFlow({
  data,
  people,
  highlighted,
  settings,
  setting,
  inspectGroup,
  clearInspection,
}: ViewProps) {
  const origin = settings.endpoint === 'birthplace' ? 'birthplace' : 'homeArea';
  const byCountry = settings.residenceGrouping === 'country';
  const pairs = useMemo(() => {
    const map = new Map<string, Pair>();
    for (const person of people) {
      const from = person[origin], residence = person.residence;
      if (!from || !residence) continue;
      const to = byCountry ? lookup(residence)?.country ?? unmappedResidence : residence;
      const key = JSON.stringify([from, to]);
      const pair = map.get(key) ?? { from, to, key, ids: [] };
      pair.ids.push(person.id);
      map.set(key, pair);
    }
    return [...map.values()].sort(
      (a, b) => b.ids.length - a.ids.length || a.from.localeCompare(b.from) || a.to.localeCompare(b.to),
    );
  }, [people, origin, byCountry]);
  const total = pairs.reduce((n, p) => n + p.ids.length, 0);
  const unmapped = byCountry ? pairs.reduce((n, p) => n + (p.to === unmappedResidence ? p.ids.length : 0), 0) : 0;
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 900, height: 440 });
  useEffect(() => {
    if (!wrap.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ width, height });
    });
    observer.observe(wrap.current);
    return () => observer.disconnect();
  }, []);
  const maxLabels = Math.max(new Set(pairs.map((p) => p.from)).size, new Set(pairs.map((p) => p.to)).size);
  const width = Math.max(480, Math.floor(size.width) - 2);
  const height = Math.max(150, Math.floor(size.height) - 2);
  const body = height - 34;
  const space = Math.min(body * 0.28, Math.max(0, maxLabels - 1) * 10);
  const scale = (body - space) / Math.max(1, total);
  const left = bands(pairs, 'from', scale, body),
    right = bands(pairs, 'to', scale, body);
  const origins = useMemo(() => {
    // Keep each origin's ink when shared filters change the ranking of its ribbons.
    const names = [
      ...new Set(data.people.map((p) => p[origin]).filter((name): name is string => Boolean(name))),
    ].sort();
    return new Map(
      names.map((name, index) => [name, colours[index] ?? `hsl(${(index * 137.508) % 360}, 50%, 42%)`]),
    );
  }, [data, origin]);
  const leftY = new Map(left.map((e) => [e.name, e.top + 17])),
    rightY = new Map(right.map((e) => [e.name, e.top + 17]));
  const gutter = Math.min(195, Math.max(115, width * 0.19)),
    x1 = gutter,
    x2 = width - gutter;
  const ribbons = pairs.map((pair) => {
    const a = leftY.get(pair.from)!,
      b = rightY.get(pair.to)!,
      h = pair.ids.length * scale;
    leftY.set(pair.from, a + h);
    rightY.set(pair.to, b + h);
    const c = (x1 + x2) / 2;
    const ribbon = (depth: number) => `M ${x1} ${a} C ${c} ${a} ${c} ${b} ${x2} ${b}
      v ${depth} C ${c} ${b + depth} ${c} ${a + depth} ${x1} ${a + depth} Z`;
    const count = highlightedCount(pair.ids, highlighted);
    return { pair, d: ribbon(h), contribution: count ? ribbon(count * scale) : '', count };
  });
  const trace = settings.trace || '';
  const chosen = pairs.find((p) => p.key === settings.ribbon);
  const activeTrace = [
    ...left.map((e) => endpointKey('from', e.name)),
    ...right.map((e) => endpointKey('to', e.name)),
  ].includes(trace)
    ? trace
    : '';
  function clearTrace() {
    clearInspection();
    setting('trace', '');
    setting('ribbon', '');
  }
  function traceEndpoint(side: 'from' | 'to', name: string) {
    const key = endpointKey(side, name);
    clearInspection();
    setting('ribbon', '');
    setting('trace', activeTrace === key ? '' : key);
  }
  function inspect(pair: Pair) {
    setting('ribbon', pair.key);
    inspectGroup(
      pair.from + ' → ' + pair.to,
      pair.ids,
      pair.ids.length + (pair.ids.length === 1 ? ' person' : ' people'),
    );
  }
  const paths = ribbons.map(({ pair, d, count }) => {
    const on = chosen
      ? chosen.key === pair.key
      : !activeTrace ||
        activeTrace === endpointKey('from', pair.from) ||
        activeTrace === endpointKey('to', pair.to);
    return (
      <path
        key={pair.key}
        role="button"
        tabIndex={0}
        aria-pressed={chosen?.key === pair.key}
        aria-label={
          pair.from +
          ' → ' +
          pair.to +
          ' ' +
          pair.ids.length +
          ' ' +
          (pair.ids.length === 1 ? 'person' : 'people') +
          (count ? ', ' + highlightedLabel(count) : '')
        }
        className={'flow-ribbon ' + (on ? 'on' : 'dim')}
        fill={origins.get(pair.from)}
        d={d}
        onClick={() => inspect(pair)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inspect(pair);
          }
        }}
      >
        <title>
          {pair.from} → {pair.to} · {pair.ids.length}
        </title>
      </path>
    );
  });
  function nodes(endpoints: Endpoint[], side: 'from' | 'to') {
    const isLeft = side === 'from';
    // Preserve the geometry of every ribbon; only label density changes as the scene narrows.
    const priority = chosen?.[side] ?? endpoints.find((n) => activeTrace === endpointKey(side, n.name))?.name;
    const labelled = new Set<string>();
    const midpoints: number[] = [];
    const ranked = priority
      ? [...endpoints].sort((a, b) => Number(b.name === priority) - Number(a.name === priority))
      : endpoints;
    for (const node of ranked) {
      const middle = node.top + node.height / 2;
      if (midpoints.every((y) => Math.abs(y - middle) >= 15)) {
        midpoints.push(middle);
        labelled.add(node.name);
      }
    }
    return endpoints.map((node) => {
      const key = endpointKey(side, node.name),
        x = isLeft ? x1 : x2,
        y = node.top + 17,
        mid = y + node.height / 2;
      return (
        <g
          key={key}
          className={'flow-end' + (node.name === priority ? ' traced' : '')}
          role="button"
          tabIndex={0}
          aria-pressed={activeTrace === key}
          aria-label={!isLeft && byCountry && node.name === unmappedResidence
            ? 'Trace unmapped residences'
            : 'Trace ' + (isLeft ? 'origin ' : byCountry ? 'residence country ' : 'residence ') + node.name}
          onClick={() => traceEndpoint(side, node.name)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              traceEndpoint(side, node.name);
            }
          }}
        >
          <title>
            {node.name} · {node.count} people
          </title>
          <rect
            x={isLeft ? 0 : x}
            y={y}
            width={gutter}
            height={Math.max(1, node.height)}
            fill="transparent"
          />
          <rect
            x={x - (isLeft ? 5 : 0)}
            y={y}
            width="5"
            height={Math.max(1, node.height)}
            fill={isLeft ? origins.get(node.name) : '#315e60'}
          />
          {labelled.has(node.name) && (
            <text
              x={x + (isLeft ? -12 : 12)}
              y={mid}
              dominantBaseline="middle"
              textAnchor={isLeft ? 'end' : 'start'}
            >
              {node.name.length > Math.floor(gutter / 7)
                ? node.name.slice(0, Math.floor(gutter / 7) - 1) + '…'
                : node.name}
            </text>
          )}
        </g>
      );
    });
  }
  return (
    <section className="river-scene" aria-label="Recorded endpoint flows">
      <div className="analytic-tools">
        <label>
          Recorded endpoints
          <select
            value={origin}
            onChange={(e) => {
              clearTrace();
              setting('endpoint', e.target.value);
            }}
          >
            <option value="homeArea">Home area → residence</option>
            <option value="birthplace">Birthplace → residence</option>
          </select>
        </label>
        <label>
          Residence grouping
          <select value={byCountry ? 'country' : 'place'} onChange={(e) => {
            clearTrace();
            setting('residenceGrouping', e.target.value);
          }}>
            <option value="place">Recorded place</option>
            <option value="country">Country</option>
          </select>
        </label>
        <label>
          {byCountry ? 'Trace endpoint' : 'Trace place'}
          <select
            value={activeTrace}
            onChange={(e) => {
              clearInspection();
              setting('ribbon', '');
              setting('trace', e.target.value);
            }}
          >
            <option value="">{byCountry ? 'All endpoints' : 'All places'}</option>
            <optgroup label={origin === 'homeArea' ? 'Home areas' : 'Birthplaces'}>
              {left.map((n) => (
                <option key={n.name} value={endpointKey('from', n.name)}>
                  {n.name}
                </option>
              ))}
            </optgroup>
            <optgroup label={byCountry ? 'Residence groups' : 'Residences'}>
              {right.map((n) => (
                <option key={n.name} value={endpointKey('to', n.name)}>
                  {n.name}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <label>
          Inspect pair
          <select
            value={chosen?.key || ''}
            onChange={(e) => {
              const p = pairs.find((p) => p.key === e.target.value);
              if (p) inspect(p);
              else {
                clearInspection();
                setting('ribbon', '');
              }
            }}
          >
            <option value="">Choose a ribbon</option>
            {ribbons.map(({ pair: p, count }) => (
              <option value={p.key} key={p.key}>
                {p.from} → {p.to} · {p.ids.length}
                {count > 0 && ' · ' + highlightedLabel(count)}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={!chosen && !activeTrace}
          onClick={clearTrace}
        >
          Clear trace
        </button>
      </div>
      <div className="river-sheet">
        <div className="river-columns">
          <h2>{origin === 'homeArea' ? 'Home area' : 'Birthplace'}</h2>
          <h2>{byCountry ? 'Residence country' : 'Residence'}</h2>
        </div>
        <div className="river-scroll" ref={wrap}>
          {pairs.length ? (
            <svg
              role="group"
              aria-label="Flow ribbons"
              width="100%"
              height={height}
              viewBox={'0 0 ' + width + ' ' + height}
            >
              {paths}
              {ribbons.map(({ pair, contribution }) => contribution &&
                <path key={pair.key} className="carried-ribbon" d={contribution} pointerEvents="none" />)}
              {nodes(left, 'from')}
              {nodes(right, 'to')}
            </svg>
          ) : (
            <p>No recorded endpoint pairs in this selection.</p>
          )}
        </div>
        <footer>
          {total.toLocaleString()} people with both endpoints <span>·</span>{' '}
          {(people.length - total).toLocaleString()} unavailable
          {unmapped > 0 && <><span>·</span>{unmapped.toLocaleString()} with an unmapped residence</>}
        </footer>
      </div>
    </section>
  );
}
