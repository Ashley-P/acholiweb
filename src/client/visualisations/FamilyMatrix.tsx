import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { cardHeight, cardWidth, familyDiagram } from './family-layout';
import { familyBranches, familyIndex, type Branch } from './family-tree';
import type { ViewProps } from './workspace';
import { RelationshipMatrix } from './RelationshipMatrix';
import './family-matrix.css';
import './family-paper.css';

const mouseDragThreshold = 5;
const minimumZoom = 0.5;
const maximumZoom = 2;

function approachOffset(distance: number, extent: number) {
  return Math.max(-extent / 5, Math.min(extent / 5, distance / 2));
}

type ViewAnchor = { x: number; y: number } & (
  { key: string } | { diagramX: number; diagramY: number; zoom: number }
);

interface PanGesture {
  pointer: number;
  x: number;
  y: number;
  left: number;
  top: number;
  dragging: boolean;
}

function FamilyExplorer(props: ViewProps) {
  const { data, people, selectedId, settings, setting, selectPerson, recordedRoute } = props;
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
    () => (root ? familyDiagram(familyBranches(root, eligible, index, expanded, settings, recordedRoute), radial, index) : undefined),
    [root, eligible, index, expanded, settings, radial, recordedRoute],
  );
  const nodes = chart?.nodes;
  const active = (
    nodes?.find(n => n.branch.routeStep !== undefined && n.branch.person.id === selectedId) ??
    nodes?.find((n) => n.branch.key === settings.familyPath && n.branch.person.id === selectedId) ??
    nodes?.find((n) => n.branch.person.id === selectedId) ??
    nodes?.[0]
  )?.branch;
  const viewport = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLElement>(null);
  const gesture = useRef<PanGesture | null>(null);
  const suppressClick = useRef(false);
  const [panning, setPanning] = useState(false);
  function startPan(event: PointerEvent<HTMLDivElement>) {
    suppressClick.current = false;
    const target = event.target;
    if (event.pointerType !== 'mouse' || event.button !== 0 || !(target instanceof Element)
      || target.closest('.kin-branch-action, .kin-more')) return;
    const area = event.currentTarget;
    gesture.current = {
      pointer: event.pointerId, x: event.clientX, y: event.clientY,
      left: area.scrollLeft, top: area.scrollTop, dragging: false,
    };
    // Capturing on the pressed element keeps a stationary click on the card.
    target.setPointerCapture(event.pointerId);
  }
  function movePan(event: PointerEvent<HTMLDivElement>) {
    const pan = gesture.current;
    if (!pan || event.pointerId !== pan.pointer) return;
    const dx = event.clientX - pan.x;
    const dy = event.clientY - pan.y;
    if (!pan.dragging) {
      if (Math.hypot(dx, dy) < mouseDragThreshold) return;
      pan.dragging = true;
      suppressClick.current = true;
      setPanning(true);
    }
    event.currentTarget.scrollLeft = pan.left - dx;
    event.currentTarget.scrollTop = pan.top - dy;
  }
  function endPan(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerId !== gesture.current?.pointer) return;
    gesture.current = null;
    setPanning(false);
  }

  const [size, setSize] = useState({ width: 900, height: 520 });
  const anchor = useRef<ViewAnchor | null>(null);
  const pinchDistance = useRef<number | null>(null);
  const visibleRoot = useRef('');
  const arrivedRoute = useRef<typeof recordedRoute>(undefined);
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
    const area = viewport.current;
    const routeArrival = recordedRoute && arrivedRoute.current !== recordedRoute;
    if (routeArrival && area && (size.width !== area.clientWidth || size.height !== area.clientHeight)) return;
    if (visibleRoot.current !== cameraHome || routeArrival) {
      visibleRoot.current = cameraHome;
      if (area) {
        const target = props.visitorPersonId && settings.treeZoom !== 'fit'
          ? nodes?.find(n => n.branch.key === active?.key) : undefined;
        area.scrollLeft = (target?.x ?? chart.width / 2) * zoom;
        area.scrollTop = (target?.y ?? chart.height / 2) * zoom;
        if (routeArrival && target) {
          const previous = nodes?.find(n => n.branch.routeStep === recordedRoute.length - 2);
          if (previous) {
            area.scrollLeft += approachOffset((previous.x - target.x) * zoom, size.width);
            area.scrollTop += approachOffset((previous.y - target.y) * zoom, size.height);
          }
          arrivedRoute.current = recordedRoute;
          keyButton(target.branch.key)?.querySelector('button')?.focus({ preventScroll: true });
          paper.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }
    }
    if (anchor.current) {
      const old = anchor.current;
      const point = 'key' in old
        ? nodes?.find((n) => n.branch.key === old.key)
        : { x: old.diagramX, y: old.diagramY };
      if (point && area) {
        area.scrollLeft = size.width / 2 + point.x * zoom - old.x;
        area.scrollTop = size.height / 2 + point.y * zoom - old.y;
      }
      anchor.current = null;
    }
  }, [chart, root?.id, selectedId, zoom, size, radial, props.resetKey, recordedRoute, active?.key, settings.arrival]);
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const area = element;

    function zoomAt(ratio: number, clientX: number, clientY: number) {
      const pending = anchor.current;
      const scale = pending && 'zoom' in pending ? pending.zoom : zoom;
      // Fit tree can settle below the regular minimum on a wide branch.
      const next = Math.max(Math.min(scale, fit, minimumZoom), Math.min(maximumZoom, scale * ratio));
      if (next === scale) return;
      const rect = area.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      anchor.current = {
        x, y, zoom: next,
        diagramX: (area.scrollLeft + x - size.width / 2) / zoom,
        diagramY: (area.scrollTop + y - size.height / 2) / zoom,
      };
      setting('treeZoom', String(next));
    }

    function wheel(event: WheelEvent) {
      const { deltaMode, deltaY } = event;
      if (!deltaY || event.ctrlKey) return;
      event.preventDefault();
      if (gesture.current) return;
      const unit = deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : deltaMode === WheelEvent.DOM_DELTA_PAGE ? size.height : 1;
      zoomAt(Math.exp(-deltaY * unit / 350), event.clientX, event.clientY);
    }

    function trackPinch(event: TouchEvent) {
      const [first, second] = event.touches;
      if (event.touches.length !== 2 || !area.contains(first.target as Node)
        || !area.contains(second.target as Node)) {
        pinchDistance.current = null;
        return;
      }
      if (event.cancelable) event.preventDefault();
      suppressClick.current = true;
      const distance = Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
      const previous = pinchDistance.current;
      pinchDistance.current = distance;
      if (previous && distance) {
        zoomAt(distance / previous, (first.clientX + second.clientX) / 2, (first.clientY + second.clientY) / 2);
      }
    }

    area.addEventListener('wheel', wheel, { passive: false });
    const touchEvents = ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const;
    for (const event of touchEvents) area.addEventListener(event, trackPinch, { passive: false });
    return () => {
      area.removeEventListener('wheel', wheel);
      for (const event of touchEvents) area.removeEventListener(event, trackPinch);
    };
  }, [root?.id, fit, setting, size, zoom]);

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
    if (!branch.referenceTo && branch.available && !branch.expanded) expand(branch, true);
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
  const onTrail = (key: string) => active.key === key || active.key.startsWith(key + '/');
  const wires = chart.wires.map(wire => {
    // A connector between reused cards can have a different key from its endpoint.
    const routeStep = wire.key === wire.to.branch.key ? wire.to.branch.routeStep : undefined;
    return { ...wire, routeStep, traced: recordedRoute ? routeStep !== undefined : onTrail(wire.key) };
  }).sort((a, b) => Number(a.traced) - Number(b.traced));
  const hasRepeats = chart.nodes.some(({ branch }) => branch.referenceTo);
  return (
    <section ref={paper} className="family-paper" aria-label="Family explorer diagram">
      <header className="kin-command">
        <div>
          <h2>Family of {root.displayName}</h2>
          <p aria-live="polite">
            {props.recordedRouteUnavailable ? 'This recorded route is no longer available. Check the person’s profile.'
              : recordedRoute ? 'Recorded route · ' + active.person.displayName
              : active.key === root.id ? 'Starting person' : active.path + ' · ' + active.person.displayName}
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
          <button disabled={root.id === active.person.id} onClick={() => setRoot(active)}>
            Centre on this person
          </button>
        </div>
      </header>
      <div
        className={'kin-surface' + (panning ? ' is-panning' : '')}
        onPointerDown={startPan}
        onPointerMove={movePan}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        onLostPointerCapture={endPan}
        onClickCapture={event => {
          if (event.detail > 0 && suppressClick.current) {
            suppressClick.current = false;
            event.stopPropagation();
          }
        }}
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
              {wires.map(({ key, from, to, type, path, routeStep, traced }) => (
                <g key={key} className={radial ? undefined : type}
                  data-from={from.branch.person.id} data-to={to.branch.person.id} data-link={type}
                  data-route-step={routeStep}>
                  {!radial && <path d={path} className="kin-wire-clearance" />}
                  <path d={path} className={traced ? 'traced' : undefined} />
                </g>
              ))}
            </svg>
            {chart.nodes.map(({ branch, x, y }) => {
              const label = branch.person.displayName + ' ' + branch.person.id;
              const carried = props.highlighted?.has(branch.person.id);
              const traced = recordedRoute ? branch.routeStep !== undefined : onTrail(branch.key);
              return (
                <div
                  key={branch.key}
                  className={
                    'kin-record' +
                    (traced ? ' on-trail' : '') +
                    (branch.key === active.key ? ' active' : '') +
                    (carried ? ' carried-person' : '') +
                    (branch.referenceTo ? ' reference' : '')
                  }
                  data-branch={branch.key}
                  data-reference-to={branch.referenceTo}
                  data-route-step={branch.routeStep}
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
                    aria-description={branch.referenceTo ? 'Same person shown in another branch' : undefined}
                    onClick={() => follow(branch)}
                  >
                    <span>
                      {branch.relation}
                      {branch.referenceTo ? ' · Repeat' : ''}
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
              : chart.nodes.length + ' visible cards'}
        </span>
        {(!radial && wires.length > 0 || hasRepeats) && (
          <ul className="kin-key" aria-label="Diagram key">
            {!radial && <>
              {wires.some(wire => wire.type === 'parent-child') &&
                <li><i className="parent-child" /> Parent → child</li>}
              {wires.some(wire => wire.type === 'current-spouse') &&
                <li><i className="current-spouse" /> Current spouse</li>}
              {wires.some(wire => wire.type === 'past-spouse') &&
                <li><i className="past-spouse" /> Past spouse</li>}
              {wires.some(wire => wire.type === 'sibling') &&
                <li><i className="sibling" /> Sibling</li>}
            </>}
            {hasRepeats && <li>Repeat card · same person and ID</li>}
          </ul>
        )}
        <div className="kin-tools">
          <button
            aria-label="Zoom out family tree"
            disabled={zoom <= minimumZoom}
            onClick={() => {
              anchorHere(active.key);
              setting('treeZoom', String(Math.max(minimumZoom, zoom / 1.2)));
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
            disabled={zoom >= maximumZoom}
            onClick={() => {
              anchorHere(active.key);
              setting('treeZoom', String(Math.min(maximumZoom, zoom * 1.2)));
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
