import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { type Layer, type NetEdge, type NetNode } from './arrangements';
import type { NetworkLayout } from './network-layout';

type ScreenNode = { n: NetNode; x: number; y: number };
type Camera = { x: number; y: number; zoom: number };
const home: Camera = { x: 0, y: 0, zoom: 1 };
const colours = ['#a4d4bf', '#8bc2ac', '#b6caa0', '#8fc3cb', '#c1c79c', '#91bfc1'];
export const inks: Record<Layer, string> = {
  'Parent / child': '#80b5a9',
  'Current spouses': '#dfb685',
  'Past spouses': '#c29cb9',
  Management: '#d7a3df',
  'Confirmed associations': '#86c8ea',
  'Recorded places': '#c8d798',
  'Recorded skills': '#e9b589',
};
type Props = {
  graph: NetworkLayout;
  active: Layer[];
  selected: string;
  findSequence?: number;
  highlighted?: ReadonlySet<string>;
  carrying?: boolean;
  inspected?: NetEdge;
  resetKey: number;
  paused: boolean;
  onNode: (node: NetNode) => void;
  onEdge: (edge: NetEdge) => void;
};
function transform(camera: Camera, width: number, height: number, carrying?: boolean) {
  const mobile = matchMedia('(max-width: 760px)').matches;
  const top = Math.min(height * 0.4, (carrying ? 152 : 115) + (mobile ? 40 : 0));
  const bottom = Math.min(height * 0.28, mobile ? 120 : width < 540 ? 80 : 58);
  const available = height - top - bottom;
  const sx = width * 0.445 * camera.zoom,
    sy = available * 0.48 * camera.zoom;
  return { sx, sy, ox: width * 0.5 - camera.x * sx, oy: top + available * 0.5 - camera.y * sy, top, bottom };
}

export function NetworkCanvas(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<Camera>({ ...home });
  const size = useRef({ width: 0, height: 0 });
  const current = useRef(props);
  current.current = props;
  const task = useRef(0);
  const goal = useRef(home);
  const selection = useRef('');
  const previousSelection = useRef('');
  const arrival = useRef(1);
  const hits = useRef<ScreenNode[]>([]);
  const [hovered, setHovered] = useState<ScreenNode>();
  const lines = useRef<{ e: NetEdge; x: number; y: number; ex: number; ey: number }[]>([]);
  const press = useRef<{ x: number; y: number; start: Camera; drag: boolean } | null>(null);
  function cameraSettled() {
    const view = camera.current;
    const destination = goal.current;
    return view.x === destination.x && view.y === destination.y && view.zoom === destination.zoom;
  }
  function draw() {
    const el = canvas.current,
      { width, height } = size.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx || !width || !height) return;
    const { graph, active, selected, inspected, highlighted } = current.current;
    const view = camera.current,
      t = transform(view, width, height, current.current.carrying);
    ctx.setTransform(el.width / width, 0, 0, el.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const focusIsland = graph.islandIndex.get(selected);
    for (const [i, island] of graph.islands.entries()) {
      const x = t.ox + island.x * t.sx, y = t.oy + island.y * t.sy;
      const rx = island.rx * t.sx, ry = island.ry * t.sy;
      if (x + rx < 0 || x - rx > width || y + ry < 0 || y - ry > height) continue;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = i === focusIsland ? '#e7ca7520' : '#a8c3ac0b';
      ctx.strokeStyle = i === focusIsland ? '#e7ca756b' : '#a8c3ac38';
      ctx.lineWidth = 0.75;
      ctx.fill();
      ctx.stroke();
    }
    const selectedNode = graph.nodes.get(selected);
    const connected = new Set<string>();
    for (const e of graph.incident.get(selected) ?? [])
      if (active.includes(e.layer)) {
        connected.add(e.from.id);
        connected.add(e.to.id);
      }
    const allowedAnchors = new Set<string>();
    const drawnLines = lines.current;
    drawnLines.length = 0;
    const detail = view.zoom > 2 || graph.personCount < 100;
    const paths = new Map<string, { path: Path2D; layer: Layer; alpha: number; width: number }>();
    for (const e of graph.edges) {
      if (!active.includes(e.layer)) continue;
      const focus = selected === e.from.id || selected === e.to.id || inspected === e;
      // Dense optional layers stay enabled and countable at the overview.
      // Draw their local geometry as the camera zooms or a record is inspected.
      if (!e.to.person && !focus && !detail) continue;
      if (!e.to.person) allowedAnchors.add(e.to.id);
      const x = t.ox + e.from.x * t.sx,
        y = t.oy + e.from.y * t.sy,
        ex = t.ox + e.to.x * t.sx,
        ey = t.oy + e.to.y * t.sy;
      if (Math.max(x, ex) < 0 || Math.min(x, ex) > width || Math.max(y, ey) < 0 || Math.min(y, ey) > height)
        continue;
      const alpha = focus ? 0.56 + 0.43 * arrival.current : selectedNode ? 0.17 : detail ? 0.53 : 0.44;
      const key = e.layer + (focus ? ':focus' : '');
      let batch = paths.get(key);
      if (!batch) {
        batch = { path: new Path2D(), layer: e.layer, alpha, width: focus ? 2.25 : detail ? 1.05 : 0.72 };
        paths.set(key, batch);
      }
      batch.path.moveTo(x, y);
      batch.path.lineTo(ex, ey);
      if (focus || detail) drawnLines.push({ e, x, y, ex, ey });
    }
    for (const { path, layer, alpha, width } of [...paths.values()].sort((a, b) => a.width - b.width)) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = inks[layer];
      ctx.lineWidth = width;
      ctx.setLineDash(layer === 'Past spouses' ? [3, 3] : []);
      ctx.stroke(path);
    }
    ctx.setLineDash([]);
    const points = hits.current;
    points.length = 0;
    const labels: { node: NetNode; x: number; y: number; rank: number }[] = [];
    const small = graph.personCount <= 90;
    ctx.globalAlpha = 1;
    let personMarks = 0;
    function mark(n: NetNode) {
      if (!ctx) return;
      if (!n.person && !allowedAnchors.has(n.id)) return;
      const x = t.ox + n.x * t.sx,
        y = t.oy + n.y * t.sy;
      if (x < 0 || x > width || y < 0 || y > height) return;
      const isSelected = n.id === selected;
      const adjacent = connected.has(n.id);
      const nearby = isSelected || adjacent || n === inspected?.from || n === inspected?.to;
      const carried = highlighted?.has(n.id);
      const r = isSelected
        ? 6
        : nearby
          ? 4.3
          : n.person
            ? Math.min(4.8, (small ? 3.8 : carried ? 2.15 : 1.35) * Math.sqrt(view.zoom))
            : 4;
      const colour = graph.colourIndex.get(n.id) ?? -1;
      ctx.globalAlpha = selectedNode && !nearby && !carried ? 0.38 : 1;
      ctx.fillStyle = isSelected
        ? '#ffdf95'
        : carried ? '#75eeff' : n.person
          ? colour < 0
            ? '#8caaa0'
            : colours[colour]
          : '#ebba7b';
      ctx.beginPath();
      if (n.person) {
        ctx.arc(x, y, r, 0, Math.PI * 2);
        personMarks++;
      } else {
        ctx.moveTo(x, y - r - 1);
        ctx.lineTo(x + r + 1, y);
        ctx.lineTo(x, y + r + 1);
        ctx.lineTo(x - r - 1, y);
        ctx.closePath();
      }
      ctx.fill();
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = '#ffdf95';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 12 + 13 * arrival.current, 0, Math.PI * 2);
        ctx.strokeStyle = '#edc875';
        ctx.globalAlpha = 0.65 - 0.42 * arrival.current;
        ctx.stroke();
      }
      if (n.id === previousSelection.current && !isSelected && arrival.current < 1) {
        ctx.globalAlpha = 0.7 * (1 - arrival.current);
        ctx.strokeStyle = '#ffe1a0';
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.stroke();
      }
      points.push({ n, x, y });
      if (y >= t.top - 12 && y <= height - t.bottom + 10 &&
        (isSelected || (nearby && detail) || (view.zoom > 4 && (!selected || carried)) || small))
        labels.push({ node: n, x, y, rank: isSelected ? 0 : nearby ? 1 : carried || !n.person ? 2 : 3 });
    }
    const foreground: NetNode[] = [];
    for (const n of graph.nodes.values()) {
      if (n.id === selected || highlighted?.has(n.id) || connected.has(n.id) ||
        n === inspected?.from || n === inspected?.to || n.id === previousSelection.current) foreground.push(n);
      else mark(n);
    }
    for (const n of foreground) if (n !== selectedNode) mark(n);
    if (selectedNode) mark(selectedNode);
    ctx.globalAlpha = 1;
    const placed: { left: number; right: number; top: number }[] = [];
    for (const { node, x, y, rank } of labels.sort((a, b) => a.rank - b.rank)) {
      if (placed.length >= (view.zoom > 4 ? 32 : 16)) break;
      ctx.font = (rank === 0 ? '600 ' : '') + (rank < 2 ? '13' : '11') + 'px system-ui';
      const w = ctx.measureText(node.label).width;
      const box = [[x + 12, y - 18], [x - w - 12, y - 18], [x + 12, y + 7], [x - w - 12, y + 7]]
        .map(([left, top]) => [Math.max(4, Math.min(width - w - 5, left)),
          Math.max(t.top - 8, Math.min(height - t.bottom, top))])
        .find(([left, top]) => !placed.some(
          (other) => Math.abs(other.top - top) < 16 && other.left < left + w + 6 && other.right > left - 6,
        ));
      if (!box) continue;
      const [left, top] = box;
      placed.push({ left, right: left + w, top });
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0d241f';
      ctx.strokeText(node.label, left, top + 11);
      ctx.fillStyle = rank === 0 ? '#fff0b7' : rank === 1 ? '#e7f3dc' : '#b6c9bb';
      ctx.fillText(node.label, left, top + 11);
    }
    el.dataset.personCount = String(personMarks);
    el.dataset.highlightedCount = String(highlighted?.size ?? 0);
    el.dataset.zoom = view.zoom.toFixed(3);
    el.dataset.cameraSettled = String(cameraSettled());
    el.dataset.selectedInFrame = String(Boolean(selectedNode && points.at(-1)?.n === selectedNode));
  }
  function travel(to: Camera, duration = 640, changingPerson = false) {
    setHovered(undefined);
    cancelAnimationFrame(task.current);
    goal.current = to;
    const from = { ...camera.current };
    if (current.current.paused || matchMedia('(prefers-reduced-motion: reduce)').matches || !duration) {
      camera.current = to;
      arrival.current = 1;
      draw();
      return;
    }
    const start = performance.now();
    const distance = Math.hypot(from.x - to.x, from.y - to.y);
    const flyout = Math.min(from.zoom, to.zoom, Math.max(1, 1.8 / Math.max(0.01, distance)));
    if (changingPerson) arrival.current = 0;
    function step(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / duration)),
        k = t * t * (3 - 2 * t);
      const interpolatedZoom = Math.exp(Math.log(from.zoom) * (1 - k) + Math.log(to.zoom) * k);
      const dip = Math.sin(Math.PI * k) * (1 - flyout / Math.min(from.zoom, to.zoom));
      const zoom = interpolatedZoom * (1 - dip);
      // Ease the destination's screen offset during zoom-in and the origin's
      // offset during zoom-out so both can stay in frame through travel.
      const remaining = flyout < Math.min(from.zoom, to.zoom) ? 1 - k
        : to.zoom >= from.zoom ? (1 - k) * from.zoom / zoom : 1 - k * to.zoom / zoom;
      camera.current = t === 1 ? to : {
        x: to.x + (from.x - to.x) * remaining,
        y: to.y + (from.y - to.y) * remaining,
        zoom,
      };
      arrival.current = changingPerson ? k : 1;
      draw();
      if (t < 1) task.current = requestAnimationFrame(step);
    }
    draw();
    task.current = requestAnimationFrame(step);
  }
  function zoomBy(factor: number, clientX?: number, clientY?: number) {
    const start = camera.current,
      zoom = Math.max(1, Math.min(45, start.zoom * factor));
    const { width, height } = size.current;
    const { sx, sy, ox, oy } = transform(home, width, height, current.current.carrying);
    const box = canvas.current!.getBoundingClientRect();
    const dx = clientX === undefined ? 0 : (clientX - box.left - ox) / sx;
    const dy = clientY === undefined ? 0 : (clientY - box.top - oy) / sy;
    travel(
      zoom === 1
        ? { ...home }
        : {
            x: start.x + dx * (1 / start.zoom - 1 / zoom),
            y: start.y + dy * (1 / start.zoom - 1 / zoom),
            zoom,
          },
      0,
    );
  }
  useLayoutEffect(() => {
    const el = canvas.current!;
    function resize() {
      setHovered(undefined);
      const box = el.getBoundingClientRect();
      const dpr = Math.min(1.6, devicePixelRatio);
      el.width = Math.max(1, Math.round(box.width * dpr));
      el.height = Math.max(1, Math.round(box.height * dpr));
      size.current = { width: box.width, height: box.height };
      draw();
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    const wheel = (ev: WheelEvent) => {
      ev.preventDefault();
      zoomBy(Math.exp(-ev.deltaY * 0.002), ev.clientX, ev.clientY);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      cancelAnimationFrame(task.current);
      observer.disconnect();
      el.removeEventListener('wheel', wheel);
    };
  }, []);
  useLayoutEffect(() => {
    draw();
  }, [props.graph, props.active, props.inspected, props.selected, props.highlighted, props.carrying]);
  useLayoutEffect(() => {
    const node = props.graph.nodes.get(props.selected);
    previousSelection.current = selection.current;
    selection.current = props.selected;
    if (node) {
      const previous = props.graph.nodes.get(previousSelection.current);
      const base = Math.min(32, Math.max(2.4, Math.sqrt(props.graph.personCount) * 0.29));
      const delta = previous ? Math.max(Math.abs(previous.x - node.x), Math.abs(previous.y - node.y)) : Infinity;
      const framed = previous && delta > 0.001 && delta * base < 2.1 ? previous : node;
      travel(
        { x: node.x * 0.73 + framed.x * 0.27, y: node.y * 0.73 + framed.y * 0.27,
          zoom: framed === node ? base : Math.min(base, 1.07 / delta) },
        previous ? 720 : 920,
        true,
      );
    } else travel({ ...home });
    return () => cancelAnimationFrame(task.current);
  }, [props.graph, props.selected, props.resetKey, props.findSequence]);
  useEffect(() => {
    if (props.paused) travel(camera.current, 0);
  }, [props.paused]);
  function point(ev: PointerEvent<HTMLCanvasElement>) {
    const rect = ev.currentTarget.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }
  useEffect(() => {
    if (!hovered) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') setHovered(undefined);
    }
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [hovered]);
  function nearestNode(x: number, y: number, radius: number) {
    let nearest: ScreenNode | undefined;
    let closestDistanceSquared = radius * radius;
    for (const hit of hits.current) {
      const distanceSquared = (x - hit.x) ** 2 + (y - hit.y) ** 2;
      if (distanceSquared < closestDistanceSquared) {
        closestDistanceSquared = distanceSquared;
        nearest = hit;
      }
    }
    return nearest;
  }
  function move(ev: PointerEvent<HTMLCanvasElement>) {
    const p = point(ev);
    const op = press.current;
    if (!op) {
      if (ev.pointerType === 'touch' || !cameraSettled()) return;
      const hit = nearestNode(p.x, p.y, 8);
      setHovered(hit?.n.person ? hit : undefined);
      return;
    }
    const dx = p.x - op.x;
    const dy = p.y - op.y;
    if (!op.drag && Math.hypot(dx, dy) < 4) return;
    op.drag = true;
    const { sx, sy } = transform(op.start, size.current.width, size.current.height, props.carrying);
    travel({ x: op.start.x - dx / sx, y: op.start.y - dy / sy, zoom: op.start.zoom }, 0);
  }
  function up(ev: PointerEvent<HTMLCanvasElement>) {
    if (!press.current) return;
    const drag = press.current.drag;
    press.current = null;
    if (drag) return;
    const { x, y } = point(ev);
    const hit = nearestNode(x, y, ev.pointerType === 'touch' ? 22 : 13);
    if (hit) {
      props.onNode(hit.n);
      return;
    }
    let edge: NetEdge | undefined;
    let distance = 5;
    for (const line of lines.current) {
      const dx = line.ex - line.x,
        dy = line.ey - line.y;
      const t = Math.max(0, Math.min(1, ((x - line.x) * dx + (y - line.y) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(x - line.x - t * dx, y - line.y - t * dy);
      if (d < distance) {
        distance = d;
        edge = line.e;
      }
    }
    if (edge) props.onEdge(edge);
  }
  const hover = hovered && props.graph.nodes.get(hovered.n.id) === hovered.n ? hovered : undefined;
  return (
    <>
      <div className="network-drawing" onPointerLeave={() => setHovered(undefined)}>
        <canvas
          ref={canvas}
          aria-label="Layered community network"
          role="img"
          tabIndex={0}
          onPointerDown={(e) => {
            setHovered(undefined);
            const p = point(e);
            press.current = { ...p, start: { ...camera.current }, drag: false };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            press.current = null;
            setHovered(undefined);
          }}
          onKeyDown={(e) => {
            const c = camera.current;
            const step = 0.12 / c.zoom;
            if (e.key === '+' || e.key === '=') zoomBy(1.5);
            else if (e.key === '-') zoomBy(1 / 1.5);
            else if (e.key === 'Home') travel({ ...home });
            else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
              travel(
                {
                  ...c,
                  x: c.x + (e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0),
                  y: c.y + (e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0),
                },
                0,
              );
            else return;
            e.preventDefault();
          }}
        />
        {hover && (
          <div className="network-hover-mark" aria-hidden="true" style={{ left: hover.x, top: hover.y }}>
            <div
              className="network-hover-name"
              data-side={hover.x > size.current.width / 2 ? 'left' : 'right'}
              style={{ top: Math.max(28, Math.min(size.current.height - 28, hover.y)) - hover.y }}
            >
              <span>{hover.n.label}</span>
            </div>
          </div>
        )}
      </div>
      <div className="network-zoom">
        <button aria-label="Zoom out" onClick={() => zoomBy(1 / 1.65)}>
          −
        </button>
        <button onClick={() => travel(home)}>
          Return to overview
        </button>
        <button aria-label="Zoom in" onClick={() => zoomBy(1.65)}>
          +
        </button>
      </div>
    </>
  );
}
