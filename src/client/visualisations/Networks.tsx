import { useMemo, useState } from 'react';
import { arrange, bases, layerColour, layers, network, PAGE_SIZE, type Basis, type Layer } from './arrangements';
import { Galaxy } from './Galaxy';
import type { ViewProps } from './workspace';
import './networks.css';

const defaults: Record<string, string> = {
  size: '1',
  labels: 'selected',
  opacity: '0.55',
  colour: 'basis',
  glow: '0.75',
  ambient: 'off',
};

function Presentation({ props }: { props: ViewProps }) {
  const { settings, setting, view } = props;
  const galaxy = view === 'Community galaxy';
  const value = (key: string) => settings[key] ?? defaults[key];
  return (
    <details className="net-presentation">
      <summary>Presentation</summary>
      <div className="net-options">
        <label>
          Colour grouping
          <select value={value('colour')} onChange={(e) => setting('colour', e.target.value)}>
            <option value="basis">
              {view === 'Community network' ? 'Connection layer' : 'Arrangement group'}
            </option>
            <option value="uniform">Single colour</option>
          </select>
        </label>
        <label>
          Node size
          <input
            type="range"
            min="0.6"
            max="1.8"
            step="0.1"
            value={value('size')}
            onChange={(e) => setting('size', e.target.value)}
          />
        </label>
        {!galaxy && (
          <>
            <label>
              Label density
              <select value={value('labels')} onChange={(e) => setting('labels', e.target.value)}>
                <option value="selected">Key labels</option>
                <option value="more">More labels</option>
                <option value="none">None</option>
              </select>
            </label>
            <label>
              Line opacity
              <input
                type="range"
                min="0.12"
                max="1"
                step="0.01"
                value={value('opacity')}
                onChange={(e) => setting('opacity', e.target.value)}
              />
            </label>
          </>
        )}
        {galaxy && (
          <>
            <label>
              Glow
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={value('glow')}
                onChange={(e) => setting('glow', e.target.value)}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={value('ambient') === 'on'}
                onChange={(e) => setting('ambient', e.target.checked ? 'on' : 'off')}
              />
              Ambient orbit
            </label>
          </>
        )}
        <button onClick={() => Object.entries(defaults).forEach(([key, v]) => setting(key, v))}>
          Reset presentation
        </button>
      </div>
    </details>
  );
}

function Pages({ page, count, change }: { page: number; count: number; change: (p: number) => void }) {
  return (
    count > PAGE_SIZE && (
      <div className="net-pages">
        <button disabled={!page} onClick={() => change(page - 1)}>
          Previous marks
        </button>
        <span>
          People {page * PAGE_SIZE + 1}–{Math.min(count, (page + 1) * PAGE_SIZE)} of {count.toLocaleString()}
        </span>
        <button disabled={(page + 1) * PAGE_SIZE >= count} onClick={() => change(page + 1)}>
          Next marks
        </button>
      </div>
    )
  );
}

function NetworkGraph(props: ViewProps) {
  const { settings, setting, people, data, selectedId } = props;
  const [inspection, setInspection] = useState('');
  const layerString = settings.layers ?? layers.slice(0, 3).join('|');
  const active = useMemo(() => layers.filter((layer) => layerString.split('|').includes(layer)), [layerString]);
  const page = Math.max(0, Math.min(Number(settings.page || 0), Math.ceil(people.length / PAGE_SIZE) - 1));
  const graph = useMemo(
    () => network(data, people, settings.focus || '', page, active),
    [data, people, settings.focus, page, active],
  );
  const edgeKey = (edge: (typeof graph.edges)[number]) => JSON.stringify([edge.from.id, edge.to.id, edge.label]);
  const inspected = graph.edges.find((e) => edgeKey(e) === inspection);
  function toggle(layer: Layer) {
    setting('layers', (active.includes(layer) ? active.filter((l) => l !== layer) : [...active, layer]).join('|'));
  }
  function inspectNode(node: (typeof graph.nodes)[number]) {
    if (node.person) props.selectPerson(node.id);
    else props.inspectGroup(node.label + ' · this graph page', [...new Set(node.members)]);
  }
  const size = Number(settings.size || 1),
    opacity = Number(settings.opacity || defaults.opacity);
  const paint = (layer: Layer) => (settings.colour === 'uniform' ? '#46646b' : layerColour[layer]);
  return (
    <div className="net-module">
      <fieldset className="net-layers">
        <legend>Connection layers</legend>
        {layers.map((layer) => (
          <label key={layer}>
            <input type="checkbox" checked={active.includes(layer)} onChange={() => toggle(layer)} />
            <i style={{ background: paint(layer) }} />
            {layer}
          </label>
        ))}
      </fieldset>
      <div className="net-stage net-paper">
        <svg role="img" aria-label="Layered community network" viewBox="0 0 900 450">
          {graph.edges.map((e) => (
            <g key={edgeKey(e)} className="net-hit" onClick={() => setInspection(edgeKey(e))}>
              <title>{e.label}</title>
              <line x1={e.from.x} y1={e.from.y} x2={e.to.x} y2={e.to.y} stroke="transparent" strokeWidth="10" />
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke={paint(e.layer)}
                strokeWidth={inspected === e ? 4 : 1.65}
                strokeOpacity={inspected === e ? 1 : opacity}
                strokeDasharray={e.layer === 'Past spouses' ? '5 4' : undefined}
              />
            </g>
          ))}
          {graph.nodes.map((n, i) => {
            const selected = n.id === selectedId || n === inspected?.from || n === inspected?.to;
            const r = (selected ? 8 : 5.5) * size;
            return (
              <g
                key={n.id}
                transform={`translate(${n.x} ${n.y})`}
                className="net-hit"
                onClick={() => inspectNode(n)}
              >
                <title>
                  {n.label} · {n.person ? n.id : 'membership anchor'}
                </title>
                <circle r={Math.max(11, r)} fill="transparent" />
                {selected && <circle r={r + 4} fill="none" stroke="#a85f32" strokeWidth="2" />}
                {n.person ? (
                  <circle r={r} fill="#256368" stroke="#fff" strokeWidth="1.7" />
                ) : (
                  <path d={`M 0 ${-r} L ${r} 0 L 0 ${r} L ${-r} 0 Z`} fill="#f5c47d" stroke="#774b24" />
                )}
                {settings.labels !== 'none' && (selected || (settings.labels === 'more' ? i < 16 : i < 3)) && (
                  <text
                    className="net-ink"
                    x={n.x > 700 ? -r - 5 : r + 5}
                    y="4"
                    textAnchor={n.x > 700 ? 'end' : 'start'}
                  >
                    {n.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="net-caption">
        <b>
          {graph.count.toLocaleString()} of {people.length.toLocaleString()} people
        </b>{' '}
        · Circles are people. Diamonds are businesses, places or skills. Lines show enabled, recorded connections
        between marks on this page.
      </p>
      {selectedId && settings.focus !== selectedId && (
        <div>
          <button
            onClick={() => {
              setting('focus', selectedId);
              setting('page', '0');
            }}
          >
            Focus selected neighbourhood
          </button>
        </div>
      )}
      <Pages page={page} count={people.length} change={(p) => setting('page', String(p))} />
      <label className="net-pick">
        Inspect a connection
        <select value={inspected ? inspection : ''} onChange={(e) => setInspection(e.target.value)}>
          <option value="">
            {graph.edges.length ? 'Choose a recorded connection' : 'No visible connections on this page'}
          </option>
          {graph.edges.map((edge) => (
            <option key={edgeKey(edge)} value={edgeKey(edge)}>
              {edge.label}
            </option>
          ))}
        </select>
      </label>
      {inspected && (
        <section className="net-connection" aria-label="Recorded connection">
          <strong>{inspected.label}</strong>
          <div>
            <button onClick={() => inspectNode(inspected.from)}>Inspect {inspected.from.label}</button>
            <button onClick={() => inspectNode(inspected.to)}>Inspect {inspected.to.label}</button>
          </div>
        </section>
      )}
      <Presentation props={props} />
    </div>
  );
}

function StarViews(props: ViewProps) {
  const { data, people, settings, setting, selectedId } = props;
  const basis = (settings.basis || bases[0]) as Basis;
  const layout = useMemo(() => arrange(people, data, basis), [people, data, basis]);
  const group = layout.groups.find((g) => g.id === settings.group);
  const galaxy = props.view === 'Community galaxy';
  const page = Math.max(0, Math.min(Number(settings.page || 0), Math.ceil(people.length / PAGE_SIZE) - 1));
  // Fit the current 2D page to its own anchors. The group inspector still counts all eligible people.
  const chart = useMemo(
    () =>
      !galaxy && people.length > PAGE_SIZE
        ? arrange(people.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), data, basis)
        : layout,
    [galaxy, people, page, data, basis, layout],
  );
  const visibleStars = galaxy ? [] : chart.stars;
  const selected = layout.stars.find((star) => star.person.id === selectedId);
  const selectedPage = selected ? Math.floor(layout.stars.indexOf(selected) / PAGE_SIZE) : page;

  const visibleAnchors = new Set(visibleStars.flatMap((s) => s.groups));

  const projectX = (x: number) => 450 + x * 300,
    projectY = (y: number) => 225 + y * 146;
  const titleById = useMemo(() => new Map(layout.groups.map((g) => [g.id, g.label])), [layout.groups]);
  const totalMemberships = layout.groups.reduce((total, g) => total + g.members.length, 0);
  const explanation: Record<Basis, string> = {
    'Family connections':
      'A group follows connected parent/child and spouse links. Unlinked people share a display area only.',
    'Recorded skills': 'All visible skills count. A person with several skills sits between their group anchors.',
    'Business sector':
      'All sectors reached through management or visible confirmed associations count once per person.',
    'Current residence': 'Groups use recorded residence labels, including custom places.',
    'Home area': 'Groups use recorded home areas. They do not establish cultural affiliation.',
    'Birth decade': 'Decades use visible recorded birth years. Unavailable years stay together.',
  };
  return (
    <div className="net-module">
      <div className="net-layout-controls">
        <label>
          Arrange by
          <select
            value={basis}
            onChange={(e) => {
              setting('basis', e.target.value);
              setting('group', '');
              setting('page', '0');
            }}
          >
            {bases.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label>
          Highlight group
          <select
            value={group?.id || ''}
            onChange={(e) => {
              const g = layout.groups.find((x) => x.id === e.target.value);
              setting('group', e.target.value);
              if (g) props.inspectGroup(g.label, g.members);
            }}
          >
            <option value="">All groups</option>
            {layout.groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label} · {g.members.length.toLocaleString()} people
              </option>
            ))}
          </select>
        </label>
      </div>
      {galaxy ? (
        <Galaxy stars={layout.stars} group={group?.id || ''} props={props} />
      ) : (
        <div className="net-stage net-night">
          <svg role="img" aria-label="Constellation of people and group anchors" viewBox="0 0 900 450">
            {visibleStars.flatMap((star) =>
              star.groups.map((id) => {
                const a = chart.anchors.get(id)!;
                return (
                  <line
                    key={JSON.stringify([star.person.id, id])}
                    x1={projectX(star.x)}
                    y1={projectY(star.y)}
                    x2={projectX(a.x)}
                    y2={projectY(a.y)}
                    stroke={id === group?.id ? '#fbdf94' : '#8aafc3'}
                    strokeOpacity={
                      Number(settings.opacity || defaults.opacity) * (group && group.id !== id ? 0.28 : 1)
                    }
                  />
                );
              }),
            )}
            {layout.groups
              .filter((g) => visibleAnchors.has(g.id))
              .map((g, i) => {
                const a = chart.anchors.get(g.id)!;
                return (
                  <g
                    key={g.id}
                    className="net-hit"
                    transform={`translate(${projectX(a.x)} ${projectY(a.y)})`}
                    onClick={() => {
                      setting('group', g.id);
                      props.inspectGroup(g.label, g.members);
                    }}
                  >
                    <title>
                      {g.label} · {g.members.length} people
                    </title>
                    <circle r="12" fill="transparent" />
                    <path d="M0 -6 L6 0 L0 6 L-6 0Z" stroke={layout.anchors.get(g.id)!.colour} fill="#102a3b" />
                    {settings.labels !== 'none' &&
                      (g.id === group?.id || (settings.labels === 'more' ? i < 8 : i < 2)) && (
                        <text className="net-label" y="-12" textAnchor="middle">
                          {g.label.length > 36 ? g.label.slice(0, 35) + '…' : g.label}
                        </text>
                      )}
                  </g>
                );
              })}
            {visibleStars.map((star, i) => {
              const isSelected = star.person.id === selectedId;
              const opacity = group && !star.groups.includes(group.id) ? 0.36 : 1;
              const colour =
                settings.colour === 'uniform'
                  ? '#96dfe8'
                  : star.groups.length > 1
                    ? star.colour
                    : layout.anchors.get(star.groups[0])!.colour;
              const r = Number(settings.size || 1) * (isSelected ? 6 : 4.8);
              return (
                <g
                  key={star.person.id}
                  className="net-hit"
                  opacity={opacity}
                  transform={`translate(${projectX(star.x)} ${projectY(star.y)})`}
                  onClick={() => props.selectPerson(star.person.id)}
                >
                  <title>
                    {star.person.displayName} · {star.groups.map((id) => titleById.get(id)).join(', ')}
                  </title>
                  <circle r="10" fill="transparent" />
                  <circle r={r * 1.85} fill={colour} fillOpacity="0.14" />
                  <circle r={r} fill={colour} />
                  <circle r="1.4" fill="#fff" />
                  {isSelected && <circle r={r + 5} fill="none" stroke="#fff" />}
                  {settings.labels !== 'none' && (isSelected || (settings.labels === 'more' && i < 12)) && (
                    <text className="net-label" x="10" y="4">
                      {star.person.displayName}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
      <p className="net-caption">
        <b>
          {(galaxy ? people.length : visibleStars.length).toLocaleString()} of {people.length.toLocaleString()}{' '}
          people
        </b>{' '}
        · {galaxy ? 'One point per person.' : 'Dots are people. Diamonds are group anchors.'} {explanation[basis]}
      </p>
      {!galaxy && selectedPage !== page && (
        <div>
          <button onClick={() => setting('page', String(selectedPage))}>Show selected person on chart</button>
        </div>
      )}
      {!galaxy && <Pages count={people.length} page={page} change={(p) => setting('page', String(p))} />}
      <p className="net-note">
        {layout.groups.length.toLocaleString()} display groups · {totalMemberships.toLocaleString()} group
        placements including unavailable values. Positions show the chosen arrangement only.{' '}
        {(basis === 'Recorded skills' || basis === 'Business sector') && settings.colour !== 'uniform'
          ? 'Gold marks have multiple memberships. '
          : ''}
        Unavailable information cannot establish absence.
      </p>
      {selected && (
        <div className="net-memberships">
          <b>{selected.person.displayName}</b>
          {selected.groups.map((id) => (
            <button
              key={id}
              onClick={() => {
                const g = layout.groups.find((g) => g.id === id)!;
                setting('group', id);
                props.inspectGroup(g.label, g.members);
              }}
            >
              {titleById.get(id)}
            </button>
          ))}
        </div>
      )}
      <Presentation props={props} />
    </div>
  );
}

export function Networks(props: ViewProps) {
  return props.view === 'Community network' ? <NetworkGraph {...props} /> : <StarViews {...props} />;
}
