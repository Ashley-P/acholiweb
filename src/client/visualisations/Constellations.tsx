import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { arrange, bases, type Basis, type Group } from './arrangements';
import type { ViewProps } from './workspace';

const x = (value: number) => 500 + 388 * value;
const y = (value: number) => 300 + 220 * value;
function selectedGroups(raw: string | undefined): string[] {
  try {
    const values: unknown = JSON.parse(raw || '[]');
    return Array.isArray(values) ? values.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}
export function Constellations(props: ViewProps & { portal: HTMLElement | null }) {
  const { people, data, settings, setting, selectedId } = props;
  const basis = bases.find((b) => b === settings.basis) ?? 'Recorded skills';
  const sky = useMemo(() => {
    const chart = arrange(people, { ...data, people }, basis, true);
    if (chart.groups.length < 2) return chart;
    // Lay out the named anchors along the rim of the chart. Multi-membership
    // stars live between their anchors and remain a single pickable record.
    if (chart.groups.length <= 30) {
      chart.groups.forEach((g, i) => {
        const theta = (i * Math.PI * 2) / chart.groups.length - Math.PI * 0.5;
        const a = chart.anchors.get(g.id)!;
        a.x = Math.cos(theta) * 0.9;
        a.y = Math.sin(theta) * 0.88;
      });
      const localCount = new Map<string, number>();
      const membershipKey = (groups: string[]) => JSON.stringify([...groups].sort());
      for (const star of chart.stars) {
        const key = membershipKey(star.groups);
        localCount.set(key, (localCount.get(key) ?? 0) + 1);
      }
      for (const star of chart.stars) {
        let hash = 2166136261;
        for (const char of star.person.id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
        const fraction = (Math.imul(hash ^ (hash >>> 15), 2246822519) >>> 0) / 4294967296;
        const theta = ((Math.imul(hash ^ (hash >>> 13), 3266489917) >>> 0) / 4294967296) * 2 * Math.PI;
        const size = localCount.get(membershipKey(star.groups))!;
        const radius = (0.07 + 0.52 * Math.sqrt(size / Math.max(1, people.length))) * Math.sqrt(fraction);
        const groupAnchors = star.groups.map((id) => chart.anchors.get(id)!);
        star.x =
          (0.86 * groupAnchors.reduce((sum, a) => sum + a.x, 0)) / groupAnchors.length +
          Math.cos(theta) * radius * 0.74;
        star.y =
          (0.86 * groupAnchors.reduce((sum, a) => sum + a.y, 0)) / groupAnchors.length +
          Math.sin(theta) * radius;
      }
    }
    return chart;
  }, [people, data, basis]);
  const { groups, stars, anchors } = sky;
  const byId = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const active = useMemo(
    () => selectedGroups(settings.chartGroups).filter((id) => byId.has(id)),
    [settings.chartGroups, byId],
  );
  const activeSet = new Set(active);
  const intersection = useMemo(
    () => (active.length ? stars.filter((s) => active.every((id) => s.groups.includes(id))) : []),
    [active, stars],
  );
  const sharedIds = useMemo(() => new Set(intersection.map((s) => s.person.id)), [intersection]);
  const only = !!active.length && settings.onlyShared === 'on';
  const shown = only ? intersection : stars;
  const chosen = stars.find((s) => s.person.id === selectedId);
  // The shared finder searches all eligible people, including people outside the intersection.
  useEffect(() => {
    if (only && chosen && !sharedIds.has(chosen.person.id)) setting('onlyShared', 'off');
  }, [only, chosen, sharedIds, setting]);
  function changeGroup(id: string) {
    const next = active.includes(id) ? active.filter((value) => value !== id) : [...active, id];
    setting('chartGroups', JSON.stringify(next));
    if (!next.length) setting('onlyShared', 'off');
    if (only && chosen && !next.every((g) => chosen.groups.includes(g))) props.clearInspection();
  }
  function toggleOnly() {
    setting('onlyShared', only ? 'off' : 'on');
    if (!only && chosen && !sharedIds.has(chosen.person.id)) props.clearInspection();
  }
  function clearGroups() {
    setting('chartGroups', '[]');
    setting('onlyShared', 'off');
  }
  const allLines = useMemo(() => {
    const paths = new Map<string, string>();
    for (const star of shown) {
      for (const id of star.groups) {
        if (active.length && !active.includes(id)) continue;
        const a = anchors.get(id)!;
        paths.set(
          id,
          (paths.get(id) ?? '') +
            'M0 0l' +
            (x(star.x) - x(a.x)).toFixed(2) +
            ' ' +
            (y(star.y) - y(a.y)).toFixed(2),
        );
      }
    }
    return paths;
  }, [shown, active, anchors, stars.length]);
  const labels = new Set<string>();
  const occupied: { x: number; y: number; width: number }[] = [];
  for (const g of [...active.map((id) => byId.get(id)!), ...groups]) {
    if (labels.has(g.id)) continue;
    const a = anchors.get(g.id)!,
      pt = { x: x(a.x), y: y(a.y) - 14, width: Math.min(32, g.label.length) * 7.6 };
    if (
      !activeSet.has(g.id) &&
      (occupied.length >= 15 ||
        occupied.some(
          (p) => Math.abs(p.y - pt.y) < 26 && Math.abs(p.x - pt.x) < (p.width + pt.width) / 2 + 12,
        ))
    )
      continue;
    labels.add(g.id);
    occupied.push(pt);
  }
  const groupName = (g: Group) => g.label.replace(/^Family links · /, '');
  return (
    <section
      className={'constellation-plane' + (props.paused ? ' no-motion' : '')}
      aria-label="Constellation exploration"
    >
      <div className="constellation-controls">
        <label>
          Arrange by
          <select
            value={basis}
            onChange={(e) => {
              setting('basis', e.target.value);
              clearGroups();
            }}
          >
            {bases.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label>
          Add a group
          <select
            aria-label="Add a group"
            value=""
            onChange={(e) => {
              if (e.target.value) changeGroup(e.target.value);
            }}
          >
            <option value="">Choose a group</option>
            {groups
              .filter((g) => !activeSet.has(g.id))
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label} · {g.members.length}
                </option>
              ))}
          </select>
        </label>
        <label className="constellation-check">
          <input type="checkbox" disabled={!active.length} checked={only} onChange={toggleOnly} />
          Only shared members
        </label>
        <button className="constellation-inspect" type="button" disabled={!active.length} onClick={clearGroups}>Clear groups</button>
      </div>
      <div className="constellation-chart">
        <svg
          viewBox="0 0 1000 600"
          aria-label="Constellation of people and group anchors"
          role="img"
          data-person-count={shown.length}
        >
          <g fill="none" className="constellation-guides" aria-hidden="true">
            {[80, 155, 230].map((r) => (
              <ellipse key={r} cx="500" cy="300" rx={r * 1.72} ry={r} />
            ))}
            <path d="M55 300H945 M500 42V558" strokeDasharray="2 8" />
            {Array.from({ length: 72 }, (_, i) => {
              const t = (i * Math.PI) / 36,
                inner = i % 6 === 0 ? 0.962 : 0.986;
              return (
                <line
                  key={i}
                  x1={500 + 410 * inner * Math.cos(t)}
                  y1={300 + 242 * inner * Math.sin(t)}
                  x2={500 + 410 * Math.cos(t)}
                  y2={300 + 242 * Math.sin(t)}
                />
              );
            })}
          </g>
          {[...allLines].map(([id, path]) => {
            const a = anchors.get(id)!;
            return (
              <g key={id} transform={'translate(' + x(a.x) + ' ' + y(a.y) + ')'}>
                <path
                  className={
                    active.length
                      ? 'constellation-rays active'
                      : stars.length > 100
                        ? 'constellation-rays faint'
                        : 'constellation-rays'
                  }
                  d={path}
                  fill="none"
                  stroke={a.colour}
                />
              </g>
            );
          })}
          {shown.map((s) => {
            const carried = props.highlighted?.has(s.person.id);
            const shared = sharedIds.has(s.person.id),
              member = s.groups.some((id) => activeSet.has(id));
            const tint = s.groups.length > 1 ? '#ffe4ad' : anchors.get(s.groups[0])!.colour;
            const r = stars.length < 100 ? 4.4 : stars.length < 800 ? 2.8 : 1.8;
            return (
              <circle
                key={s.person.id}
                data-person={s.person.id}
                className="constellation-star"
                cx={x(s.x)}
                cy={y(s.y)}
                r={shared || carried ? r * 1.45 : r}
                fill={carried ? '#75eeff' : shared ? '#fff0bb' : tint}
                opacity={carried ? 1 : active.length && !member ? 0.17 : member && !shared ? 0.56 : 0.96}
                onClick={() => props.selectPerson(s.person.id)}
              >
                <title>
                  {s.person.displayName + ' · ' + s.groups.map((id) => byId.get(id)!.label).join(', ')}
                  {carried && ' · Highlighted'}
                </title>
              </circle>
            );
          })}
          {groups.map((g) => {
            const a = anchors.get(g.id)!,
              selected = activeSet.has(g.id);
            return (
              <g
                key={g.id}
                className="constellation-anchor"
                onClick={() => changeGroup(g.id)}
                transform={'translate(' + x(a.x) + ' ' + y(a.y) + ')'}
              >
                <title>{g.label + ' · ' + g.members.length + ' people'}</title>
                <circle r="9" fill="transparent" />
                <path
                  d="M0 -4.7L4.7 0 0 4.7 -4.7 0Z"
                  fill={selected ? a.colour : '#171b33'}
                  stroke={a.colour}
                  strokeWidth={selected ? 2 : 1}
                />
                {labels.has(g.id) && (
                  <text y="-12" textAnchor="middle" fill={selected ? '#fff4ce' : '#e1dfef'}>
                    {groupName(g)}
                  </text>
                )}
              </g>
            );
          })}
          {chosen && (!only || sharedIds.has(chosen.person.id)) && (
            <g
              className="constellation-target"
              transform={'translate(' + x(chosen.x) + ' ' + y(chosen.y) + ')'}
            >
              <circle r="9" stroke="#fff6bf" fill="none" />
              <text y="22" textAnchor="middle">
                {chosen.person.displayName}
              </text>
            </g>
          )}
        </svg>
        {!shown.length && (
          <p className="constellation-empty">
            {active.length && only
              ? 'No people belong to every selected group.'
              : 'No people match these filters.'}
            {only && <button onClick={toggleOnly}>Show all stars</button>}
          </p>
        )}
      </div>
      <ul className="constellation-legend" aria-label="Constellations legend">
        <li><i className="legend-person" aria-hidden="true" />Person</li>
        <li><i className="legend-group" aria-hidden="true" />Group</li>
        <li><i className="legend-membership" aria-hidden="true" />Group membership</li>
        {active.length > 0 && <li><i className="legend-shared" aria-hidden="true" />In every selected group</li>}
        {!!props.highlighted?.size && <li><i className="legend-highlight" aria-hidden="true" />Highlighted from another view</li>}
      </ul>
      <div className="constellation-footer">
        <div className="constellation-chips">
          {active.map((id) => (
            <button key={id} aria-label={'Remove ' + byId.get(id)!.label} onClick={() => changeGroup(id)}>
              <i style={{ background: anchors.get(id)!.colour }} />
              {groupName(byId.get(id)!)} ×
            </button>
          ))}
        </div>
        {active.length > 0 ? (
          <button
            className="constellation-inspect"
            disabled={!intersection.length}
            onClick={() =>
              props.inspectGroup(
                active.map((id) => groupName(byId.get(id)!)).join(' ∩ '),
                intersection.map((s) => s.person.id),
              )
            }
          >
            Inspect {intersection.length.toLocaleString()} {active.length > 1 ? 'shared ' : ''}
            {intersection.length === 1 ? 'member' : 'members'} ↗
          </button>
        ) : (
          <span>
            {groups.length.toLocaleString()} groups <b>·</b> One star per person
          </span>
        )}
      </div>
      {props.portal &&
        chosen &&
        createPortal(
          <div className="network-follow">
            <h3>{basis}</h3>
            {chosen.groups.map((id) => (
              <button key={id} aria-pressed={activeSet.has(id)} onClick={() => changeGroup(id)}>
                {groupName(byId.get(id)!)}
                <small>{activeSet.has(id) ? 'Remove' : 'Highlight'}</small>
              </button>
            ))}
          </div>,
          props.portal,
        )}
    </section>
  );
}
