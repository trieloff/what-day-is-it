// The same dial, risen out of the page. Outside, it is a bowl on a table; inside,
// the rings are a wall around you and you stand where the Sun is. Works on a
// screen, and in WebXR as VR or as an object in your room.

import * as T from '../../vendor/three.js';
import { state, set, day, listen, cancelTrip } from '../store.js';
import {
  RINGS, ensure, eachSegment, layout, momentAt, beads,
} from '../rings.js';
import { RULERS } from '../data/week.js';
import { feastsBetween } from '../cal/index.js';
import { weekday, jdnToJulian, julianToJdn } from '../cal/math.js';
import {
  earthLonFast, PLANETS, planetPosition, moonPosition, precession, angleDiff, siderealTime,
} from '../astro.js';
import {
  C, METAL, ENAMEL, EDGE, PLANET_COLOR, PLANET_METAL, inkOn, mix,
} from '../palette.js';
import {
  ORBITS, MOON_ORBIT, RING_IN, orbit as orbitOf, shrink, easeSpread, spread, bell, parity,
} from './dial.js';
import { drawCoin } from './coin.js';
import { el, $, reduced } from '../ui.js';
import { createConsole } from './console.js';

const RAD = Math.PI / 180;
const FONT = 'Ysabeau, "Gill Sans", sans-serif';
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/** Longitude and radius on the ecliptic to scene coordinates; +y is the north ecliptic pole. */
const place = (lon, r, y = 0, v = new T.Vector3()) => v.set(Math.cos(lon * RAD) * r, y, -Math.sin(lon * RAD) * r);

/**
 * Cross-section of the rings. s runs 0 … 1 from innermost to outermost.
 * form 0 = flat disc, 1 = bowl, 2 = the wall one stands inside (metres).
 */
const FORMS = [
  (s) => [lerp(RING_IN, 1, s), 0],
  (s) => [lerp(RING_IN + 0.03, 1, s ** 0.88), 0.44 * s ** 1.3],
  (s) => [1.62 + 0.62 * s, 0.62 + 2.02 * s],
];
function profile(s, form) {
  const i = Math.min(1, Math.floor(form));
  const t = form - i;
  const a = FORMS[i](s);
  const b = FORMS[i + 1](s);
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}
const orbitScale = (form) => (form <= 1 ? 1 : lerp(1, 3.1, form - 1));
const orbitHeight = (form) => (form <= 1 ? 0 : lerp(0, 1.02, form - 1));

const rgb = (hex) => { const c = new T.Color(hex); return [c.r * 255, c.g * 255, c.b * 255]; };
const RGB = new Map();
const colorOf = (hex) => { if (!RGB.has(hex)) RGB.set(hex, rgb(hex)); return RGB.get(hex); };

/** A growing strip of quads whose corners and colours are rewritten in place. */
class Quads {
  constructor(max, { uv = false, map = null, side = T.DoubleSide, order = 0 } = {}) {
    this.max = max;
    this.pos = new Float32Array(max * 12);
    this.col = new Uint8Array(max * 12);
    this.uv = uv ? new Float32Array(max * 8) : null;
    const index = new Uint32Array(max * 6);
    for (let i = 0; i < max; i += 1) index.set([0, 1, 2, 2, 1, 3].map((k) => i * 4 + k), i * 6);
    this.geo = new T.BufferGeometry();
    this.geo.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
    this.geo.setAttribute('color', new T.BufferAttribute(this.col, 3, true).setUsage(T.DynamicDrawUsage));
    if (uv) this.geo.setAttribute('uv', new T.BufferAttribute(this.uv, 2).setUsage(T.DynamicDrawUsage));
    this.geo.setIndex(new T.BufferAttribute(index, 1));
    this.mat = new T.MeshBasicMaterial({ vertexColors: true, side, map, transparent: !!map, depthWrite: !map });
    if (map) { this.mat.polygonOffset = true; this.mat.polygonOffsetFactor = -2; this.mat.polygonOffsetUnits = -2; }
    this.mesh = new T.Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.n = 0;
  }
  reset() { this.n = 0; }
  push(a, b, c, d, color, uv, colorB = color) {
    if (this.n >= this.max) return;
    const i = this.n * 12;
    this.pos[i] = a.x; this.pos[i + 1] = a.y; this.pos[i + 2] = a.z;
    this.pos[i + 3] = b.x; this.pos[i + 4] = b.y; this.pos[i + 5] = b.z;
    this.pos[i + 6] = c.x; this.pos[i + 7] = c.y; this.pos[i + 8] = c.z;
    this.pos[i + 9] = d.x; this.pos[i + 10] = d.y; this.pos[i + 11] = d.z;
    for (let k = 0; k < 4; k += 1) this.col.set(k % 2 ? colorB : color, i + k * 3);
    if (uv) this.uv.set(uv, this.n * 8);
    this.n += 1;
  }
  flush() {
    this.geo.setDrawRange(0, this.n * 6);
    for (const k of ['position', 'color', 'uv']) {
      const at = this.geo.attributes[k];
      if (!at) continue;
      at.clearUpdateRanges();
      at.addUpdateRange(0, this.n * 4 * at.itemSize);
      at.needsUpdate = true;
    }
  }
}

/** One texture that holds every word drawn on the rings, filled as words turn up. */
class Words {
  constructor(size = 2048, row = 40) {
    this.size = size;
    this.row = row;
    this.canvas = document.createElement('canvas');
    this.canvas.width = size;
    this.canvas.height = size;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new T.CanvasTexture(this.canvas);
    this.texture.colorSpace = T.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.clear();
  }
  clear() {
    this.cells = new Map();
    this.wiped = true;
    this.x = 4;
    this.y = 0;
    this.ctx.clearRect(0, 0, this.size, this.size);
  }
  get(text) {
    let c = this.cells.get(text);
    if (c) return c;
    const { ctx, row, size } = this;
    ctx.font = `650 ${row * 0.72}px ${FONT}`;
    const w = Math.ceil(ctx.measureText(text).width) + 10;
    if (this.x + w > size) { this.x = 4; this.y += row; }
    if (this.y + row > size) this.clear();
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, this.x + 5, this.y + row * 0.72);
    c = { u0: this.x / size, u1: (this.x + w) / size, v0: 1 - (this.y + row) / size, v1: 1 - this.y / size, aspect: w / row };
    this.x += w;
    this.cells.set(text, c);
    this.texture.needsUpdate = true;
    return c;
  }
}

function skyDome() {
  const geo = new T.SphereGeometry(80, 32, 20);
  const col = new Float32Array(geo.attributes.position.count * 3);
  const top = new T.Color(C.lapis);
  const low = new T.Color(C.night);
  const c = new T.Color();
  for (let i = 0; i < geo.attributes.position.count; i += 1) {
    c.copy(low).lerp(top, smooth(Math.min(1, Math.max(0, geo.attributes.position.getY(i) / 80 + 0.25))));
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  const m = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, depthWrite: false }));
  m.renderOrder = -10;
  return m;
}

async function starField() {
  const list = await (await fetch(new URL('../data/stars.json', import.meta.url))).json();
  const n = list.length / 4;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const v = new T.Vector3();
  const c = new T.Color();
  const gold = new T.Color(C.gold);
  const white = new T.Color('#f4f7fd');
  const blue = new T.Color('#bcd6ff');
  for (let i = 0; i < n; i += 1) {
    const [lon, lat, mag, bv] = list.slice(i * 4, i * 4 + 4);
    const b = (lat / 100) * RAD;
    place(lon / 100, 76 * Math.cos(b), 76 * Math.sin(b), v);
    pos.set([v.x, v.y, v.z], i * 3);
    if (bv > 3) c.copy(white).lerp(gold, Math.min(1, (bv - 3) / 9)); else c.copy(white).lerp(blue, Math.min(1, (3 - bv) / 5));
    col.set([c.r, c.g, c.b], i * 3);
    size[i] = Math.max(1.9, 14 * 10 ** (-0.145 * (mag / 10 + 1.4)));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.setAttribute('size', new T.BufferAttribute(size, 1));
  const mat = new T.ShaderMaterial({
    uniforms: { px: { value: 1 } },
    vertexShader: 'attribute float size; attribute vec3 color; varying vec3 c; varying float big; uniform float px; void main(){ c = color; big = clamp((size - 3.0) / 5.0, 0.0, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * px; }',
    fragmentShader: 'varying vec3 c; varying float big; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = mix(1.0 - smoothstep(0.5, 1.0, d), 1.0 - smoothstep(0.24, 0.42, d) + 0.35 * pow(max(0.0, 1.0 - d), 2.0), big); if (a < 0.02) discard; gl_FragColor = vec4(c, a); }',
    transparent: true, depthWrite: false,
  });
  const pts = new T.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = -9;
  return pts;
}

export async function createSpace(host, hooks) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.xr.enabled = true;
  host.append(renderer.domElement);
  await document.fonts.load(`650 34px Ysabeau`, 'ĀṣḥṛƏʿ').catch(() => {});

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 0.02, 200);
  const dome = skyDome();
  const stars = await starField();
  scene.add(dome, stars);
  scene.add(new T.AmbientLight('#8fa8ff', 0.55));

  /** Everything that belongs to the instrument; XR moves and scales this. */
  const world = new T.Group();
  scene.add(world);

  const ground = new Quads(RINGS.length * 60);
  ground.mat.polygonOffset = true; ground.mat.polygonOffsetFactor = 1; ground.mat.polygonOffsetUnits = 1;
  const bands = new Quads(9000, { order: 1 });
  const marks = new Quads(3600, { order: 2 });
  marks.mat.polygonOffset = true; marks.mat.polygonOffsetFactor = -1; marks.mat.polygonOffsetUnits = -1;
  const words = new Words();
  const FRONT = 0; // words are for readers on the inside; from behind they would be mirrored
  const text = new Quads(6000, { uv: true, map: words.texture, order: 3, side: FRONT });
  const tags = new Quads(6, { uv: true, map: words.texture, order: 5 });
  world.add(ground.mesh, bands.mesh, marks.mesh, text.mesh, tags.mesh);

  const coinCanvas = document.createElement('canvas');
  coinCanvas.width = 768;
  coinCanvas.height = 768;
  RINGS.forEach((ring, i) => drawCoin(coinCanvas.getContext('2d'), ring.id, (i % 6) * 128 + 64, Math.floor(i / 6) * 128 + 64, 54, { edge: C.night }));
  const coinTex = new T.CanvasTexture(coinCanvas);
  coinTex.colorSpace = T.SRGBColorSpace;
  coinTex.anisotropy = 8;
  const faces = new Quads(RINGS.length, { uv: true, map: coinTex, order: 4, side: FRONT });
  world.add(faces.mesh);

  // date plates on the wall, redrawn when the day changes
  const plateCanvas = document.createElement('canvas');
  plateCanvas.width = 1024;
  plateCanvas.height = RINGS.length * 56;
  const plateTex = new T.CanvasTexture(plateCanvas);
  plateTex.colorSpace = T.SRGBColorSpace;
  plateTex.anisotropy = 8;
  const plates = new Quads(RINGS.length * 8, { uv: true, map: plateTex, order: 4, side: FRONT });
  world.add(plates.mesh);

  // ------------------------------------------------------ solar system

  const system = new T.Group();
  world.add(system);
  const floor = new T.Mesh(new T.CircleGeometry(RING_IN - 0.008, 96), new T.MeshBasicMaterial({ color: C.night, side: T.DoubleSide, depthWrite: false }));
  floor.renderOrder = -5; // painted first, so that nothing dips under it
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.004;
  system.add(floor);
  // and one below it that only the stars notice
  const lid = new T.Mesh(floor.geometry, new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }));
  lid.rotation.x = -Math.PI / 2;
  lid.position.y = -0.055;
  lid.renderOrder = -4;
  system.add(lid);
  const lamp = new T.PointLight('#fff4d6', 5, 0, 0.6);
  system.add(lamp);
  const sun = new T.Mesh(new T.SphereGeometry(0.036, 32, 20), new T.MeshBasicMaterial({ color: C.gold }));
  const rays = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: C.gold, side: T.DoubleSide }));
  {
    const p = [];
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      const d = 0.105;
      p.push(Math.cos(a) * 0.066, 0, Math.sin(a) * 0.066, Math.cos(a - d) * 0.043, 0, Math.sin(a - d) * 0.043, Math.cos(a + d) * 0.043, 0, Math.sin(a + d) * 0.043);
    }
    rays.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3));
  }
  system.add(sun, rays);
  const halfTone = document.createElement('canvas');
  halfTone.width = 256;
  halfTone.height = 256;
  {
    const c = halfTone.getContext('2d');
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    [[0, 'rgba(255,214,120,.95)'], [0.16, 'rgba(242,182,50,.55)'], [0.4, 'rgba(150,120,110,.2)'], [1, 'rgba(36,72,156,0)']].forEach(([k, x]) => g.addColorStop(k, x));
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  }
  const glow = new T.Mesh(new T.PlaneGeometry(0.62, 0.62), new T.MeshBasicMaterial({ map: new T.CanvasTexture(halfTone), transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending }));
  glow.material.map.colorSpace = T.SRGBColorSpace;
  glow.renderOrder = -4;
  system.add(glow);

  const circle = (r, color, opacity) => {
    const p = [];
    for (let i = 0; i < 128; i += 1) p.push(Math.cos((i / 64) * Math.PI) * r, 0, Math.sin((i / 64) * Math.PI) * r);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3));
    return new T.LineLoop(g, new T.LineBasicMaterial({ color, transparent: true, opacity }));
  };
  const RADIUS = { mercury: 0.0085, venus: 0.0125, earth: 0.019, mars: 0.0105, jupiter: 0.02, saturn: 0.0165 };
  const bodies = {};
  for (const p of PLANETS) {
    const orbit = circle(ORBITS[p.id], C.soft, p.id === 'earth' ? 0.55 : 0.28);
    const ball = new T.Mesh(new T.SphereGeometry(RADIUS[p.id], 32, 20), new T.MeshLambertMaterial({ color: PLANET_COLOR[p.id] }));
    system.add(orbit, ball);
    bodies[p.id] = { ball, orbit };
  }
  {
    const pts = new T.Mesh(new T.CircleGeometry(1, 64), new T.MeshBasicMaterial({ color: '#cbbb84', side: T.DoubleSide, transparent: true, opacity: 0.85 }));
    pts.geometry = ringGeometry(RADIUS.saturn * 1.35, RADIUS.saturn * 2.2);
    pts.rotation.set(-Math.PI / 2 + 0.47, 0, 0);
    bodies.saturn.ball.add(pts);
  }
  {
    const img = new Image();
    const map = new T.CanvasTexture(img);
    map.colorSpace = T.SRGBColorSpace;
    img.onload = () => { map.needsUpdate = true; bodies.earth.ball.material.map = map; bodies.earth.ball.material.color.set('#ffffff'); bodies.earth.ball.material.needsUpdate = true; dirty = 3; };
    img.src = new URL('../../img/earth.png', import.meta.url).href;
  }
  // the Earth's axis leans towards 90° of ecliptic longitude: that is what makes a June
  const axis = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: C.text }));
  axis.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0.034, 0, 0, -0.034, 0]), 3));
  bodies.earth.ball.add(axis);
  const lean = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -23.44 * RAD);
  const turn = new T.Quaternion();
  const up = new T.Vector3(0, 1, 0);
  const moonOrbit = circle(MOON_ORBIT, C.silver, 0.6);
  const moon = new T.Mesh(new T.SphereGeometry(0.0082, 24, 16), new T.MeshLambertMaterial({ color: PLANET_COLOR.moon }));
  const halo = circle(1, C.text, 1);
  system.add(moonOrbit, moon, halo);

  function ringGeometry(a, b) {
    const p = [];
    const ix = [];
    for (let i = 0; i <= 64; i += 1) {
      const t = (i / 64) * Math.PI * 2;
      p.push(Math.cos(t) * a, Math.sin(t) * a, 0, Math.cos(t) * b, Math.sin(t) * b, 0);
      if (i < 64) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3));
    g.setIndex(ix);
    return g;
  }

  // ----------------------------------------------------- drawing the rings

  const gaze = new T.Vector3();
  let upright = true;
  let eyeLon = 0;
  let form = 0;
  let wantForm = 1;
  let hand = 0;
  let feasts = { key: '', list: [] };
  const va = new T.Vector3();
  const vb = new T.Vector3();
  const vc = new T.Vector3();
  const vd = new T.Vector3();
  const norm = (r) => (r - RING_IN) / (1 - RING_IN);

  /** The slant of one ring: its inner edge, the way across it, and the way off it. */
  function slope(s0, s1) {
    const [r0, h0] = profile(s0, form);
    const [r1, h1] = profile(s1, form);
    const tall = Math.hypot(r1 - r0, h1 - h0) || 1e-6;
    return { r0, h0, dr: r1 - r0, dh: h1 - h0, nx: (h0 - h1) / tall, ny: (r1 - r0) / tall, tall };
  }
  /** A point on a ring: fraction k across it, `lift` off it, at the angle of a given cosine and sine. */
  function on(f, k, lift, cos, sin, v) {
    const r = f.r0 + f.dr * k + f.nx * lift;
    return v.set(cos * r, f.h0 + f.dh * k + f.ny * lift, -sin * r);
  }
  /** A strip across fractions k0 … k1 of a ring, from angle a to b. */
  function band(q, f, k0, k1, a, b, color, lift = 0, step = 4) {
    const n = Math.max(1, Math.ceil((b - a) / step));
    let c0 = Math.cos(a * RAD);
    let s0 = Math.sin(a * RAD);
    for (let i = 1; i <= n; i += 1) {
      const t = lerp(a, b, i / n) * RAD;
      const c1 = Math.cos(t);
      const s1 = Math.sin(t);
      q.push(on(f, k0, lift, c0, s0, va), on(f, k0, lift, c1, s1, vb), on(f, k1, lift, c0, s0, vc), on(f, k1, lift, c1, s1, vd), color);
      c0 = c1;
      s0 = s1;
    }
  }
  /** A line that swells towards the hand; the angles are degrees from it. */
  function swell(q, f, mid, thin, wide, from, to, color, lift) {
    let a = from;
    let half = (thin + (wide - thin) * bell(a)) / 2;
    let c0 = Math.cos((hand + a) * RAD);
    let s0 = Math.sin((hand + a) * RAD);
    while (a < to - 1e-6) {
      const d = Math.abs(a);
      const b = Math.min(to, a + (d < 42 ? 2.6 : 5));
      const next = (thin + (wide - thin) * bell(b)) / 2;
      const c1 = Math.cos((hand + b) * RAD);
      const s1 = Math.sin((hand + b) * RAD);
      q.push(on(f, mid - half, lift, c0, s0, va), on(f, mid - next, lift, c1, s1, vb), on(f, mid + half, lift, c0, s0, vc), on(f, mid + next, lift, c1, s1, vd), color);
      a = b;
      half = next;
      c0 = c1;
      s0 = s1;
    }
  }
  /** A bead: a lozenge `size` metres high on the instrument, centred on fraction k. */
  function bead(q, f, k, size, lon, color, lift) {
    const dk = size / 2 / f.tall;
    const da = size / 2 / (f.r0 + f.dr * k);
    const p = (kk, a, v) => on(f, kk, lift, Math.cos(a), Math.sin(a), v);
    q.push(p(k, lon * RAD - da, va), p(k - dk, lon * RAD, vb), p(k + dk, lon * RAD, vc), p(k, lon * RAD + da, vd), color);
  }
  /** Curved text centred on an angle; reads clockwise, top away from the Sun. */
  function write(q, cell, f, k0, k1, mid, color, lift = 0.002, room = Infinity, columns = 5) {
    const over = upright && Math.cos((mid - eyeLon) * RAD) > 0.12; // on the near side, turn the words round
    const foot = over ? k1 : k0;
    const head = over ? k0 : k1;
    const wide = (f.tall * (k1 - k0) * cell.aspect) / (f.r0 + (f.dr * (k0 + k1)) / 2) / RAD;
    if (wide > room) return false;
    const sense = over ? -1 : 1;
    for (let i = 0; i < columns; i += 1) {
      const a = (mid + sense * (wide / 2 - (wide * i) / columns)) * RAD;
      const b = (mid + sense * (wide / 2 - (wide * (i + 1)) / columns)) * RAD;
      const u0 = lerp(cell.u0, cell.u1, i / columns);
      const u1 = lerp(cell.u0, cell.u1, (i + 1) / columns);
      const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
      q.push(on(f, foot, lift, ca, sa, va), on(f, foot, lift, cb, sb, vb), on(f, head, lift, ca, sa, vc), on(f, head, lift, cb, sb, vd), color, [u0, cell.v0, u1, cell.v0, u0, cell.v1, u1, cell.v1]);
    }
    return true;
  }

  /** The plate behind the rings is lighter where the hand is. */
  const STOPS = [[0, '#1d45a0'], [36, '#163684'], [108, C.deep], [180, '#0e2256']];
  const shade = Array.from({ length: 61 }, (_, i) => {
    const d = Math.abs(i * 6 - 180);
    const n = STOPS.findIndex(([at]) => at >= d) || 1;
    const [[a, x], [b, y]] = [STOPS[n - 1], STOPS[n]];
    return mix(x, y, (d - a) / (b - a));
  });
  function plate(f, bright) {
    for (let i = 0; i < 60; i += 1) {
      const [a, b] = [(hand + i * 6 - 180) * RAD, (hand + i * 6 - 174) * RAD];
      const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
      const [x, y] = bright ? [mix(shade[i], C.line, 0.6), mix(shade[i + 1], C.line, 0.6)] : [shade[i], shade[i + 1]];
      ground.push(on(f, 0, 0, ca, sa, va), on(f, 0, 0, cb, sb, vb), on(f, 1, 0, ca, sa, vc), on(f, 1, 0, cb, sb, vd), colorOf(x), undefined, colorOf(y));
    }
  }
  /** Retired calendars are drawn in a tired metal. */
  const tired = (hex, life, by = 0.4) => (life > 0.95 ? hex : mix(hex, C.deep, (Math.round((1 - life) * 4) / 4) * by));

  function closed(ring, f, jd, lift) {
    const lit = METAL[ring.follows];
    const thin = 0.24;
    const wide = thin + 0.58 * ring.life;
    const slit = Math.min(0.5, 0.11 / ring.r1);
    eachSegment(ring, jd, hand, (s, a, b) => {
      const from = a + slit;
      const to = b - slit;
      if (to <= from) return;
      const color = colorOf(tired(lit[Math.abs(parity(ring, s)) % 2], ring.life));
      if (s.stub && s.end - s.start < 10) { swell(bands, f, 0.5, thin * 0.6, wide * 0.4, from, to, colorOf(tired(lit[0], ring.life)), lift * 0.4); return; }
      if (s.leap && ring.life > 0.5) { // a repeated month is a doubled line
        const k = Math.max(thin, wide * bell((from + to) / 2)) * 0.32;
        swell(bands, f, 0.5 - k, thin * 0.5, wide * 0.36, from, to, color, lift * 0.4);
        swell(bands, f, 0.5 + k, thin * 0.5, wide * 0.36, from, to, color, lift * 0.4);
      } else swell(bands, f, 0.5, thin, wide, from, to, color, lift * 0.4);
      if (s.first && a > -179) band(marks, f, 0.02, 0.98, hand + a - 0.12 / ring.r1, hand + a + 0.12 / ring.r1, colorOf(C.text), lift * 0.8);
    });
  }

  function opened(ring, f, jd, near, lift) {
    const lit = METAL[ring.follows];
    const worn = (c) => (near ? tired(c, ring.life, 0.26) : c);
    const [e0, e1] = EDGE[ring.follows].map((c) => colorOf(worn(c)));
    const [dark, less] = ENAMEL[ring.follows];
    const seam = 0.1 / ring.r1;
    const coarse = near ? 6 : 4;
    eachSegment(ring, jd, hand, (s, a, b, now) => {
      const tone = Math.abs(parity(ring, s)) % 2;
      const metal = worn(lit[ring.follows === 'both' ? tone : 0]);
      const face = now ? worn(lit[tone]) : s.leap ? mix(metal, C.night, 0.66) : tone ? less : dark;
      const thinOne = s.stub && s.end - s.start < 10;
      band(bands, f, 0.02, 0.98, hand + a, hand + b, colorOf(thinOne ? dark : face), lift * 0.3, coarse);
      if (thinOne) band(bands, f, 0.38, 0.62, hand + a + seam, hand + b - seam, colorOf(metal), lift * 0.5, coarse);
      if (a > -179) {
        const w = s.first ? 0.17 / ring.r1 : seam / 2;
        band(marks, f, 0, 1, hand + a - w, hand + a + w, colorOf(s.first ? C.text : metal), lift * 0.8);
      }
      const pad = near ? 0.13 : 0.17;
      let mid = hand + (a + b) / 2;
      let room = b - a - 0.8;
      if (now) { // leave the middle to the coin on the hand, or to the date plate
        const clear = near ? plateHalf(ring) : (f.tall * 0.62) / ring.r1 / RAD;
        const side = b > -a ? b : a;
        room = Math.abs(side) - clear - 0.4;
        mid = hand + (side + Math.sign(side) * clear) / 2;
      }
      if (room <= 0.5) return;
      const ink = colorOf(now ? inkOn(face) : s.leap ? C.text : metal);
      if (!write(text, words.get(s.name), f, pad, 1 - pad, mid, ink, lift, room)) write(text, words.get(s.short), f, pad, 1 - pad, mid, ink, lift, room, 2);
    });
    if (!near) band(bands, f, -0.015, 0.035, 0, 360, e0, lift * 0.55, coarse);
    band(bands, f, 0.965, 1.015, 0, 360, e1, lift * 0.55, coarse);
  }

  const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpius', 'Sagittarius', 'Capricornus', 'Aquarius', 'Pisces'];
  function drawRings(jd) {
    const all = [ground, bands, marks, text, faces];
    all.forEach((q) => q.reset());
    words.wiped = false;
    const rush = state.playing && state.speed > 1000;
    const budget = performance.now() + (rush ? 4 : 30);
    const near = form > 1.5; // inside, every ring is close enough to read
    const lift = near ? 0.012 : 0.004; // more than the plate's facets can bulge
    const white = colorOf(C.text);
    const strung = beads(state.body, Math.floor(jd + 0.5));
    let pending = false;
    let below = RING_IN;
    for (const ring of RINGS) {
      const thick = ring.r1 - ring.r0;
      plate(slope(norm(below), norm(ring.r1)), state.hover?.ring === ring);
      below = ring.r1;
      const f = slope(norm(ring.r0), norm(ring.r1));
      if (!ring.on || thick < 0.0022) continue;
      const skip = ring.heavy && rush && state.speed > 3000;
      const ready = !skip && ensure(ring, jd, ring.heavy ? budget : Infinity);
      if (!ready && !skip) pending = true;
      if (!ready) { swell(bands, f, 0.5, 0.2, 0.25 + 0.5 * ring.life, -179.4, 179.4, colorOf(METAL[ring.follows][1]), lift * 0.4); continue; }
      const open = near || thick > 0.03;
      if (open) opened(ring, f, jd, near, lift); else closed(ring, f, jd, lift);
      if (strung) {
        const size = open ? (near ? 0.021 : 0.0125) : Math.min(0.0125, f.tall * 0.72);
        const color = colorOf(PLANET_METAL[state.body]);
        const rim = colorOf(C.night);
        for (const lon of strung(ring.id)) {
          bead(marks, f, open ? 0.97 : 0.5, size * 1.6, lon, rim, lift * 1.2);
          bead(marks, f, open ? 0.97 : 0.5, size, lon, color, lift * 1.4);
        }
      }
      if (open && !near) write(faces, coinCell(ring.i), f, 0.05, 0.95, hand, [255, 255, 255], lift * 2.4, Infinity, 1);
    }
    // red-letter days on the open ring
    const focus = RINGS.find((r) => r.id === state.focus);
    if (focus?.on && focus.segs.length && !(state.playing && state.speed > 400)) {
      const key = `${focus.id}/${Math.floor(jd / 6)}`;
      if (feasts.key !== key) feasts = { key, list: feastsBetween(focus.cal, Math.floor(jd - 176), Math.ceil(jd + 176)).filter((f) => f.rank < 3) };
      const f = slope(norm(focus.r0), norm(focus.r1));
      for (const x of feasts.list) {
        const lon = earthLonFast(x.day);
        const size = (near ? 0.03 : 0.019) * (x.rank === 1 ? 1.25 : 1);
        bead(marks, f, 1, size * 1.5, lon, colorOf(C.night), lift * 1.5);
        bead(marks, f, 1, size, lon, colorOf(C.vermilion), lift * 1.7);
      }
    }
    // the rim, with a stroke for every five degrees
    const rim = slope(1, 1.06);
    band(bands, rim, 0, 0.09, 0, 360, colorOf(C.soft), lift * 0.4);
    for (let i = 0; i < 72; i += 1) band(marks, rim, 0.09, i % 6 ? 0.2 : 0.36, i * 5 - 0.07, i * 5 + 0.07, colorOf(C.soft), lift * 0.4);
    // the hand
    const w = near ? 0.13 : 0.3;
    for (let i = 0; i < 30; i += 1) band(marks, slope(i / 30, (i + 1) / 30), 0, 1, hand - w, hand + w, white, lift * (near ? 1.1 : 2));
    // the four turning points, on the rim
    const names = near ? slope(1.008, 1.048) : slope(1.028, 1.088);
    for (const [label, q] of [['September equinox', 0], ['December solstice', 90], ['March equinox', 180], ['June solstice', 270]]) {
      if (near || Math.cos((q - eyeLon) * RAD) < -0.25) write(text, words.get(label), names, 0, 1, q, colorOf(C.soft), lift, 60, 7); // from outside, only what stands opposite
    }
    if (state.body === 'sirius' || (state.focus === 'egyptian' && state.show.has('egyptian'))) {
      const { y } = jdnToJulian(Math.floor(jd + 0.5));
      const lon = earthLonFast(julianToJdn(y, 7, 19) - 0.3);
      bead(marks, rim, 0.5, near ? 0.05 : 0.034, lon, colorOf(C.gold), lift);
      write(text, words.get('Sirius returns'), names, 0, 1, lon + (near ? 6 : 11), colorOf(C.gold), lift, 60, 7);
    }
    // the star signs round the planets' disc, sliding with precession
    if (form < 1.02) {
      const shift = 23.85 + precession(jd);
      const flat = { r0: RING_IN - 0.044, h0: 0, dr: 0.036, dh: 0, nx: 0, ny: 1, tall: 0.036 };
      const ink = colorOf(state.body === 'stars' ? C.gold : '#8fa4dc');
      SIGNS.forEach((name, i) => {
        band(marks, flat, 0, 1, shift + i * 30 - 0.18, shift + i * 30 + 0.18, ink, 0.001);
        write(text, words.get(name), flat, 0, 1, shift + i * 30 + 15, ink, 0.001, 29, 6);
      });
    }
    all.forEach((q) => q.flush());
    return pending || words.wiped;
  }

  /** The coins, all of them on one sheet. */
  const coinCell = (i) => {
    const [x, y] = [i % 6, Math.floor(i / 6)];
    return { u0: x / 6, u1: (x + 1) / 6, v0: 1 - (y + 1) / 6, v1: 1 - y / 6, aspect: 1 };
  };

  let plateDay = null;
  let plateAt = 0;
  const LINE = 56;
  const plateWide = RINGS.map(() => 560);
  const plateTall = (ring) => Math.min((norm(ring.r1) - norm(ring.r0)) / 2, 0.021);
  /** Half the angle a date plate takes up on its ring. */
  const plateHalf = (ring) => {
    const half = plateTall(ring);
    const mid = (norm(ring.r0) + norm(ring.r1)) / 2;
    const f = slope(mid - half, mid + half);
    return (f.tall * plateWide[ring.i]) / LINE / 2 / (f.r0 + f.dr / 2) / RAD + 0.7;
  };
  function drawPlates(now) {
    plates.reset();
    if (form < 1.5) { plates.flush(); return; }
    const jdn = day();
    if (plateDay !== jdn && (!state.playing || now - plateAt > 160)) {
      plateDay = jdn;
      plateAt = now;
      const c = plateCanvas.getContext('2d');
      c.clearRect(0, 0, 1024, plateCanvas.height);
      RINGS.forEach((ring, i) => {
        const y = i * LINE;
        const s = ring.cal.show(jdn);
        const label = s.brief || s.main;
        const [name, date] = [`500 30px ${FONT}`, `700 35px ${FONT}`];
        c.font = name;
        const wn = c.measureText(ring.cal.name).width;
        c.font = date;
        const wd = c.measureText(label).width;
        const w = Math.min(1016, wn + wd + 108);
        const x = 512 - w / 2;
        plateWide[i] = w;
        c.fillStyle = 'rgba(11,28,73,.96)';
        c.beginPath();
        c.roundRect(x, y + 2, w, LINE - 4, 26);
        c.fill();
        drawCoin(c, ring.id, x + 28, y + LINE / 2, 21);
        c.fillStyle = C.text;
        c.font = date;
        c.fillText(label, x + 62, y + 40);
        c.fillStyle = C.soft;
        c.font = name;
        c.fillText(ring.cal.name, x + 80 + wd, y + 39);
      });
      plateTex.needsUpdate = true;
    }
    RINGS.forEach((ring, i) => {
      if (!ring.on || ring.r1 - ring.r0 < 0.004) return;
      const n = RINGS.length;
      const cell = { u0: 0, u1: 1, v0: 1 - (i + 1) / n, v1: 1 - i / n, aspect: 1024 / LINE };
      const mid = (norm(ring.r0) + norm(ring.r1)) / 2;
      const half = plateTall(ring);
      write(plates, cell, slope(mid - half, mid + half), 0, 1, hand, [255, 255, 255], 0.022, Infinity, 8);
    });
    plates.flush();
  }

  /** The planets' names, turned towards whoever is looking. */
  const right = new T.Vector3();
  const above = new T.Vector3();
  const spot = new T.Vector3();
  const back = new T.Quaternion();
  function drawTags(eye) {
    tags.reset();
    const k = orbitScale(form);
    back.setFromRotationMatrix(world.matrixWorld).invert();
    right.setFromMatrixColumn(eye.matrixWorld, 0).normalize().applyQuaternion(back);
    above.setFromMatrixColumn(eye.matrixWorld, 1).normalize().applyQuaternion(back);
    const ruler = RULERS[weekday(day())];
    const tall = form > 1.5 ? 0.055 : 0.052;
    const strong = (p) => p.id === ruler || p.id === state.body;
    const named = PLANETS.filter((p) => p.id !== 'earth' && !(spread.k > 0.5 && (p.id === 'mercury' || p.id === 'venus')));
    named.sort((a, b) => strong(b) - strong(a));
    // where things are on the page, so to speak: across and up
    const taken = PLANETS.map((p) => {
      const at = spot.copy(bodies[p.id].ball.position).multiplyScalar(k);
      const r = p.id === 'earth' ? MOON_ORBIT * k * 0.8 : RADIUS[p.id] * k;
      return { x: at.dot(right), y: at.dot(above), w: r, h: r };
    });
    taken.push({ x: sun.position.y * k * right.y, y: sun.position.y * k * above.y, w: 0.05 * k, h: 0.05 * k });
    for (const p of named) {
      const cell = words.get(p.name);
      const half = (tall * cell.aspect) / 2;
      const self = taken[PLANETS.indexOf(p)];
      const off = self.h + tall * 0.55;
      const tries = [[0, off], [0, -off], [half + self.w, 0], [-half - self.w, 0]];
      if (self.y < 0) tries.unshift(tries.splice(1, 1)[0]); // on the near side the name goes below
      const place2 = tries.find(([x, y]) => taken.every((t) => Math.abs(t.x - self.x - x) > t.w + half * 0.94 || Math.abs(t.y - self.y - y) > t.h + tall * 0.36));
      if (!place2) continue;
      taken.push({ x: self.x + place2[0], y: self.y + place2[1], w: half, h: tall / 2 });
      spot.copy(bodies[p.id].ball.position).multiplyScalar(k).addScaledVector(right, place2[0]).addScaledVector(above, place2[1]);
      spot.y += orbitHeight(form);
      va.copy(spot).addScaledVector(right, -half).addScaledVector(above, -tall / 2);
      vb.copy(spot).addScaledVector(right, half).addScaledVector(above, -tall / 2);
      vc.copy(spot).addScaledVector(right, -half).addScaledVector(above, tall / 2);
      vd.copy(spot).addScaledVector(right, half).addScaledVector(above, tall / 2);
      tags.push(va, vb, vc, vd, colorOf(strong(p) ? C.text : '#a3b5e4'), [cell.u0, cell.v0, cell.u1, cell.v0, cell.u0, cell.v1, cell.u1, cell.v1]);
    }
    tags.flush();
  }

  function drawSystem(jd) {
    const k = orbitScale(form);
    system.scale.setScalar(k);
    system.position.y = orbitHeight(form);
    const inside = smooth(Math.max(0, Math.min(1, form - 1)));
    floor.visible = inside < 0.05;
    lid.visible = floor.visible;
    // inside, the Sun is what one stands on
    sun.position.y = lerp(0, -orbitHeight(2) / 3.1 + 0.004, inside);
    rays.position.y = sun.position.y + 0.001;
    const z = shrink(0.17);
    sun.scale.set(lerp(z, 2.1, inside), lerp(z, 0.04, inside), lerp(z, 2.1, inside));
    rays.scale.setScalar(lerp(z, 2.1, inside));
    glow.position.y = sun.position.y;
    glow.scale.setScalar(lerp(shrink(0.4), 1.5, inside));
    lamp.position.y = 0.01;
    const ruler = RULERS[weekday(Math.floor(jd + 0.5))];
    let ringed = null;
    for (const p of PLANETS) {
      const pos = p.id === 'earth' ? { lon: hand, lat: 0 } : planetPosition(p, jd);
      const { ball, orbit } = bodies[p.id];
      const far = orbitOf(p.id);
      place(pos.lon, far, Math.sin(pos.lat * RAD) * far, ball.position);
      orbit.scale.setScalar(far / ORBITS[p.id]);
      ball.scale.setScalar(p.id === 'jupiter' || p.id === 'saturn' || p.id === 'mars' ? 1 : shrink(0.36));
      const chosen = state.body === p.id || (p.id === 'earth' && state.body === 'sun');
      orbit.material.color.set(chosen ? PLANET_METAL[state.body] : C.soft);
      orbit.material.opacity = chosen ? 1 : p.id === 'earth' ? 0.55 : 0.28;
      if (p.id === ruler) ringed = p.id;
    }
    const e = bodies.earth.ball.position;
    // at speed, show the globe once a day at the same hour instead of a blur
    const quick = state.playing || Math.abs(jd - Math.floor(jd + 0.5)) < 1e-6;
    turn.setFromAxisAngle(up, siderealTime(quick ? Math.floor(jd + 0.5) : jd) * 15 * RAD);
    bodies.earth.ball.quaternion.copy(lean).multiply(turn);
    const m = moonPosition(jd);
    const mo = MOON_ORBIT * shrink(0.24);
    moonOrbit.position.copy(e);
    moonOrbit.scale.setScalar(shrink(0.24));
    moon.scale.setScalar(shrink(0.45));
    place(m.lon, mo * Math.cos(m.lat * RAD), mo * Math.sin(m.lat * RAD), moon.position).add(e);
    const held = state.hover?.body && bodies[state.hover.body] ? state.hover.body : ringed;
    halo.visible = !!held;
    if (held) { halo.position.copy(bodies[held].ball.position); halo.scale.setScalar(RADIUS[held] * (held === 'saturn' ? 2.7 : 1.7)); }
    stars.rotation.y = precession(jd) * RAD;
  }

  // -------------------------------------------------------------- pointing

  const ray = { o: new T.Vector3(), d: new T.Vector3() };
  const inv = new T.Matrix4();
  /** The body in the sky that a ray (in the instrument's own space) passes closest to. */
  const centre = new T.Vector3();
  function bodyOn({ o, d }) {
    const k = orbitScale(form);
    const near = form > 1.5;
    let best = null;
    const test = (id, at, r) => {
      centre.copy(at).multiplyScalar(k);
      centre.y += orbitHeight(form);
      const lon = Math.atan2(-centre.z, centre.x) / RAD;
      centre.sub(o);
      const t = centre.dot(d);
      if (!(t > 0)) return;
      const off = Math.sqrt(Math.max(0, centre.lengthSq() - t * t)) / r;
      if (off < 1 && (!best || off < best.off)) best = { id, off, t, lon };
    };
    for (const p of PLANETS) test(p.id, bodies[p.id].ball.position, Math.max(RADIUS[p.id] * k * 1.7, near ? 0.055 : 0.024));
    test('moon', moon.position, near ? 0.04 : 0.014);
    if (!near) test('sun', sun.position, 0.066 * shrink(0.17));
    return best && best.id !== 'earth' ? best : null;
  }
  /** What does a ray (in scene space) touch? { earth } on the planets' disc, { ring, seg, day } on a ring. */
  function touch(origin, dir) {
    world.updateMatrixWorld();
    inv.copy(world.matrixWorld).invert();
    ray.o.copy(origin).applyMatrix4(inv);
    ray.d.copy(dir).transformDirection(inv);
    const { o, d } = ray;
    let best = null;
    // each ring is a slice of a cone round the y axis
    for (const ring of RINGS) {
      if (!ring.on) continue;
      const [r0, h0] = profile(norm(ring.r0), form);
      const [r1, h1] = profile(norm(ring.r1), form);
      let ts;
      if (Math.abs(h1 - h0) < 1e-5) ts = [(h0 - o.y) / d.y];
      else {
        const g = (r1 - r0) / (h1 - h0);
        const c = r0 - g * h0;
        const A = d.x * d.x + d.z * d.z - g * g * d.y * d.y;
        const B = 2 * (o.x * d.x + o.z * d.z - g * d.y * (g * o.y + c));
        const K = o.x * o.x + o.z * o.z - (g * o.y + c) ** 2;
        const q = B * B - 4 * A * K;
        if (q < 0) continue;
        ts = [(-B - Math.sqrt(q)) / (2 * A), (-B + Math.sqrt(q)) / (2 * A)];
      }
      for (const t of ts) {
        if (!(t > 0) || (best && t >= best.t)) continue;
        const y = o.y + d.y * t;
        const r = Math.hypot(o.x + d.x * t, o.z + d.z * t);
        if (y < Math.min(h0, h1) - 1e-4 || y > Math.max(h0, h1) + 1e-4 || r < r0 - 1e-3 || r > r1 + 1e-3) continue;
        // only from the lettered side: a hand reaches over the near rim, whatever its ray does
        const out = ((o.x + d.x * t) * d.x + (o.z + d.z * t) * d.z) / r;
        if ((r1 - r0) * d.y - (h1 - h0) * out > 0) continue;
        best = { t, ring, lon: Math.atan2(-(o.z + d.z * t), o.x + d.x * t) / RAD };
      }
    }
    const plane = orbitHeight(form);
    const tp = (plane - o.y) / d.y;
    const body = bodyOn(ray);
    if (body && (!best || body.t < best.t)) {
      // still a handle: a pull from here moves time like any other
      const lon = tp > 0 ? Math.atan2(-(o.z + d.z * tp), o.x + d.x * tp) / RAD : body.lon;
      return { earth: true, body: body.id, t: body.t, lon };
    }
    if (tp > 0 && (!best || tp < best.t)) {
      const x = o.x + d.x * tp;
      const z = o.z + d.z * tp;
      const r = Math.hypot(x, z) / orbitScale(form);
      if (r < RING_IN && r > 0.05) return { earth: true, t: tp, lon: Math.atan2(-z, x) / RAD };
    }
    if (!best) return null;
    const delta = angleDiff(best.lon, hand);
    if (Math.abs(delta) < (form > 1.5 ? 2.2 : 1.4)) return { earth: true, t: best.t, lon: best.lon };
    const when = momentAt(state.jd, hand, delta);
    const d0 = Math.floor(when + 0.5);
    return { ring: best.ring, seg: best.ring.segs.find((s) => s.start <= d0 && d0 < s.end), day: d0, t: best.t, lon: best.lon, feast: best.ring.id === state.focus && feasts.list.find((f) => Math.abs(f.day - when) < 2.5) };
  }

  // ------------------------------------------------------- camera on screen

  const controls = new T.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !reduced();
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  let glide = null;
  let reach = 3.4;
  function view(inside, instantly) {
    wantForm = inside ? 2 : 1;
    const lon = earthLonFast(state.jd);
    const to = inside
      ? { pos: place(lon + 180, 0.02, 1.62), target: place(lon, 0.25, 1.578), fov: 69 }
      : { pos: place(lon + 180, 0.575 * reach, 0.818 * reach), target: new T.Vector3(0, 0.1, 0), fov: 36 };
    controls.enabled = false;
    glide = { t: instantly ? 1 : 0, form0: form, form1: wantForm, p0: camera.position.clone(), q0: controls.target.clone(), f0: camera.fov, to };
    if (instantly) stepGlide(1);
    paintButtons();
  }
  function stepGlide(dt) {
    if (!glide) return;
    glide.t = Math.min(1, glide.t + dt / 1.5);
    const k = smooth(glide.t);
    form = lerp(glide.form0, glide.form1, k);
    camera.position.lerpVectors(glide.p0, glide.to.pos, k);
    controls.target.lerpVectors(glide.q0, glide.to.target, k);
    camera.fov = lerp(glide.f0, glide.to.fov, k);
    camera.updateProjectionMatrix();
    camera.lookAt(controls.target);
    if (glide.t >= 1) {
      const inside = wantForm === 2;
      glide = null;
      controls.enabled = true;
      controls.enableZoom = !inside;
      controls.rotateSpeed = inside ? -0.32 : 0.7;
      controls.minDistance = inside ? 0 : 1.1;
      controls.maxDistance = inside ? 10 : Math.max(4.5, reach * 1.4);
      controls.minPolarAngle = inside ? 0.9 : 0.02;
      controls.maxPolarAngle = inside ? 2.35 : 1.42;
      controls.update();
    }
  }

  const dom = renderer.domElement;
  const mouse = new T.Vector2();
  const caster = new T.Raycaster();
  function aim(ev) {
    const b = dom.getBoundingClientRect();
    mouse.set(((ev.clientX - b.left) / b.width) * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
    caster.setFromCamera(mouse, camera);
    return touch(caster.ray.origin, caster.ray.direction);
  }
  let grip = null;
  dom.addEventListener('pointerdown', (ev) => {
    const h = aim(ev);
    grip = { x: ev.clientX, y: ev.clientY, drag: !!h?.earth, body: h?.body, lon: h?.lon, moved: false };
    if (grip.drag) { controls.enabled = false; dom.setPointerCapture(ev.pointerId); ev.preventDefault(); }
  }, { capture: true });
  dom.addEventListener('pointermove', (ev) => {
    if (glide) return;
    const h = aim(ev);
    if (grip?.drag) {
      if (Math.hypot(ev.clientX - grip.x, ev.clientY - grip.y) > 4) grip.moved = true;
      if (grip.moved && h && h.lon !== undefined) dragTo(h.lon, grip);
      return;
    }
    if (grip) { hooks.onHover(null); return; }
    dom.style.cursor = h ? (h.earth && !h.body ? 'grab' : 'pointer') : 'move';
    hooks.onHover(h, ev);
  });
  const release = (ev) => {
    const g = grip;
    grip = null;
    if (!glide) controls.enabled = true;
    if (g?.body && !g.moved) { hooks.onBody(g.body); return; }
    if (!g || g.drag || Math.hypot(ev.clientX - g.x, ev.clientY - g.y) > 6) return;
    const h = aim(ev);
    if (h?.ring) hooks.onPick(h);
  };
  dom.addEventListener('pointerup', release);
  dom.addEventListener('pointercancel', () => { grip = null; controls.enabled = true; });
  dom.addEventListener('pointerleave', () => hooks.onHover(null));

  function dragTo(lon, g) {
    const d = angleDiff(lon, g.lon);
    g.lon = lon;
    if (!d) return;
    cancelTrip();
    set({ playing: false, jd: momentAt(state.jd, hand, d) });
    hand = earthLonFast(state.jd);
  }

  // ------------------------------------------------------------- the frame

  let dirty = 3;
  let lastJd = null;
  let clock = 0;
  listen(() => { dirty = 3; });
  function update(dt, now) {
    const { jd } = state;
    if (!renderer.xr.isPresenting) stepGlide(dt);
    else if (Math.abs(form - wantForm) > 0.001) form += (wantForm - form) * (1 - Math.exp(-dt * 5)); else form = wantForm;
    hand = earthLonFast(jd);
    const moving = layout(state.show, state.focus, RING_IN, 1, dt, lerp(4.2, 2.3, smooth(Math.max(0, Math.min(1, form - 1)))), jd);
    upright = form < 1.5;
    // from which side is the instrument being looked at?
    gaze.setFromMatrixPosition((renderer.xr.isPresenting ? renderer.xr.getCamera() : camera).matrixWorld);
    world.worldToLocal(gaze);
    const eye = Math.round(Math.atan2(-gaze.z, gaze.x) / RAD / 6) * 6;
    if (upright && eye !== eyeLon) { eyeLon = eye; dirty = Math.max(dirty, 1); }
    const every = renderer.xr.isPresenting && state.playing ? 0.045 : 0;
    clock += dt;
    if ((jd !== lastJd || moving || glide || dirty > 0 || form !== wantForm) && clock >= every) {
      clock = 0;
      lastJd = jd;
      dirty -= 1;
      if (drawRings(jd)) dirty = 2;
      drawPlates(now);
    }
    if (easeSpread(dt)) dirty = Math.max(dirty, 1);
    drawSystem(jd);
    const eyes = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
    drawTags(eyes);
    glow.lookAt(spot.setFromMatrixPosition(eyes.matrixWorld));
  }
  function render() { renderer.render(scene, camera); }

  // ------------------------------------------------------- headset and room

  const box = $('#xr');
  const buttons = {
    side: el('button.quiet', { type: 'button', on: { click: () => view(wantForm !== 2) } }),
    vr: el('button.main', { type: 'button', hidden: true, on: { click: () => start('immersive-vr') } }, 'Enter VR'),
    ar: el('button.main', { type: 'button', hidden: true, on: { click: () => start('immersive-ar') } }, 'Put it in my room'),
  };
  const none = el('span.none', { hidden: true }, 'With a headset you can step inside.');
  box.replaceChildren(buttons.vr, buttons.ar, none, buttons.side);
  function paintButtons() { buttons.side.textContent = wantForm === 2 ? 'Look from outside' : 'Stand on the Sun'; }
  async function offer() {
    const can = async (m) => { try { return !!(await navigator.xr?.isSessionSupported(m)); } catch { return false; } };
    const [vr, ar] = await Promise.all([can('immersive-vr'), can('immersive-ar')]);
    buttons.vr.hidden = !vr;
    buttons.ar.hidden = !ar;
    none.hidden = vr || ar;
  }
  offer();
  navigator.xr?.addEventListener?.('devicechange', offer);

  const panel = createConsole({
    scene, world, camera, renderer, touch,
    inside: () => wantForm === 2,
    setInside(on) { wantForm = on ? 2 : 1; panel.place(on); },
    dragTo, hand: () => hand,
  });

  async function start(mode) {
    const session = await navigator.xr.requestSession(mode, {
      requiredFeatures: ['local-floor'],
      optionalFeatures: ['hand-tracking', 'layers'],
    });
    const saved = { form: wantForm, fov: camera.fov, pos: camera.position.clone() };
    glide = null;
    controls.enabled = false;
    renderer.xr.setReferenceSpaceType('local-floor');
    await renderer.xr.setSession(session);
    const seeThrough = mode === 'immersive-ar' || (session.environmentBlendMode && session.environmentBlendMode !== 'opaque');
    dome.visible = !seeThrough;
    stars.visible = !seeThrough;
    wantForm = mode === 'immersive-vr' ? 2 : 1;
    form = wantForm;
    panel.open(session, wantForm === 2);
    hooks.onSession(true);
    let before = performance.now();
    renderer.setAnimationLoop((t) => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - before) / 1000);
      before = now;
      hooks.advance(now, dt);
      panel.frame(dt);
      update(dt, now);
      render();
    });
    session.addEventListener('end', () => {
      renderer.setAnimationLoop(null);
      panel.close();
      dome.visible = true;
      stars.visible = true;
      world.position.set(0, 0, 0);
      world.quaternion.identity();
      world.scale.setScalar(1);
      camera.position.copy(saved.pos);
      camera.fov = saved.fov;
      camera.clearViewOffset();
      wantForm = saved.form;
      form = wantForm;
      resize();
      view(wantForm === 2, true);
      hooks.onSession(false);
    }, { once: true });
  }

  function resize() {
    if (renderer.xr.isPresenting) return;
    // where the columns stack, the scene keeps to the dial's own patch
    const stacked = matchMedia('(max-width: 1120px)').matches;
    host.style.height = '';
    host.style.bottom = '';
    if (stacked) {
      host.style.bottom = 'auto';
      host.style.height = `${$('#centre').getBoundingClientRect().bottom - host.parentElement.getBoundingClientRect().top + 8}px`;
    }
    const b = host.getBoundingClientRect();
    if (!b.width) return;
    renderer.setSize(b.width, b.height);
    stars.material.uniforms.px.value = renderer.getPixelRatio();
    camera.aspect = b.width / b.height;
    // the middle column is where the instrument belongs
    const mid = $('#centre').getBoundingClientRect();
    const room = Math.min(mid.width, mid.height * 1.06);
    reach = Math.max(2.4, ((b.height / room) * 1.04) / Math.tan(18 * RAD));
    camera.setViewOffset(b.width, b.height, b.left + b.width / 2 - (mid.left + mid.width / 2), b.top + b.height / 2 - (mid.top + mid.height / 2), b.width, b.height);
    camera.updateProjectionMatrix();
    controls.maxDistance = Math.max(4.5, reach * 1.4);
    dirty = 3;
  }

  return {
    resize,
    enter() {
      form = 0;
      camera.fov = 36;
      place(earthLonFast(state.jd) + 180, 0.01, reach * 1.02, camera.position);
      controls.target.set(0, 0, 0);
      camera.lookAt(0, 0, 0);
      view(false, reduced());
      dirty = 3;
    },
    frame(dt, now) { if (renderer.xr.isPresenting) return; if (controls.enabled) controls.update(); update(dt, now); render(); },
    view, start, touch,
    get inside() { return wantForm === 2; },
    get form() { return form; },
    get renderer() { return renderer; },
    get panel() { return panel; },
    camera, controls, world,
    project(lon, r, y = 0) { const v = place(lon, r, y).applyMatrix4(world.matrixWorld).project(camera); const b = dom.getBoundingClientRect(); return [b.left + ((v.x + 1) / 2) * b.width, b.top + ((1 - v.y) / 2) * b.height]; },
  };
}
