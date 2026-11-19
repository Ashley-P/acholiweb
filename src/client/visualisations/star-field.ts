import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  PerspectiveCamera,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Spherical,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import type { StarLayout } from './star-layout';

export type CameraPose = number[];
type Pick = (person: string, group: string) => void;
type Annotation = { index: number; name: string };
const vector = new Vector3();
const ease = (t: number) => t * t * (3 - 2 * t);

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(128, 128);
  const noise = new ImprovedNoise();
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const dx = (x - 63.5) / 64,
        dy = (y - 63.5) / 64;
      const envelope = Math.pow(Math.max(0, 1 - dx * dx - dy * dy), 2.7);
      const warp = noise.noise(dx * 3, dy * 3, 4);
      const texture =
        noise.noise(dx * 4 + warp, dy * 7 - warp, 0.61) * 0.53 +
        noise.noise(dx * 12 + warp, dy * 18, 1.7) * 0.26 +
        noise.noise(dx * 28, dy * 32, 3.1) * 0.09;
      const i = (y * 128 + x) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = 255;
      image.data[i + 3] = Math.min(255, Math.max(0, 0.45 + texture) * envelope * 380);
    }
  ctx.putImageData(image, 0, 0);
  return new CanvasTexture(canvas);
}

// A single draw call for the person layer. The soft corona belongs to each point.
const vertexShader = `
attribute float emphasis;
attribute float carried;
varying vec3 tint; varying float strength; varying float highlight;
uniform float size;
void main(){
  vec4 p = modelViewMatrix * vec4(position,1.0);
  tint=color; strength=emphasis; highlight=carried;
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(size*(0.8+0.2*emphasis+0.38*carried)/max(0.09,-p.z),4.,72.);
}`;
const fragmentShader = `
varying vec3 tint; varying float strength; varying float highlight;
void main(){
  float r=length(gl_PointCoord*2.-1.);
  if(r>=1.)discard;
  float core=exp(-58.*r*r);
  float halo=exp(-5.*r*r)*(1.-r);
  vec3 light=tint*(0.82*halo+core)+vec3(1.,0.95,0.83)*core*0.8;
  vec3 cyan=vec3(0.16,0.84,1.)*(1.2*halo+1.7*core);
  gl_FragColor=vec4(mix(light*strength,cyan,highlight),1.-smoothstep(0.,1.,r));
  #include <colorspace_fragment>
}`;

export class StarField {
  readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(44, 1, 0.002, 45);
  private readonly controls: OrbitControls;
  private readonly labels = new CSS2DRenderer();
  private readonly annotations = new Group();
  private readonly clouds = new Group();
  private readonly dust = glowTexture();
  private readonly geometry = new BufferGeometry();
  private readonly material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    vertexColors: true,
    uniforms: { size: { value: 20 } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  private readonly points = new Points(this.geometry, this.material);
  private readonly line = new LineSegments(
    new BufferGeometry(),
    new LineBasicMaterial({
      color: '#e9ce9a',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  private readonly ray = new Raycaster();
  private readonly observer: ResizeObserver;
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private frame = 0;
  private previousTime = 0;
  private layout?: StarLayout;
  private transition?: { from: Float32Array; start: number; anchor: number };
  private flight?: { from: CameraPose; to: CameraPose; start: number };
  private paused = true;
  private dragging = false;
  private isHome = true;
  private group = '';
  private selected = '';
  private disposed = false;
  private press = new Vector2();
  constructor(
    private host: HTMLElement,
    private pick: Pick,
    private onPose: (pose: CameraPose) => void,
    private unavailable: () => void,
  ) {
    const renderer = (this.renderer = new WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
      premultipliedAlpha: false,
    }));
    renderer.setClearColor(0x050b18, 0);
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-label', 'Community galaxy, 3D person points');
    canvas.setAttribute('role', 'img');
    canvas.tabIndex = 0;
    host.append(canvas, this.labels.domElement);
    this.labels.domElement.className = 'star-label-layer';
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.minDistance = 0.04;
    this.controls.maxDistance = 8;
    this.controls.autoRotateSpeed = 0.36;
    this.controls.enableDamping = false;
    this.controls.zoomSpeed = 0.68;
    this.controls.addEventListener('start', this.start);
    this.controls.addEventListener('change', this.invalidate);
    this.controls.addEventListener('end', this.end);
    this.scene.add(this.points, this.line, this.annotations, this.clouds);
    canvas.addEventListener('pointerdown', this.pointerDown);
    canvas.addEventListener('pointerup', this.pointerUp);
    canvas.addEventListener('keydown', this.key);
    canvas.addEventListener('webglcontextlost', this.lost);
    document.addEventListener('visibilitychange', this.visibility);
    this.reduced.addEventListener('change', this.invalidate);
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(host);
    this.resize();
  }
  private homeDistance() {
    return Math.max(2.82, 4.45 / Math.max(this.camera.aspect, 0.3));
  }
  private resize = () => {
    const { width, height } = this.host.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio, 1.5, 1920 / width);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.labels.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.material.uniforms.size.value = Math.max(12, Math.min(28, height * 0.032)) * dpr;
    if (this.isHome && !this.flight) this.home(false);
    this.invalidate();
  };
  pose() {
    return [...this.camera.position.toArray(), ...this.controls.target.toArray()];
  }
  private apply(pose: CameraPose) {
    this.camera.position.fromArray(pose);
    this.controls.target.fromArray(pose, 3);
    this.camera.lookAt(this.controls.target);
  }
  restore(pose: CameraPose) {
    if (pose.length !== 6 || !pose.every(Number.isFinite)) return;
    this.isHome = false;
    this.flight = undefined;
    this.apply(pose);
    this.invalidate();
  }
  private fly(target: Vector3, distance: number, animate: boolean) {
    const dir = this.camera.position.clone().sub(this.controls.target);
    if (dir.length() < 0.01) dir.set(0, -0.3, 1);
    const pos = dir.normalize().multiplyScalar(distance).add(target);
    const to = [...pos.toArray(), ...target.toArray()];
    this.onPose(to);
    this.flight = undefined;
    if (animate && !this.paused && !this.reduced.matches)
      this.flight = { from: this.pose(), to, start: performance.now() };
    else this.apply(to);
    this.invalidate();
  }
  home(animate = true) {
    this.isHome = true;
    const d = this.homeDistance();
    const to = [0, -d * 0.25, d * 0.968, 0, 0, 0];
    this.flight = undefined;
    if (animate && !this.paused && !this.reduced.matches)
      this.flight = { from: this.pose(), to, start: performance.now() };
    else this.apply(to);
    this.invalidate();
  }
  focus(group: string, person: string, animate: boolean) {
    if (!this.layout) return;
    this.isHome = false;
    const i = this.layout.index.get(person);
    const cluster = this.layout.clusters.get(group);
    if (i !== undefined) this.fly(new Vector3().fromArray(this.layout.positions, i * 3), 0.34, animate);
    else if (cluster)
      this.fly(
        cluster.centre,
        Math.max(0.23, (cluster.radius * 2.9) / Math.min(1, this.camera.aspect)),
        animate,
      );
    else {
      this.home(animate);
      this.onPose(this.flight?.to ?? this.pose());
    }
  }
  setPaused(paused: boolean) {
    this.paused = paused;
    this.invalidate();
  }
  setLayout(layout: StarLayout, anchor: string, animate: boolean) {
    animate = animate && !this.paused && !this.reduced.matches;
    const previous = this.layout;
    if (previous === layout) return;
    const from = this.geometry.getAttribute('position');
    const stable =
      previous &&
      from &&
      previous.stars.length === layout.stars.length &&
      previous.stars.every((star, i) => star.person.id === layout.stars[i].person.id);
    this.transition = undefined;
    const anchorIndex = layout.index.get(anchor) ?? -1;
    if (anchorIndex >= 0 && this.flight) {
      this.apply(this.flight.to);
      this.flight = undefined;
    }
    const positions = stable && animate ? new Float32Array(from.array) : layout.positions.slice();
    if (stable && animate)
      this.transition = { from: positions.slice(), start: performance.now(), anchor: anchorIndex };
    else if (previous && from && anchorIndex >= 0 && previous.index.has(anchor)) {
      this.shiftCamera(
        vector
          .fromArray(layout.positions, anchorIndex * 3)
          .sub(new Vector3().fromBufferAttribute(from, previous.index.get(anchor)!)),
      );
      this.onPose(this.pose());
    }
    this.layout = layout;
    // Release the old GPU buffers before replacing their attributes on the same geometry.
    this.geometry.dispose();
    this.geometry.setAttribute('position', new BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new BufferAttribute(layout.colours, 3));
    this.geometry.setAttribute(
      'emphasis',
      new Float32BufferAttribute(new Float32Array(layout.stars.length).fill(1), 1),
    );
    this.points.frustumCulled = false;
    this.geometry.boundingSphere = null;
    this.renderer.domElement.dataset.personCount = String(layout.stars.length);
    this.clearClouds();
    // A translucent envelope traces the distribution of groups. Only the point layer is pickable.
    const groups = [...layout.clusters.values()];
    const stride = Math.max(1, Math.ceil(groups.length / 84));
    for (let i = 0; i < groups.length; i += stride) {
      const group = groups[i];
      const material = new SpriteMaterial({
        map: this.dust,
        color: group.colour,
        transparent: true,
        opacity: groups.length > 30 ? 0.34 : 0.28,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      const cloud = new Sprite(material);
      cloud.position.copy(group.centre);
      const diameter = MathUtils.clamp(0.33 + Math.sqrt(group.members.length) * 0.028, 0.4, 1.6);
      material.rotation = Math.atan2(group.centre.y, group.centre.x) + 0.72;
      cloud.scale.set(diameter, diameter * 0.54, 1);
      this.clouds.add(cloud);
    }
    this.invalidate();
  }
  private clearClouds() {
    for (const cloud of this.clouds.children) (cloud as Sprite).material.dispose();
    this.clouds.clear();
  }
  decorate(group: string, person: string, neighbours: Annotation[]) {
    if (!this.layout) return;
    this.group = group;
    this.selected = person;
    const layout = this.layout;
    const emphasis = this.geometry.getAttribute('emphasis');
    const selectedIndex = layout.index.get(person);
    const linked = new Set(neighbours.map((n) => n.index));
    layout.stars.forEach((star, i) =>
      emphasis.setX(
        i,
        star.person.id === person || linked.has(i)
          ? 2.4
          : (group && !star.groups.includes(group)) || person
            ? 0.19
            : 1,
      ),
    );
    emphasis.needsUpdate = true;
    this.annotations.clear();
    this.labels.domElement.replaceChildren();
    const add = (
      pos: Vector3,
      name: string,
      personId: string,
      groupId: string,
      focused: boolean,
      index?: number,
    ) => {
      const label = document.createElement('button');
      label.className = 'star-tag' + (focused ? ' is-focused' : '');
      label.textContent = name;
      label.onclick = () => this.pick(personId, groupId);
      const marker = new CSS2DObject(label);
      marker.center.set(0, 1);
      marker.position.copy(pos);
      marker.userData.index = index;
      this.annotations.add(marker);
    };
    if (selectedIndex !== undefined) {
      for (const mark of [
        { index: selectedIndex, name: layout.stars[selectedIndex].person.displayName },
        ...neighbours.slice(0, 5),
      ])
        add(
          new Vector3().fromArray(layout.positions, mark.index * 3),
          mark.name,
          layout.stars[mark.index].person.id,
          '',
          mark.index === selectedIndex,
          mark.index,
        );
    } else if (group) {
      for (const id of layout.clusters.get(group)?.members.slice(0, 6) ?? []) {
        const i = layout.index.get(id)!;
        add(
          new Vector3().fromArray(layout.positions, i * 3),
          layout.stars[i].person.displayName,
          id,
          '',
          false,
          i,
        );
      }
    } else {
      const groups = [...layout.clusters.values()];
      for (let i = 0; i < Math.min(4, groups.length); i++) {
        const cluster = groups[Math.floor(((i + 0.32) * groups.length) / Math.min(4, groups.length))];
        const name = cluster.label.replace(/^Family links · /, '').replace(/ \([^)]+\)$/, '');
        add(cluster.centre, name + ' · ' + cluster.members.length, '', cluster.id, false);
      }
    }
    this.line.geometry.dispose();
    this.line.geometry = new BufferGeometry();
    const edges: number[] = [];
    if (selectedIndex !== undefined) for (const n of neighbours) edges.push(selectedIndex, n.index);
    this.line.userData.indices = edges;
    this.line.geometry.setAttribute('position', new Float32BufferAttribute(edges.length * 3, 3));
    this.line.frustumCulled = false;
    this.updateMarks();
    this.invalidate();
  }
  setHighlight(ids?: ReadonlySet<string>) {
    if (!this.layout) return;
    this.geometry.setAttribute('carried', new Float32BufferAttribute(
      this.layout.stars.map((star) => Number(ids?.has(star.person.id) ?? false)), 1,
    ));
    this.invalidate();
  }
  private updateMarks() {
    const positions = this.geometry.getAttribute('position');
    for (const annotation of this.annotations.children)
      if (annotation.userData.index !== undefined)
        annotation.position.fromBufferAttribute(positions, annotation.userData.index);
    const lines = this.line.geometry.getAttribute('position');
    if (!lines) return;
    (this.line.userData.indices as number[]).forEach((i, j) =>
      lines.setXYZ(j, positions.getX(i), positions.getY(i), positions.getZ(i)),
    );
    lines.needsUpdate = true;
  }
  private shiftCamera(delta: Vector3) {
    this.camera.position.add(delta);
    this.controls.target.add(delta);
  }
  nudge(action: 'left' | 'right' | 'in' | 'out') {
    this.isHome = false;
    this.flight = undefined;
    const angle = new Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
    if (action === 'left' || action === 'right') angle.theta += action === 'left' ? -0.17 : 0.17;
    else
      angle.radius = MathUtils.clamp(
        angle.radius * (action === 'in' ? 0.7 : 1.43),
        this.controls.minDistance,
        this.controls.maxDistance,
      );
    this.camera.position.setFromSpherical(angle).add(this.controls.target);
    this.controls.update(0);
    this.onPose(this.pose());
    this.invalidate();
  }
  private key = (e: KeyboardEvent) => {
    const actions: Record<string, 'left' | 'right' | 'in' | 'out'> = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      '+': 'in',
      '=': 'in',
      '-': 'out',
    };
    if (actions[e.key]) {
      e.preventDefault();
      this.nudge(actions[e.key]);
    }
  };
  private start = () => {
    this.dragging = true;
    this.isHome = false;
    this.flight = undefined;
    this.invalidate();
  };
  private end = () => {
    this.dragging = false;
    this.onPose(this.pose());
    this.invalidate();
  };
  private pointerDown = (event: PointerEvent) => this.press.set(event.clientX, event.clientY);
  private pointerUp = (event: PointerEvent) => {
    if (
      event.button !== 0 ||
      !this.layout ||
      this.press.distanceTo(new Vector2(event.clientX, event.clientY)) > 5
    )
      return;
    const box = this.host.getBoundingClientRect();
    const cursor = new Vector2(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    const distance = this.camera.position.distanceTo(this.controls.target);
    this.ray.params.Points!.threshold =
      (distance * Math.tan((this.camera.fov * Math.PI) / 360) * 18) / box.height;
    this.ray.setFromCamera(cursor, this.camera);
    const hits = this.ray.intersectObject(this.points);
    // Prefer the closest projected mark, avoiding a foreground halo stealing a neighbour's click.
    const hit = hits.sort((a, b) => (a.distanceToRay ?? 0) - (b.distanceToRay ?? 0))[0];
    if (hit?.index === undefined) return;
    const star = this.layout.stars[hit.index];
    if (
      !this.group &&
      !this.selected &&
      distance > 0.75 &&
      star.groups.length === 1 &&
      this.layout.clusters.get(star.groups[0])!.members.length > 1
    )
      this.pick('', star.groups[0]);
    else this.pick(star.person.id, '');
  };
  private lost = (event: Event) => {
    event.preventDefault();
    this.unavailable();
  };
  private visibility = () => {
    this.previousTime = 0;
    this.invalidate();
  };
  private invalidate = () => {
    if (!this.disposed && !this.frame && !document.hidden) this.frame = requestAnimationFrame(this.draw);
  };
  private draw = (now: number) => {
    this.frame = 0;
    if (this.disposed || document.hidden) return;
    const dt = Math.min(0.08, Math.max(0, (now - (this.previousTime || now)) / 1000));
    this.previousTime = now;
    if (this.transition && this.layout) {
      const { from, start, anchor } = this.transition;
      const t = this.paused || this.reduced.matches ? 1 : Math.min(1, (now - start) / 850);
      const positions = this.geometry.getAttribute('position') as BufferAttribute;
      const anchorBefore = anchor >= 0 ? new Vector3().fromBufferAttribute(positions, anchor) : null;
      const interpolated = positions.array;
      const progress = ease(Math.max(0, t));
      for (let i = 0; i < from.length; i++)
        interpolated[i] = MathUtils.lerp(from[i], this.layout.positions[i], progress);
      if (anchorBefore) this.shiftCamera(vector.fromBufferAttribute(positions, anchor).sub(anchorBefore));
      positions.needsUpdate = true;
      this.geometry.boundingSphere = null;
      this.updateMarks();
      if (t >= 1) {
        this.transition = undefined;
        this.onPose(this.pose());
      }
    }
    if (this.flight) {
      const { from, to, start } = this.flight;
      const t = this.paused || this.reduced.matches ? 1 : Math.min(1, (now - start) / 650);
      this.apply(from.map((v, i) => MathUtils.lerp(v, to[i], ease(Math.max(0, t)))));
      if (t >= 1) {
        this.flight = undefined;
        this.onPose(this.pose());
      }
    }
    this.controls.autoRotate =
      !this.paused && !this.reduced.matches && !this.dragging && !this.flight && !this.transition;
    this.controls.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);
    const accepted: DOMRect[] = [];
    for (const node of this.annotations.children) {
      const label = (node as CSS2DObject).element;
      const rect = label.getBoundingClientRect();
      if (!rect.width) continue;
      const overlap = accepted.some(
        (a) =>
          a.left < rect.right + 8 &&
          a.right + 8 > rect.left &&
          a.top < rect.bottom + 5 &&
          a.bottom + 5 > rect.top,
      );
      label.style.visibility = overlap ? 'hidden' : 'visible';
      if (!overlap) accepted.push(rect);
    }
    if (this.transition || this.flight || this.controls.autoRotate) this.invalidate();
  };
  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.controls.dispose();
    this.annotations.clear();
    this.geometry.dispose();
    this.material.dispose();
    this.clearClouds();
    this.dust.dispose();
    this.line.geometry.dispose();
    this.line.material.dispose();
    document.removeEventListener('visibilitychange', this.visibility);
    this.reduced.removeEventListener('change', this.invalidate);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.lost);
    canvas.removeEventListener('pointerdown', this.pointerDown);
    canvas.removeEventListener('pointerup', this.pointerUp);
    canvas.removeEventListener('keydown', this.key);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
    this.labels.domElement.remove();
  }
}
