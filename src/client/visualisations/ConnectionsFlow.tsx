import { useMemo } from 'react';
import type { ViewProps } from './workspace';

export function ConnectionsFlow({ people, settings, setting, inspectGroup }: ViewProps) {
  const origin = settings.endpoint === 'birthplace' ? 'birthplace' : 'homeArea';
  const page = Number(settings.page || 0);
  const setPage = (next: number) => setting('page', String(next));
  const pairs = useMemo(() => {
    const map = new Map<string, { from: string; to: string; ids: string[] }>();
    for (const person of people) {
      const from = person[origin],
        to = person.residence;
      if (!from || !to) continue;
      const key = JSON.stringify([from, to]);
      const pair = map.get(key) || { from, to, ids: [] };
      pair.ids.push(person.id);
      map.set(key, pair);
    }
    return [...map.values()].sort(
      (a, b) => b.ids.length - a.ids.length || a.from.localeCompare(b.from) || a.to.localeCompare(b.to),
    );
  }, [people, origin]);
  const total = pairs.reduce((n, p) => n + p.ids.length, 0);
  const start = Math.min(page * 8, Math.max(0, Math.floor((pairs.length - 1) / 8) * 8));
  const visible = pairs.slice(start, start + 8);
  const left = [...new Set(visible.map((p) => p.from))],
    right = [...new Set(visible.map((p) => p.to))];
  const height = Math.max(120, Math.max(left.length, right.length) * 48 + 30);
  const y = (labels: string[], label: string) =>
    ((labels.indexOf(label) + 0.5) * (height - 20)) / labels.length + 10;
  return (
    <section className="vis-flow panel">
      <div className="vis-tools">
        <label>
          Recorded endpoints
          <select
            value={origin}
            onChange={(e) => {
              setting('endpoint', e.target.value);
              setPage(0);
            }}
          >
            <option value="homeArea">Home area → residence</option>
            <option value="birthplace">Birthplace → residence</option>
          </select>
        </label>
      </div>
      <p>
        {total} of {people.length} people have both recorded endpoints. {people.length - total} unavailable. Lines
        describe endpoint pairs only. Their width increases with the number of people.
      </p>
      <div className="vis-flow-head">
        <b>{origin === 'homeArea' ? 'Home area' : 'Birthplace'}</b>
        <b>Residence</b>
      </div>
      <svg role="img" aria-label="Recorded endpoint flows" viewBox={'0 0 840 ' + height}>
        {visible.map((pair) => {
          const a = y(left, pair.from),
            b = y(right, pair.to);
          return (
            <path
              key={JSON.stringify([pair.from, pair.to])}
              d={`M 215 ${a} C 410 ${a} 430 ${b} 625 ${b}`}
              stroke="#659488"
              opacity=".65"
              fill="none"
              strokeWidth={3 + 17 * Math.sqrt(pair.ids.length / (pairs[0]?.ids.length || 1))}
              onClick={() => inspectGroup(pair.from + ' → ' + pair.to, pair.ids)}
            >
              <title>{pair.from + ' → ' + pair.to + ' · ' + pair.ids.length + ' people'}</title>
            </path>
          );
        })}
        {[left, right].map((side, index) =>
          side.map((label) => (
            <g key={index + label}>
              <circle cx={index ? 625 : 215} cy={y(side, label)} r="5" fill="#294e46" />
              <text x={index ? 636 : 204} y={y(side, label) + 4} textAnchor={index ? 'start' : 'end'}>
                {label.length > 28 ? label.slice(0, 26) + '…' : label}
              </text>
            </g>
          )),
        )}
      </svg>
      <div className="vis-members">
        {visible.map((p) => (
          <button key={JSON.stringify([p.from, p.to])} onClick={() => inspectGroup(p.from + ' → ' + p.to, p.ids)}>
            {p.from} → {p.to}{' '}
            <b>
              {p.ids.length} {p.ids.length === 1 ? 'person' : 'people'}
            </b>
          </button>
        ))}
      </div>
      <div className="vis-tools">
        <button disabled={start === 0} onClick={() => setPage(start / 8 - 1)}>
          Previous pairs
        </button>
        <span>
          {pairs.length
            ? 'Pairs ' + (start + 1) + '–' + (start + visible.length) + ' of ' + pairs.length
            : 'No recorded pairs'}
        </span>
        <button disabled={start + 8 >= pairs.length} onClick={() => setPage(start / 8 + 1)}>
          Next pairs
        </button>
      </div>
    </section>
  );
}
