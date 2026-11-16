import { useEffect, useRef, useState } from 'react';
import { createProgram } from './webgl';
import type { Star } from './arrangements';
import type { ViewProps } from './workspace';

const vertex = `
  attribute vec3 startPosition, endPosition, colour;
  attribute float emphasis;
  uniform vec2 angle, scale;
  uniform float morph, dotSize;
  varying vec3 tint;
  varying float focus;
  void main() {
    vec3 p = mix(startPosition, endPosition, morph);
    float x = cos(angle.x)*p.x + sin(angle.x)*p.z;
    float z = -sin(angle.x)*p.x + cos(angle.x)*p.z;
    float y = cos(angle.y)*p.y - sin(angle.y)*z;
    float depth = sin(angle.y)*p.y + cos(angle.y)*z;
    float w = 3.3 - depth;
    gl_Position = vec4(x * scale.x, y * scale.y, -depth * 0.4, w);
    gl_PointSize = clamp(dotSize*(1.0+0.38*emphasis)/w, 2.0, 72.0);
    tint = colour * (0.86 + depth*0.12);
    focus = emphasis;
  }`;
const fragment = `
  precision mediump float;
  varying vec3 tint;
  varying float focus;
  uniform float glow;
  void main() {
    float r = length(gl_PointCoord - vec2(0.5))*2.0;
    if (r>1.0) discard;
    float core = 1.0 - smoothstep(0.16,0.44,r);
    float halo = (1.0-r)*(1.0-r)*glow;
    float ring = focus>1.5 ? (1.0-smoothstep(0.04,0.14,abs(r-0.78))) : 0.0;
    gl_FragColor = vec4(mix(tint, vec3(1.0), core*0.36), max(core, max(halo,ring)));
  }`;

type Camera = [number, number, number];
const defaultCamera: Camera = [-0.07, -0.39, 1];
function readCamera(value?: string): Camera {
  const parts = value?.split(',').map(Number);
  return parts?.length === 3 && parts.every(Number.isFinite) ? [parts[0], parts[1], parts[2]] : defaultCamera;
}
interface Scene {
  stars: Star[];
  selected: string;
  group: string;
  size: number;
  glow: number;
  ambient: boolean;
  uniform: boolean;
  paused: boolean;
}

function galaxyRenderer(canvas: HTMLCanvasElement, camera: Camera) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error('WebGL unavailable');
  const program = createProgram(gl, vertex, fragment);
  gl.useProgram(program);
  const buffers = new Map<string, WebGLBuffer>();
  for (const [name, size] of [
    ['startPosition', 3],
    ['endPosition', 3],
    ['colour', 3],
    ['emphasis', 1],
  ] as const) {
    const buffer = gl.createBuffer();
    if (!buffer) throw new Error('Unable to allocate galaxy buffers.');
    buffers.set(name, buffer);
    const attr = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(attr, size, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(attr);
  }
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    angle: uniform('angle'),
    scale: uniform('scale'),
    morph: uniform('morph'),
    size: uniform('dotSize'),
    glow: uniform('glow'),
  };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  let state: Scene | undefined;
  let start = new Float32Array(),
    end = new Float32Array();
  let animation = 0,
    since = 0,
    lastFrame = 0,
    morph = 1;
  let scaleX = 1,
    scaleY = 1;
  const draw = (time: number) => {
    animation = 0;
    if (!state) return;
    if (state.ambient && !state.paused && lastFrame)
      camera[0] += Math.min(time - lastFrame, 40) * 0.000045;
    lastFrame = time;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio)),
      height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const t = state.paused ? 1 : Math.min(1, (time - since) / 740);
    morph = t * t * (3 - 2 * t);
    scaleY = 2.6 * camera[2];
    scaleX = (scaleY * height) / width;
    gl.uniform2f(u.angle, camera[0], camera[1]);
    gl.uniform2f(u.scale, scaleX, scaleY);
    gl.uniform1f(u.morph, morph);
    gl.uniform1f(u.glow, state.glow);
    const baseSize = state.stars.length > 250 ? 25 : 46;
    gl.uniform1f(u.size, baseSize * ratio * state.size);
    gl.drawArrays(gl.POINTS, 0, state.stars.length);
    if (morph < 1 || (state.ambient && !state.paused)) requestDraw();
  };
  function requestDraw() {
    if (!animation) animation = requestAnimationFrame(draw);
  }
  function upload(name: string, values: Float32Array) {
    gl!.bindBuffer(gl!.ARRAY_BUFFER, buffers.get(name)!);
    gl!.bufferData(gl!.ARRAY_BUFFER, values, gl!.DYNAMIC_DRAW);
  }
  const resize = new ResizeObserver(requestDraw);
  resize.observe(canvas);
  return {
    update(next: Scene) {
      if (next.stars !== state?.stars) {
        const previous = new Map(state?.stars.map((s, i) => [s.person.id, i]) ?? []);
        const oldStart = start,
          oldEnd = end;
        start = new Float32Array(next.stars.length * 3);
        end = new Float32Array(start.length);
        next.stars.forEach((star, i) => {
          const old = previous.get(star.person.id);
          // Wind the category arrangement into four arms. Only registry people produce light.
          const radius = Math.hypot(star.x, star.y);
          const angle = Math.atan2(star.y, star.x);
          const armStep = Math.PI / 2,
            twist = radius * 2.9;
          const arm = Math.round((angle - twist) / armStep) * armStep + twist;
          const spiral = arm + (angle - arm) * 0.4;
          const position = [Math.cos(spiral) * radius * 1.72, Math.sin(spiral) * radius * 0.86, star.z * 0.8];
          position.forEach((value, j) => {
            end[i * 3 + j] = value;
            start[i * 3 + j] =
              old === undefined ? value : oldStart[old * 3 + j] * (1 - morph) + oldEnd[old * 3 + j] * morph;
          });
        });
        since = previous.size ? performance.now() : -1000;
        upload('startPosition', start);
        upload('endPosition', end);
      }
      const colour = new Float32Array(next.stars.length * 3),
        emphasis = new Float32Array(next.stars.length);
      next.stars.forEach((s, i) => {
        const hex = Number.parseInt((next.uniform ? '#91d9eb' : s.colour).slice(1), 16);
        const highlight = next.group && s.groups.includes(next.group);
        const factor = next.group && !highlight ? 0.34 : 1;
        colour.set(
          [((hex >> 16) / 255) * factor, (((hex >> 8) & 255) / 255) * factor, ((hex & 255) / 255) * factor],
          i * 3,
        );
        emphasis[i] = s.person.id === next.selected ? 2 : highlight ? 1 : 0;
      });
      upload('colour', colour);
      upload('emphasis', emphasis);
      state = next;
      requestDraw();
    },
    setCamera(value: Camera) {
      camera = [...value];
      requestDraw();
    },
    camera: () => [...camera] as Camera,
    pick(x: number, y: number) {
      let closest: Star | undefined,
        distance = 13;
      const [yaw, pitch] = camera;
      state?.stars.forEach((star, i) => {
        const pos = (j: number) => end[3 * i + j] * morph + start[3 * i + j] * (1 - morph);
        const x1 = Math.cos(yaw) * pos(0) + Math.sin(yaw) * pos(2),
          z1 = -Math.sin(yaw) * pos(0) + Math.cos(yaw) * pos(2);
        const y1 = Math.cos(pitch) * pos(1) - Math.sin(pitch) * z1,
          depth = Math.sin(pitch) * pos(1) + Math.cos(pitch) * z1;
        const screenX = ((1 + (x1 * scaleX) / (3.3 - depth)) * canvas.clientWidth) / 2;
        const screenY = ((1 - (y1 * scaleY) / (3.3 - depth)) * canvas.clientHeight) / 2;
        const d = Math.hypot(screenX - x, screenY - y);
        if (d < distance) {
          closest = star;
          distance = d;
        }
      });
      return closest?.person.id;
    },
    dispose() {
      cancelAnimationFrame(animation);
      resize.disconnect();
      for (const buffer of buffers.values()) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export function Galaxy({ stars, group, props }: { stars: Star[]; group: string; props: ViewProps }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<ReturnType<typeof galaxyRenderer> | null>(null);
  const [failed, setFailed] = useState(false);
  const { settings, setting, selectedId, selectPerson, paused, resetKey } = props;
  const cameraValue = settings.camera;
  const drag = useRef<{ x: number; y: number; camera: Camera } | undefined>(undefined);
  useEffect(() => {
    const target = canvas.current!;
    const lost = () => setFailed(true);
    target.addEventListener('webglcontextlost', lost);
    try {
      engine.current = galaxyRenderer(target, readCamera(cameraValue));
    } catch {
      setFailed(true);
    }
    return () => {
      target.removeEventListener('webglcontextlost', lost);
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);
  useEffect(() => {
    engine.current?.setCamera(readCamera(cameraValue));
  }, [cameraValue, resetKey]);
  useEffect(() => {
    engine.current?.update({
      stars,
      group,
      selected: selectedId,
      size: Number(settings.size || 1),
      glow: Number(settings.glow ?? 0.75),
      ambient: settings.ambient === 'on',
      uniform: settings.colour === 'uniform',
      paused,
    });
  }, [stars, group, selectedId, settings.size, settings.glow, settings.ambient, settings.colour, paused]);
  function nudge(yaw: number, pitch: number, zoom = 1) {
    const c = engine.current?.camera() ?? defaultCamera;
    setting(
      'camera',
      [c[0] + yaw, Math.max(-1.4, Math.min(1.4, c[1] + pitch)), Math.max(0.45, Math.min(3, c[2] * zoom))].join(
        ',',
      ),
    );
  }
  if (failed)
    return (
      <section className="net-fallback">
        <h3>3D rendering is unavailable</h3>
        <p>This galaxy needs a working WebGL context.</p>
        <button onClick={() => props.go('Community network')}>Open Community network</button>
      </section>
    );
  return (
    <>
      <div className="net-galaxy-field">
        <canvas
          ref={canvas}
          aria-label="Community galaxy, 3D person points"
          tabIndex={0}
          onKeyDown={(e) => {
            const moves: Record<string, [number, number, number?]> = {
              ArrowLeft: [-0.18, 0],
              ArrowRight: [0.18, 0],
              ArrowUp: [0, 0.18],
              ArrowDown: [0, -0.18],
              '+': [0, 0, 1.2],
              '-': [0, 0, 0.83],
            };
            if (moves[e.key]) {
              e.preventDefault();
              nudge(...moves[e.key]);
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, camera: engine.current?.camera() ?? defaultCamera };
          }}
          onPointerMove={(e) => {
            const p = drag.current;
            if (p)
              engine.current?.setCamera([
                p.camera[0] + (e.clientX - p.x) * 0.008,
                Math.max(-1.4, Math.min(1.4, p.camera[1] + (e.clientY - p.y) * 0.008)),
                p.camera[2],
              ]);
          }}
          onPointerCancel={() => {
            drag.current = undefined;
          }}
          onPointerUp={(e) => {
            const p = drag.current;
            drag.current = undefined;
            if (!p || !engine.current) return;
            if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5) {
              const rect = e.currentTarget.getBoundingClientRect();
              const id = engine.current.pick(e.clientX - rect.left, e.clientY - rect.top);
              if (id) selectPerson(id);
            } else setting('camera', engine.current.camera().join(','));
          }}
        />
      </div>
      <div className="net-camera">
        <span>Orbit camera</span>
        <button aria-label="Orbit left" onClick={() => nudge(-0.24, 0)}>
          ←
        </button>
        <button aria-label="Orbit right" onClick={() => nudge(0.24, 0)}>
          →
        </button>
        <button aria-label="Zoom out" onClick={() => nudge(0, 0, 0.83)}>
          −
        </button>
        <button aria-label="Zoom in" onClick={() => nudge(0, 0, 1.2)}>
          +
        </button>
      </div>
    </>
  );
}
