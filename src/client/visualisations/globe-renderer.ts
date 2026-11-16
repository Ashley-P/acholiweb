import { landPaths, type Pair, type Place, type PlaceGroup } from './geography-model';
import { createProgram } from './webgl';

const rad = Math.PI / 180;
type Vec = [number, number, number];
export type Camera = [number, number];
export const startingCamera: Camera = [26, 14];
function point(lon: number, lat: number): Vec {
  return [
    Math.cos(lat * rad) * Math.sin(lon * rad),
    Math.sin(lat * rad),
    Math.cos(lat * rad) * Math.cos(lon * rad),
  ];
}

const vertex = `
attribute vec3 position;
uniform vec2 angle, scale;
uniform float size;
varying vec3 world, normal;
void main(){
  world=position;
  float c=cos(angle.x),s=sin(angle.x),t=cos(angle.y),u=sin(angle.y);
  vec3 p=vec3(c*position.x-s*position.z,position.y,s*position.x+c*position.z);
  normal=vec3(p.x,t*p.y-u*p.z,u*p.y+t*p.z);
  gl_Position=vec4(normal.xy*scale,-normal.z*0.65,1.);
  gl_PointSize=size;
}`;
const fragment = `
precision mediump float;
varying vec3 world, normal;
uniform sampler2D atlas;
uniform vec4 ink;
uniform int mode;
void main(){
 if(mode==0){
   vec3 n=normalize(world);
   vec2 uv=vec2(0.5+atan(n.x,n.z)/6.2831853,0.5-asin(clamp(n.y,-1.,1.))/3.14159265);
   vec3 base=texture2D(atlas,uv).rgb;
   float light=0.64+0.36*max(dot(normalize(normal),normalize(vec3(-0.4,0.5,0.85))),0.);
   float rim=pow(1.-max(normalize(normal).z,0.),4.);
   gl_FragColor=vec4(base*light+vec3(.05,.14,.17)*rim,1.);
 }else{
   if(mode==2 && distance(gl_PointCoord,vec2(.5))>.5) discard;
   gl_FragColor=ink;
 }
}`;

function sphereMesh() {
  const vertices: number[] = [];
  for (let lat = -90; lat < 90; lat += 5) {
    for (let lon = -180; lon < 180; lon += 5) {
      const a = point(lon, lat),
        b = point(lon + 5, lat),
        c = point(lon, lat + 5),
        d = point(lon + 5, lat + 5);
      vertices.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
  }
  return vertices;
}
function arcLines(pairs: Pair[]) {
  const lines: number[] = [];
  for (const { from, to } of pairs) {
    if (from.label === to.label) continue;
    const a = point(from.lon, from.lat),
      b = point(to.lon, to.lat);
    const theta = Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          a.reduce((sum, v, i) => sum + v * b[i], 0),
        ),
      ),
    );
    if (theta < 0.00001) continue;
    const steps = Math.max(8, Math.ceil(theta * 25));
    let last = a;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps,
        radius = 1.004 + Math.min(0.18, theta * 0.08) * Math.sin(t * Math.PI);
      const w1 = Math.sin((1 - t) * theta) / Math.sin(theta),
        w2 = Math.sin(t * theta) / Math.sin(theta);
      const next = a.map((v, k) => radius * (w1 * v + w2 * b[k])) as Vec;
      lines.push(...last, ...next);
      last = next;
    }
  }
  return lines;
}
function worldTexture() {
  const map = document.createElement('canvas');
  map.width = 2048;
  map.height = 1024;
  const ctx = map.getContext('2d')!;
  ctx.fillStyle = '#102e45';
  ctx.fillRect(0, 0, map.width, map.height);
  ctx.scale(map.width / 360, map.height / 180);
  ctx.translate(180, 90);
  ctx.lineWidth = 0.12;
  ctx.strokeStyle = '#60888a';
  ctx.fillStyle = '#34776d';
  for (const { path } of landPaths) {
    const shape = new Path2D(path);
    ctx.fill(shape, 'evenodd');
    ctx.stroke(shape);
  }
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(157,204,208,.23)';
  for (let i = -180; i <= 180; i += 30) {
    ctx.moveTo(i, -90);
    ctx.lineTo(i, 90);
  }
  for (let i = -60; i <= 60; i += 30) {
    ctx.moveTo(-180, i);
    ctx.lineTo(180, i);
  }
  ctx.stroke();
  return map;
}

export function createGlobe(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
  if (!gl) throw new Error('WebGL unavailable');
  const program = createProgram(gl, vertex, fragment);
  gl.useProgram(program);
  const loc = (key: string) => gl.getUniformLocation(program, key);
  const angle = loc('angle'),
    scale = loc('scale'),
    size = loc('size'),
    mode = loc('mode'),
    ink = loc('ink');
  const position = gl.getAttribLocation(program, 'position');
  const sphere = gl.createBuffer(),
    arcs = gl.createBuffer(),
    selectedArc = gl.createBuffer(),
    dots = gl.createBuffer(),
    texture = gl.createTexture();
  function fill(buffer: WebGLBuffer | null, vertices: number[]) {
    gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(vertices), gl!.STATIC_DRAW);
    return vertices.length / 3;
  }
  const meshCount = fill(sphere, sphereMesh());
  let arcCount = 0,
    selectedCount = 0,
    groups: PlaceGroup[] = [];
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, worldTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.enableVertexAttribArray(position);
  const bind = (buffer: WebGLBuffer | null) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 0, 0);
  };
  function draw(camera: Camera, markerScale: number, opacity: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)),
      h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl!.viewport(0, 0, w, h);
    gl!.clearColor(0.035, 0.092, 0.133, 1);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    const diameter = Math.min(w, h) * 0.83;
    gl!.uniform2f(scale, diameter / w, diameter / h);
    gl!.uniform2f(angle, camera[0] * rad, camera[1] * rad);
    bind(sphere);
    gl!.uniform1i(mode, 0);
    gl!.drawArrays(gl!.TRIANGLES, 0, meshCount);
    bind(arcs);
    gl!.uniform1i(mode, 1);
    gl!.uniform4f(ink, 0.98, 0.7, 0.37, selectedCount ? opacity * 0.25 : opacity);
    gl!.depthMask(false);
    gl!.drawArrays(gl!.LINES, 0, arcCount);
    if (selectedCount) {
      bind(selectedArc);
      gl!.uniform4f(ink, 0.62, 1, 0.82, 1);
      gl!.drawArrays(gl!.LINES, 0, selectedCount);
    }
    gl!.depthMask(true);
    bind(dots);
    gl!.uniform1i(mode, 2);
    gl!.uniform4f(ink, 0.81, 0.99, 0.89, 1);
    groups.forEach((g, i) => {
      gl!.uniform1f(size, dpr * markerScale * Math.min(14, 4 + Math.log2(g.ids.length + 1) * 1.2));
      gl!.drawArrays(gl!.POINTS, i, 1);
    });
  }
  function hit(x: number, y: number, camera: Camera, markerScale: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      r = Math.min(w, h) * 0.415;
    const lon = camera[0] * rad,
      lat = camera[1] * rad;
    let closest: Place | undefined,
      min = Infinity;
    for (const { place, ids } of groups) {
      const [a, b, c] = point(place.lon, place.lat),
        z = Math.sin(lon) * a + Math.cos(lon) * c;
      if (Math.sin(lat) * b + Math.cos(lat) * z <= 0) continue;
      const px = w / 2 + r * (Math.cos(lon) * a - Math.sin(lon) * c);
      const py = h / 2 - r * (Math.cos(lat) * b - Math.sin(lat) * z);
      const d = Math.hypot(px - x, py - y);
      if (d < min && d < Math.max(9, (markerScale * (6 + Math.log2(ids.length + 1) * 1.6)) / 2)) {
        min = d;
        closest = place;
      }
    }
    return closest;
  }
  return {
    draw,
    hit,
    setData(places: PlaceGroup[], pairs: Pair[], selection: string | undefined) {
      groups = places;
      arcCount = fill(arcs, arcLines(pairs));
      selectedCount = fill(
        selectedArc,
        arcLines(pairs.filter((p) => p.from.label + '|' + p.to.label === selection)),
      );
      fill(
        dots,
        places.flatMap(({ place }) => point(place.lon, place.lat).map((v) => v * 1.012)),
      );
    },
    dispose() {
      for (const buffer of [sphere, arcs, selectedArc, dots]) gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}
