import { useEffect, useLayoutEffect, useRef, type PointerEvent } from 'react';
import { type Layer, type NetEdge, type NetNode } from './arrangements';
import type { NetworkLayout } from './network-layout';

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
  inspected?: NetEdge;
  resetKey: number;
  paused: boolean;
  onNode: (node: NetNode) => void;
  onEdge: (edge: NetEdge) => void;
};
function transform(camera: Camera, width: number, height: number) {
  const sx = width * 0.46 * camera.zoom,
    sy = height * 0.43 * camera.zoom;
  return { sx, sy, ox: width * 0.5 - camera.x * sx, oy: height * 0.5 - camera.y * sy };
}

export function NetworkCanvas(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<Camera>({ ...home });
  const size = useRef({ width: 0, height: 0 });
  const current = useRef(props);
  current.current = props;
  const task = useRef(0);
  const hits = useRef<{ n: NetNode; x: number; y: number }[]>([]);
  const lines = useRef<{ e: NetEdge; x: number; y: number; ex: number; ey: number }[]>([]);
  const press = useRef<{ x: number; y: number; start: Camera; drag: boolean } | null>(null);
  function draw() {
    const el = canvas.current,
      { width, height } = size.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx || !width || !height) return;
    const { graph, active, selected, inspected } = current.current;
    const view = camera.current,
      t = transform(view, width, height);
    ctx.setTransform(el.width / width, 0, 0, el.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const selectedNode = graph.nodes.get(selected);
    const connected = new Set<string>();
    for (const e of graph.incident.get(selected) ?? [])
      if (active.includes(e.layer)) {
        connected.add(e.from.id);
        connected.add(e.to.id);
      }
    const allowedAnchors = new Set<string>();
    const visibleEdges = graph.edges.filter((e) => active.includes(e.layer));
    const drawnLines = lines.current;
    drawnLines.length = 0;
    const detail = view.zoom > 2 || graph.personCount < 100;
    for (const e of visibleEdges) {
      const focus = selected === e.from.id || selected === e.to.id || inspected === e;
      if (!e.to.person) allowedAnchors.add(e.to.id);
      const x = t.ox + e.from.x * t.sx,
        y = t.oy + e.from.y * t.sy,
        ex = t.ox + e.to.x * t.sx,
        ey = t.oy + e.to.y * t.sy;
      if (Math.max(x, ex) < 0 || Math.min(x, ex) > width || Math.max(y, ey) < 0 || Math.min(y, ey) > height)
        continue;
      ctx.globalAlpha = focus ? 0.99 : selectedNode ? 0.18 : detail ? 0.54 : 0.39;
      ctx.strokeStyle = inks[e.layer];
      ctx.lineWidth = focus ? 2.2 : detail ? 1.1 : 0.75;
      if (e.layer === 'Past spouses') ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      if (e.layer === 'Past spouses') ctx.setLineDash([]);
      if (focus || detail) drawnLines.push({ e, x, y, ex, ey });
    }
    const points = hits.current;
    points.length = 0;
    const labels: { node: NetNode; x: number; y: number; rank: number }[] = [];
    const small = graph.personCount <= 90;
    ctx.globalAlpha = 1;
    let personMarks = 0;
    for (const n of graph.nodes.values()) {
      if (!n.person && !allowedAnchors.has(n.id)) continue;
      const x = t.ox + n.x * t.sx,
        y = t.oy + n.y * t.sy;
      if (x < 0 || x > width || y < 0 || y > height) continue;
      const isSelected = n.id === selected;
      const adjacent = connected.has(n.id);
      const highlighted = isSelected || adjacent || n === inspected?.from || n === inspected?.to;
      const r = isSelected
        ? 6
        : highlighted
          ? 4.3
          : n.person
            ? Math.min(4.8, (small ? 3.8 : 1.7) * Math.sqrt(view.zoom))
            : 4;
      const colour = graph.colourIndex.get(n.id) ?? -1;
      ctx.globalAlpha = selectedNode && !highlighted ? 0.42 : 1;
      ctx.fillStyle = isSelected
        ? '#ffdf95'
        : n.person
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
        ctx.arc(x, y, 19, 0, Math.PI * 2);
        ctx.strokeStyle = '#edc87578';
        ctx.stroke();
      }
      points.push({ n, x, y });
      if (highlighted || detail || small)
        labels.push({ node: n, x, y, rank: isSelected ? 0 : highlighted ? 1 : n.person ? 3 : 2 });
    }
    ctx.globalAlpha = 1;
    const placed: { left: number; right: number; top: number }[] = [];
    for (const { node, x, y, rank } of labels.sort((a, b) => a.rank - b.rank)) {
      if (placed.length > 52) break;
      ctx.font = (rank === 0 ? '600 ' : '') + (rank < 2 ? '13' : '11') + 'px system-ui';
      const w = ctx.measureText(node.label).width;
      const left = Math.max(3, Math.min(width - w - 5, x + 9));
      const top = Math.max(3, Math.min(height - 18, y - 15));
      if (
        placed.some(
          (other) => Math.abs(other.top - top) < 15 && other.left < left + w + 6 && other.right > left - 6,
        )
      )
        continue;
      placed.push({ left, right: left + w, top });
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0d241f';
      ctx.strokeText(node.label, left, top + 11);
      ctx.fillStyle = rank === 0 ? '#fff0b7' : rank === 1 ? '#e7f3dc' : '#b6c9bb';
      ctx.fillText(node.label, left, top + 11);
    }
    el.dataset.personCount = String(personMarks);
    el.dataset.zoom = view.zoom.toFixed(3);
  }
  function travel(to: Camera, delay = 0, duration = 650) {
    cancelAnimationFrame(task.current);
    const from = { ...camera.current };
    if (current.current.paused || matchMedia('(prefers-reduced-motion: reduce)').matches || !duration) {
      camera.current = to;
      draw();
      return;
    }
    const start = performance.now() + delay;
    function step(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / duration)),
        k = t * t * (3 - 2 * t);
      camera.current = {
        x: from.x + (to.x - from.x) * k,
        y: from.y + (to.y - from.y) * k,
        zoom: from.zoom + (to.zoom - from.zoom) * k,
      };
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
    const box = canvas.current!.getBoundingClientRect();
    const dx = clientX === undefined ? 0 : (clientX - box.left - width / 2) / (width * 0.46);
    const dy = clientY === undefined ? 0 : (clientY - box.top - height / 2) / (height * 0.43);
    travel(
      zoom === 1
        ? { ...home }
        : {
            x: start.x + dx * (1 / start.zoom - 1 / zoom),
            y: start.y + dy * (1 / start.zoom - 1 / zoom),
            zoom,
          },
      0,
      0,
    );
  }
  useLayoutEffect(() => {
    const el = canvas.current!;
    function resize() {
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
  }, [props.graph, props.active, props.inspected, props.selected]);
  useLayoutEffect(() => {
    const node = props.graph.nodes.get(props.selected);
    if (node) {
      travel(
        { x: node.x, y: node.y, zoom: Math.min(32, Math.max(2.4, Math.sqrt(props.graph.personCount) * 0.3)) },
        280,
        700,
      );
    } else travel({ ...home });
    return () => cancelAnimationFrame(task.current);
  }, [props.graph, props.selected, props.resetKey]);
  useEffect(() => {
    if (props.paused) cancelAnimationFrame(task.current);
  }, [props.paused]);
  function point(ev: PointerEvent<HTMLCanvasElement>) {
    const rect = ev.currentTarget.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }
  function up(ev: PointerEvent<HTMLCanvasElement>) {
    if (!press.current) return;
    const drag = press.current.drag;
    press.current = null;
    if (drag) return;
    const { x, y } = point(ev);
    let hit: NetNode | undefined,
      distance = 13;
    for (const h of hits.current) {
      const d = Math.hypot(x - h.x, y - h.y);
      if (d < distance) {
        distance = d;
        hit = h.n;
      }
    }
    if (hit) {
      props.onNode(hit);
      return;
    }
    let edge: NetEdge | undefined;
    distance = 5;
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
  return (
    <>
      <canvas
        ref={canvas}
        aria-label="Layered community network"
        role="img"
        tabIndex={0}
        onPointerDown={(e) => {
          const p = point(e);
          press.current = { ...p, start: { ...camera.current }, drag: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const op = press.current;
          if (!op) return;
          const p = point(e),
            dx = p.x - op.x,
            dy = p.y - op.y;
          if (!op.drag && Math.hypot(dx, dy) < 4) return;
          op.drag = true;
          const { sx, sy } = transform(op.start, size.current.width, size.current.height);
          travel({ x: op.start.x - dx / sx, y: op.start.y - dy / sy, zoom: op.start.zoom }, 0, 0);
        }}
        onPointerUp={up}
        onPointerCancel={() => {
          press.current = null;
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
              0,
            );
          else return;
          e.preventDefault();
        }}
      />
      <div className="network-zoom">
        <button aria-label="Zoom out" onClick={() => zoomBy(1 / 1.65)}>
          −
        </button>
        <button aria-label="Fit network" onClick={() => travel({ ...home })}>
          Fit
        </button>
        <button aria-label="Zoom in" onClick={() => zoomBy(1.65)}>
          +
        </button>
      </div>
    </>
  );
}
