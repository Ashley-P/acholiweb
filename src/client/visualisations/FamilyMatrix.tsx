import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { familyBranches, familyIndex, type Branch } from './family-tree';
import type { ViewProps } from './workspace';
import { RelationshipMatrix } from './RelationshipMatrix';
import './family-matrix.css';
import './family-paper.css';

const cardWidth = 168,
  cardHeight = 74,
  stepX = 198,
  stepY = 146;
type Node = { branch: Branch; x: number; y: number; parent?: Node };
function diagram(tree: Branch, radial: boolean) {
  const nodes: Node[] = [{ branch: tree, x: 0, y: 0 }];
  if (radial) {
    function place(parent: Node, from: number, to: number) {
      const children = parent.branch.children;
      children.forEach((branch, i) => {
        const slice = (to - from) / children.length,
          angle = from + (i + 0.5) * slice;
        const r = branch.depth * Math.max(190, children.length * 35);
        const child = { branch, x: Math.cos(angle) * r * 1.3, y: Math.sin(angle) * r, parent };
        nodes.push(child);
        place(child, from + i * slice, from + (i + 1) * slice);
      });
    }
    place(nodes[0], -Math.PI / 2, Math.PI * 1.5);
  } else {
    const occupied = new Map<number, Set<number>>([[0, new Set([0])]]);
    for (let index = 0; index < nodes.length; index++) {
      const parent = nodes[index];
      const byRow = new Map<number, Branch[]>();
      for (const child of parent.branch.children) {
        const row = byRow.get(child.generation) ?? [];
        row.push(child);
        byRow.set(child.generation, row);
      }
      for (const [generation, children] of byRow) {
        const used = occupied.get(generation) ?? new Set<number>();
        occupied.set(generation, used);
        children.forEach((branch, i) => {
          const near = Math.round(parent.x / stepX) + i - Math.floor(children.length / 2);
          let lane = near,
            d = 0;
          while (used.has(lane)) {
            d++;
            lane = near + (d % 2 ? 1 : -1) * Math.ceil(d / 2);
          }
          used.add(lane);
          nodes.push({ branch, x: lane * stepX, y: generation * stepY, parent });
        });
      }
    }
  }
  const minX = Math.min(...nodes.map((n) => n.x)) - cardWidth / 2 - 28;
  const minY = Math.min(...nodes.map((n) => n.y)) - cardHeight / 2 - 32;
  nodes.forEach((n) => {
    n.x -= minX;
    n.y -= minY;
  });
  return {
    nodes,
    width: Math.max(...nodes.map((n) => n.x)) + cardWidth / 2 + 28,
    height: Math.max(...nodes.map((n) => n.y)) + cardHeight / 2 + 32,
  };
}
function connection(node: Node) {
  const a = node.parent!,
    x = node.x,
    y = node.y;
  if (a.y === y) {
    const direction = x > a.x ? 1 : -1,
      ax = a.x + (direction * cardWidth) / 2,
      bx = x - (direction * cardWidth) / 2;
    if (Math.abs(x - a.x) <= stepX) return 'M' + ax + ' ' + y + 'H' + bx;
    const top = y - cardHeight / 2 - 18;
    return 'M' + a.x + ' ' + (y - cardHeight / 2) + 'V' + top + 'H' + x + 'V' + (y - cardHeight / 2);
  }
  const sign = y > a.y ? 1 : -1,
    from = a.y + (sign * cardHeight) / 2,
    to = y - (sign * cardHeight) / 2,
    middle = (from + to) / 2;
  return 'M' + a.x + ' ' + from + 'C' + a.x + ' ' + middle + ' ' + x + ' ' + middle + ' ' + x + ' ' + to;
}

function FamilyExplorer(props: ViewProps) {
  const { data, people, selectedId, settings, setting, selectPerson } = props;
  const index = useMemo(() => familyIndex(data.relationships), [data.relationships]);
  const eligible = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const root = eligible.get(settings.focus) || eligible.get(props.visitorPersonId || '') || people[0];
  const expandedKey = 'expanded-' + (root?.id || '');
  const expanded = useMemo(
    () => new Set<string>(JSON.parse(settings[expandedKey] || '[]')),
    [settings[expandedKey]],
  );
  const radial = settings.arrangement === 'radial';
  const chart = useMemo(
    () => (root ? diagram(familyBranches(root, eligible, index, expanded, settings), radial) : undefined),
    [root, eligible, index, expanded, settings, radial],
  );
  const nodes = chart?.nodes;
  const active = (
    nodes?.find((n) => n.branch.key === settings.familyPath && n.branch.person.id === selectedId) ??
    nodes?.find((n) => n.branch.person.id === selectedId) ??
    nodes?.[0]
  )?.branch;
  const viewport = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 900, height: 520 });
  const anchor = useRef<{ key: string; x: number; y: number } | null>(null);
  const visibleRoot = useRef('');
  const fit = chart
    ? Math.min(1.45, Math.max(1, size.width - 28) / chart.width, Math.max(1, size.height - 30) / chart.height)
    : 1;
  const zoom = settings.treeZoom === 'fit' ? fit
    : Number(settings.treeZoom) || (props.visitorPersonId ? Math.max(0.92, fit) : fit);
  const keyButton = (key: string) =>
    viewport.current?.querySelector<HTMLElement>('[data-branch="' + CSS.escape(key) + '"]');
  function anchorHere(key: string) {
    const button = keyButton(key),
      area = viewport.current;
    if (!button || !area) return;
    const r = button.getBoundingClientRect(),
      v = area.getBoundingClientRect();
    anchor.current = { key, x: r.left + r.width / 2 - v.left, y: r.top + r.height / 2 - v.top };
  }
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const measure = () =>
      setSize((old) =>
        old.width === el.clientWidth && old.height === el.clientHeight
          ? old
          : { width: el.clientWidth, height: el.clientHeight },
      );
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(el);
    return () => observer.disconnect();
  }, [!!root]);
  useLayoutEffect(() => {
    if (!root || !chart) return;
    if (selectedId && eligible.has(selectedId) && !nodes?.some((n) => n.branch.person.id === selectedId)) {
      setting('focus', selectedId);
      setting('familyPath', selectedId);
      return;
    }
    const cameraHome = [root.id, radial, props.resetKey, settings.arrival].join('/');
    if (visibleRoot.current !== cameraHome) {
      visibleRoot.current = cameraHome;
      const area = viewport.current;
      if (area) {
        const target = props.visitorPersonId && settings.treeZoom !== 'fit'
          ? nodes?.find(n => n.branch.key === active?.key) : undefined;
        area.scrollLeft = (target?.x ?? chart.width / 2) * zoom;
        area.scrollTop = (target?.y ?? chart.height / 2) * zoom;
      }
    }
    if (anchor.current) {
      const old = anchor.current,
        node = nodes?.find((n) => n.branch.key === old.key),
        area = viewport.current;
      if (node && area) {
        area.scrollLeft = size.width / 2 + node.x * zoom - old.x;
        area.scrollTop = size.height / 2 + node.y * zoom - old.y;
      }
      anchor.current = null;
    }
  }, [chart, root?.id, selectedId, zoom, size, radial, props.resetKey]);
  function expand(branch: Branch, open: boolean) {
    const next = new Set(expanded);
    if (open) next.add(branch.person.id);
    else {
      next.delete(branch.person.id);
      if (active?.key.startsWith(branch.key + '/')) {
        setting('familyPath', branch.key);
        selectPerson(branch.person.id);
      }
    }
    setting(expandedKey, JSON.stringify([...next]));
  }
  function follow(branch: Branch) {
    anchorHere(branch.key);
    if (!settings.treeZoom) setting('treeZoom', String(zoom));
    setting('familyPath', branch.key);
    if (!branch.reference && branch.available && !branch.expanded) expand(branch, true);
    selectPerson(branch.person.id);
  }
  function setRoot(branch: Branch) {
    setting('focus', branch.person.id);
    setting('familyPath', branch.person.id);
    setting('expanded-' + branch.person.id, '[]');
    setting('treeZoom', '');
    visibleRoot.current = '';
    selectPerson(branch.person.id);
  }
  if (!chart || !active || !root) return <p className="kin-empty">No people match these filters.</p>;
  const activeNode = active;
  return (
    <section className="family-paper" aria-label="Family explorer diagram">
      <header className="kin-command">
        <div>
          <h2>Family of {root.displayName}</h2>
          <p aria-live="polite">
            {active.key === root.id ? 'Starting person' : active.path + ' · ' + active.person.displayName}
          </p>
        </div>
        <div className="kin-tools">
          <label className="sr-only" htmlFor="kin-arrange">
            Family arrangement
          </label>
          <select
            id="kin-arrange"
            value={radial ? 'radial' : 'tree'}
            onChange={(e) => {
              setting('arrangement', e.target.value);
              setting('treeZoom', '');
            }}
          >
            <option value="tree">Generations</option>
            <option value="radial">Radial</option>
          </select>
          <button disabled={root.id === active.person.id} onClick={() => setRoot(activeNode)}>
            Centre on this person
          </button>
        </div>
      </header>
      <div
        className="kin-surface"
        ref={viewport}
        role="group"
        aria-label={radial ? 'Radial family diagram' : 'Recorded family branches'}
        tabIndex={0}
      >
        <div
          className="kin-page"
          style={{ width: size.width + chart.width * zoom, height: size.height + chart.height * zoom }}
        >
          <div
            className="kin-drawing"
            style={{
              left: size.width / 2,
              top: size.height / 2,
              width: chart.width,
              height: chart.height,
              transform: 'scale(' + zoom + ')',
            }}
          >
            <svg width={chart.width} height={chart.height} aria-hidden="true" className="kin-wires">
              {chart.nodes.filter(n => n.parent)
                .sort((a, b) => Number(active.key.startsWith(a.branch.key + '/') || active.key === a.branch.key)
                  - Number(active.key.startsWith(b.branch.key + '/') || active.key === b.branch.key))
                .map((n) => (
                  <path
                    key={n.branch.key}
                    d={connection(n)}
                    className={
                      active.key === n.branch.key || active.key.startsWith(n.branch.key + '/') ? 'traced' : ''
                    }
                  />
                ))}
            </svg>
            {chart.nodes.map(({ branch, x, y }) => {
              const label = branch.person.displayName + ' ' + branch.person.id;
              const carried = props.highlighted?.has(branch.person.id);
              const traced = active.key === branch.key || active.key.startsWith(branch.key + '/');
              return (
                <div
                  key={branch.key}
                  className={
                    'kin-record' +
                    (traced ? ' on-trail' : '') +
                    (branch.key === active.key ? ' active' : '') +
                    (carried ? ' carried-person' : '') +
                    (branch.reference ? ' reference' : '')
                  }
                  data-branch={branch.key}
                  style={{
                    left: x - cardWidth / 2,
                    top: y - cardHeight / 2,
                    width: cardWidth,
                    height: cardHeight,
                  }}
                >
                  <button
                    className="kin-person"
                    aria-pressed={branch.key === active.key}
                    aria-label={
                      (radial ? 'Radial point ' : 'Inspect relative ') +
                      label +
                      (radial ? ', ' + branch.path : '')
                    }
                    onClick={() => follow(branch)}
                  >
                    <span>
                      {branch.relation}
                      {branch.reference ? ' · Reference' : ''}
                    </span>
                    <strong>{branch.person.displayName}</strong>
                    <small>{branch.key === active.key && 'Selected · '}{branch.person.id}{carried && ' · Highlighted'}</small>
                  </button>
                  {branch.depth > 0 && branch.available > 0 && (
                    <button
                      className="kin-branch-action"
                      aria-expanded={branch.expanded}
                      aria-label={(branch.expanded ? 'Collapse ' : 'Expand ') + label}
                      onClick={() => {
                        anchorHere(branch.key);
                        if (!settings.treeZoom) setting('treeZoom', String(zoom));
                        expand(branch, !branch.expanded);
                      }}
                    >
                      {branch.expanded ? '−' : '+'}
                    </button>
                  )}
                  {branch.expanded && branch.children.length < branch.available && (
                    <button
                      className="kin-more"
                      onClick={() => {
                        anchorHere(branch.key);
                        setting('limit-' + branch.key, String(branch.children.length + 8));
                      }}
                    >
                      More relatives (+{branch.available - branch.children.length})
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <footer className="kin-foot">
        <span>
          {!chart.nodes[0].branch.available
            ? 'No family links in this selection'
            : people.length !== data.people.length
              ? 'Relatives matching current filters'
              : chart.nodes.length + ' visible records'}
        </span>
        <div className="kin-tools">
          <button
            aria-label="Zoom out family tree"
            disabled={zoom <= 0.5}
            onClick={() => {
              anchorHere(active.key);
              setting('treeZoom', String(Math.max(0.5, zoom / 1.2)));
            }}
          >
            −
          </button>
          <button
            onClick={() => {
              setting('treeZoom', 'fit');
              visibleRoot.current = '';
              anchor.current = null;
              if (viewport.current) {
                viewport.current.scrollLeft = chart.width * fit / 2;
                viewport.current.scrollTop = chart.height * fit / 2;
              }
            }}
          >
            Fit tree
          </button>
          <button
            aria-label="Zoom in family tree"
            disabled={zoom >= 2}
            onClick={() => {
              anchorHere(active.key);
              setting('treeZoom', String(Math.min(2, zoom * 1.2)));
            }}
          >
            +
          </button>
        </div>
      </footer>
    </section>
  );
}
export function FamilyMatrix(props: ViewProps) {
  return props.view === 'Family explorer' ? <FamilyExplorer {...props} /> : <RelationshipMatrix {...props} />;
}
