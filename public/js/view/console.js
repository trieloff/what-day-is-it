// What a headset needs instead of a page: a panel for the explanation, one for
// the dates, a strip of clock controls, and rays from controllers, hands or eyes.

import * as T from '../../vendor/three.js';
import { state, set, day, travel, todayJdn, cancelTrip, listen, focused } from '../store.js';
import { ALPHABETICAL, BY_ID, nextFeast, step } from '../cal/index.js';
import { ABOUT, BODIES } from '../data/about.js';
import { dayFor } from '../data/week.js';
import { STORY } from '../data/story.js';
import { clampJdn } from '../cal/math.js';
import { C } from '../palette.js';
import {
  goStep, gregorianLabel, standing, openCalendar, chooseBody, verdict, askElsewhere, CALLED,
} from './stage.js';
import { where } from './ask.js';
import { drawCoin, drawSign } from './coin.js';
import {
  dayName, strip, typo, away, upper, words,
} from '../ui.js';

const FONT = 'Ysabeau, "Gill Sans", sans-serif';
const PX = 1100; // canvas pixels per metre

class Panel {
  constructor(w, h, paint) {
    this.w = w;
    this.h = h;
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.round(w * PX);
    this.canvas.height = Math.round(h * PX);
    this.c = this.canvas.getContext('2d');
    this.texture = new T.CanvasTexture(this.canvas);
    this.texture.colorSpace = T.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: this.texture, transparent: true, side: T.DoubleSide }));
    this.mesh.renderOrder = 6;
    this.paintFn = paint;
    this.hits = [];
    this.hot = null;
    this.stale = true;
  }
  paint() {
    const { c } = this;
    this.stale = false;
    this.hits = [];
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.fillStyle = 'rgba(16,39,95,.95)';
    c.beginPath();
    c.roundRect(0, 0, this.canvas.width, this.canvas.height, 34);
    c.fill();
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    this.paintFn(this, c);
    this.texture.needsUpdate = true;
  }
  /** Register a clickable region; returns true when it is being pointed at. */
  hit(id, x, y, w, h, fn) {
    this.hits.push({ id, x, y, w, h, fn });
    return this.hot === id;
  }
  button(id, label, x, y, w, h, fn, { solid = false, off = false, size = 34 } = {}) {
    const { c } = this;
    const hot = !off && this.hit(id, x, y, w, h, fn);
    c.beginPath();
    c.roundRect(x, y, w, h, h / 2);
    c.fillStyle = solid ? C.text : hot ? C.line : C.lift;
    if (hot && solid) c.fillStyle = '#fff';
    c.globalAlpha = off ? 0.35 : 1;
    c.fill();
    c.fillStyle = solid ? C.night : C.text;
    c.font = `680 ${size}px ${FONT}`;
    c.textAlign = 'center';
    c.fillText(label, x + w / 2, y + h / 2 + size * 0.33);
    c.textAlign = 'left';
    c.globalAlpha = 1;
  }
  /** Break a text into rows no wider than w, in the font that is set. */
  rows(str, w) {
    const out = [];
    let row = '';
    for (const word of typo(strip(str)).split(' ')) {
      const next = row ? `${row} ${word}` : word;
      if (row && this.c.measureText(next).width > w) { out.push(row); row = word; } else row = next;
    }
    if (row) out.push(row);
    return out;
  }
  /** Wrapped text, set smaller if it would otherwise be taller than `room`; returns the y below it. */
  text(str, x, y, w, size, { weight = 480, color = C.text, line = 1.36, room = Infinity, least = 22 } = {}) {
    const { c } = this;
    let rows;
    for (;;) {
      c.font = `${weight} ${size}px ${FONT}`;
      rows = this.rows(str, w);
      if (rows.length * size * line <= room || size <= least) break;
      size -= 1;
    }
    c.fillStyle = color;
    for (const row of rows) { c.fillText(row, x, y); y += size * line; }
    return y;
  }
  /** A date in its own script, its upper edge at y; returns the y below it. */
  native(id, s, x, y, w, size) {
    const { c } = this;
    const face = (px) => `${px}px "N-${id}", ${FONT}`;
    if (!document.fonts.check(face(20), s.native)) document.fonts.load(face(20), s.native).then(() => { this.stale = true; }, () => {});
    c.fillStyle = C.text;
    if (id === 'mongolian') { // written downward, in columns from the left
      const px = size * 0.62;
      const tall = size * 3.1;
      c.font = face(px);
      const columns = [];
      for (const word of s.native.split(' ')) {
        const next = columns.length ? `${columns[columns.length - 1]} ${word}` : word;
        if (columns.length && c.measureText(next).width <= tall) columns[columns.length - 1] = next;
        else columns.push(word);
      }
      columns.forEach((t, i) => {
        c.save();
        c.translate(x + px * (0.34 + i * 1.34), y);
        c.rotate(Math.PI / 2);
        c.fillText(t, 0, 0);
        c.restore();
      });
      return y + Math.max(...columns.map((t) => c.measureText(t).width)) + 6;
    }
    if (id === 'attic') { // cut like a decree: a square for every letter, and words broken wherever the row ends
      const px = size * 0.62;
      c.font = face(px);
      const cell = c.measureText('Α').width;
      const row = Math.floor(w / cell);
      [...s.native].forEach((t, i) => c.fillText(t, x + (i % row) * cell, y + px * 0.9 + Math.floor(i / row) * cell * 1.08));
      return y + px * 0.9 + (Math.ceil(s.native.length / row) - 1) * cell * 1.08 + 8;
    }
    c.font = face(size);
    while (c.measureText(s.native).width > w && size > 34) { size -= 2; c.font = face(size); }
    c.direction = s.rtl ? 'rtl' : 'ltr';
    const rows = this.rows(s.native, w);
    // some scripts climb, and some hang down
    y += Math.max(size * 0.94, c.measureText(rows[0]).actualBoundingBoxAscent + 8);
    for (const row of rows) { c.fillText(row, x, y); y += size * 1.24; }
    y += c.measureText(rows[rows.length - 1]).actualBoundingBoxDescent - size * 1.24;
    c.direction = 'ltr';
    return y;
  }
  coin(id, x, y, r) { drawCoin(this.c, id, x, y, r); }
  sign(body, x, y, r) { drawSign(this.c, body, x, y, r); }
}

export function createConsole({ scene, world, camera, renderer, touch, inside, setInside, dragTo, hand }) {
  const rig = new T.Group();
  rig.visible = false;
  scene.add(rig);

  // --------------------------------------------------------------- panels

  const MARGIN = 44;
  /** «What day is it?», and what one calendar says to that. */
  function paintQuestion(p, W, H) {
    const w = W - MARGIN * 2;
    const id = state.focus;
    const s = BY_ID[id].show(day());
    let y = p.text(STORY[0].title, MARGIN, 118, w, 88, { weight: 780, line: 1.02 });
    y = p.text(STORY[0].text, MARGIN, y - 14, w, 33, { color: C.soft, line: 1.28 }) + 40;
    p.coin(id, MARGIN + 28, y, 28);
    y = Math.max(y + 42, p.text(where(id, day()), MARGIN + 70, y + 12, w - 70, 38, { weight: 560, line: 1.16, room: 45 }) - 2);
    if (s.native) y = p.native(id, s, MARGIN, y, w, 84);
    p.text(s.main, MARGIN, y + (s.native ? 52 : 74), w, s.native ? 42 : 72, { weight: s.native ? 640 : 760, line: 1.12, room: s.native ? 100 : 82 });
    p.text('Point at a ring for its calendar, or at a planet for those who look up at it. Pull the Earth, or push the thumbstick, to move through time.', MARGIN, H - 186, w, 25, { color: C.soft, line: 1.26 });
    p.button('else', 'Elsewhere?', MARGIN, H - 92, 214, 62, askElsewhere, { size: 31 });
    p.button('next', 'Explain, please', MARGIN + 230, H - 92, 282, 62, () => goStep(1), { solid: true, size: 31 });
  }
  function paintStep(p, W, H) {
    const s = STORY[state.step];
    const w = W - MARGIN * 2;
    const last = state.step === STORY.length - 1;
    const y = p.text(s.title, MARGIN, 100, w, 58, { weight: 760, line: 1.06 });
    p.text(s.text, MARGIN, y + 16, w, 34, { room: H - 130 - y - 16 });
    p.button('back', 'Back', MARGIN, H - 92, 140, 62, () => goStep(state.step - 1), { size: 31 });
    p.button('next', last ? 'Back to today' : 'Next', MARGIN + 156, H - 92, last ? 270 : 150, 62, () => { if (last) { goStep(0); travel(todayJdn()); } else goStep(state.step + 1); }, { solid: true, size: 31 });
  }
  /** Who looks up at this one? */
  function paintBody(p, W, H) {
    const b = BODIES.find((x) => x.id === state.body);
    const w = W - MARGIN * 2;
    p.sign(b.id, MARGIN + 34, 88, 34);
    let y = p.text(`${upper(b.name)}?`, MARGIN + 88, 108, w - 88, 60, { weight: 760, line: 1.04 });
    y = p.text(verdict(b.id), MARGIN, y + 14, w, 36, { weight: 680, line: 1.2 });
    p.text(b.text, MARGIN, y + 14, w, 32, { room: H - 130 - y - 14 });
    p.button('all', `All ${words(ALPHABETICAL.length)} again`, MARGIN, H - 92, 330, 62, () => chooseBody(null), { solid: true, size: 31 });
  }
  function paintCalendar(p, W, H) {
    const id = state.focus;
    const cal = BY_ID[id];
    const w = W - MARGIN * 2;
    const s = cal.show(day());
    p.coin(id, MARGIN + 30, 78, 30);
    let y = p.text(cal.name, MARGIN + 74, 96, w - 144, 54, { weight: 760, line: 1.06 });
    p.button('close', '×', W - 96, 36, 60, 60, () => set({ detail: false }), { size: 44 });
    if (s.native) y = p.native(id, s, MARGIN, y - 30, w, 52) + 26;
    y = p.text(s.main, MARGIN, y + 14, w, 33, { weight: 660, line: 1.2, room: 84 });
    const f = nextFeast(cal, day(), 1, 2);
    const foot = f ? 262 : 116;
    y = p.text(ABOUT[id].how, MARGIN, y + 12, w, 29, { line: 1.32, room: H - foot - y - 12, least: 22 });
    if (f) {
      y = p.text(`${f.name}, ${away(f.day - day())}`, MARGIN, Math.max(y + 16, H - 226), w, 31, { weight: 720, color: C.coral, line: 1.2, room: 38 });
      p.text(f.note, MARGIN, y, w, 26, { line: 1.24, room: H - 108 - y, least: 22 });
    }
    p.button('feast', 'Next red-letter day', MARGIN, H - 88, 330, 60, () => { const n = nextFeast(BY_ID[state.focus], day(), 1, 2); if (n) travel(n.day); }, { size: 29 });
  }
  const story = new Panel(0.7, 0.88, (p) => {
    const [W, H] = [p.canvas.width, p.canvas.height];
    if (state.detail) paintCalendar(p, W, H);
    else if (state.body && STORY[state.step].body !== state.body) paintBody(p, W, H);
    else if (state.step === 0) paintQuestion(p, W, H);
    else paintStep(p, W, H);
  });

  const dates = new Panel(0.58, 1.06, (p, c) => {
    const W = p.canvas.width;
    // a coin for everything in the sky one can count by
    const pitch = (W - 48) / BODIES.length;
    BODIES.forEach((b, i) => {
      const x = 24 + pitch * (i + 0.5);
      const hot = p.hit(`body-${b.id}`, x - pitch / 2, 12, pitch, 66, () => chooseBody(state.body === b.id ? null : b.id));
      if (hot || state.body === b.id) {
        c.beginPath(); c.arc(x, 45, 30, 0, Math.PI * 2);
        c.fillStyle = state.body === b.id ? C.text : C.line; c.fill();
      }
      p.sign(b.id, x, 45, 24);
    });
    const top = 90;
    const row = (p.canvas.height - top - 20) / ALPHABETICAL.length;
    ALPHABETICAL.forEach((cal, i) => {
      const y = top + i * row;
      const hot = p.hit(cal.id, 18, y, W - 36, row, () => openCalendar(cal.id));
      if (hot || state.focus === cal.id) {
        c.fillStyle = hot ? C.lift : C.night;
        c.beginPath(); c.roundRect(18, y + 1, W - 36, row - 2, 8); c.fill();
      }
      const s = cal.show(day());
      const off = standing(cal.id, day()) !== '';
      c.globalAlpha = state.show.has(cal.id) ? 1 : 0.4;
      p.coin(cal.id, 40, y + row / 2, Math.min(13, row * 0.44));
      c.font = `500 23px ${FONT}`;
      c.fillStyle = C.soft;
      c.fillText(CALLED[cal.id] || cal.name, 64, y + row / 2 + 7.5);
      c.font = `${off ? 'italic 450' : '660'} 24px ${FONT}`;
      c.fillStyle = off ? C.soft : C.text;
      c.fillText((state.body && dayFor(cal.id, state.body)) || s.brief || s.main, 228, y + row / 2 + 7.5, W - 252);
      c.globalAlpha = 1;
    });
  });

  const go = (unit, dir) => () => travel(clampJdn(step(focused(), day(), unit, dir)), { ms: 600 });
  const clock = new Panel(0.74, 0.235, (p, c) => {
    const W = p.canvas.width;
    c.fillStyle = C.text;
    c.font = `720 46px ${FONT}`;
    c.textAlign = 'center';
    c.fillText(`${dayName(day())}, ${gregorianLabel(day())}`, W / 2, 62);
    c.textAlign = 'left';
    const y = 88;
    const h = 62;
    const w = 98;
    const mid = W / 2;
    [['year', -3], ['month', -2], ['day', -1]].forEach(([u, k]) => p.button(`-${u}`, `‹ ${u}`, mid - 62 + k * (w + 8) - 8, y, w + 6, h, go(u, -1), { size: 26 }));
    p.button('play', state.playing ? 'Stop' : 'Run', mid - 60, y, 120, h, () => { cancelTrip(); set({ playing: !state.playing }); }, { solid: true, size: 32 });
    [['day', 0], ['month', 1], ['year', 2]].forEach(([u, k]) => p.button(`+${u}`, `${u} ›`, mid + 68 + k * (w + 8), y, w + 6, h, go(u, 1), { size: 26 }));
    const y2 = 166;
    p.button('today', 'Today', 22, y2, 120, 58, () => travel(todayJdn()), { size: 26 });
    const speeds = [[7, 'week/s'], [30, 'month/s'], [365.2425, 'year/s']];
    speeds.forEach(([v, t], i) => p.button(`s${i}`, t, 152 + i * 120, y2, 112, 58, () => set({ speed: v }), { size: 24, solid: Math.abs(state.speed - v) < 1 }));
    p.button('side', inside() ? 'On a table' : 'Stand inside', 514, y2, 170, 58, () => { setInside(!inside()); clock.stale = true; }, { size: 25 });
    p.button('leave', 'Leave', 694, y2, 98, 58, () => renderer.xr.getSession()?.end(), { size: 25 });
  });
  const panels = [story, dates, clock];
  panels.forEach((p) => rig.add(p.mesh));

  // ---------------------------------------------------------------- hands

  const pointers = [0, 1].map((i) => {
    const c = renderer.xr.getController(i);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 0, 0, -1]), 3));
    const line = new T.Line(g, new T.LineBasicMaterial({ color: C.text, transparent: true, opacity: 0.75 }));
    const dot = new T.Mesh(new T.SphereGeometry(0.0055, 12, 8), new T.MeshBasicMaterial({ color: C.text }));
    dot.renderOrder = 9;
    line.visible = false;
    dot.visible = false;
    c.add(line);
    rig.add(c, dot);
    const p = { c, line, dot, on: false, source: null, press: false, lift: false, drag: null, squeeze: false, last: new T.Vector3(), aim: null, buttons: [] };
    c.addEventListener('connected', (e) => { p.on = true; p.source = e.data; line.visible = e.data.targetRayMode === 'tracked-pointer'; });
    c.addEventListener('disconnected', () => { p.on = false; p.source = null; p.drag = null; line.visible = false; dot.visible = false; });
    c.addEventListener('selectstart', () => { p.press = true; });
    c.addEventListener('selectend', () => { p.lift = true; });
    c.addEventListener('squeezestart', () => { p.squeeze = true; p.last.setFromMatrixPosition(c.matrixWorld); });
    c.addEventListener('squeezeend', () => { p.squeeze = false; });
    return p;
  });

  const o = new T.Vector3();
  const d = new T.Vector3();
  const m = new T.Matrix4();
  const lo = new T.Vector3();
  const ld = new T.Vector3();
  function aimAt(p) {
    o.setFromMatrixPosition(p.c.matrixWorld);
    d.set(0, 0, -1).transformDirection(p.c.matrixWorld);
    let best = null;
    for (const panel of panels) {
      if (!panel.mesh.visible) continue;
      m.copy(panel.mesh.matrixWorld).invert();
      lo.copy(o).applyMatrix4(m);
      ld.copy(d).transformDirection(m);
      const scale = panel.mesh.getWorldScale(new T.Vector3()).x;
      const t = -lo.z / ld.z;
      if (!(t > 0)) continue;
      const x = lo.x + ld.x * t;
      const y = lo.y + ld.y * t;
      if (Math.abs(x) > panel.w / 2 || Math.abs(y) > panel.h / 2) continue;
      if (best && t * scale > best.t) continue;
      const px = (x + panel.w / 2) * PX;
      const py = (panel.h / 2 - y) * PX;
      best = { t: t * scale, panel, region: panel.hits.find((h) => px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) };
    }
    if (best) return best;
    const h = touch(o, d);
    if (!h) return null;
    return { ...h, t: h.t * world.scale.x };
  }

  function buzz(p, strength = 0.35, ms = 18) { p.source?.gamepad?.hapticActuators?.[0]?.pulse?.(strength, ms); }

  // --------------------------------------------------------------- placing

  let placed = false;
  const head = new T.Vector3();
  const look = new T.Vector3();
  /** Put everything in front of where the visitor is looking, the present day straight ahead. */
  function place(isInside = inside()) {
    const cam = renderer.xr.getCamera();
    head.setFromMatrixPosition(cam.matrixWorld);
    look.set(0, 0, -1).transformDirection(cam.matrixWorld);
    look.y = 0;
    if (look.lengthSq() < 1e-4) look.set(0, 0, -1);
    look.normalize();
    const ahead = Math.atan2(-look.z, look.x);
    const eye = Math.min(1.75, Math.max(1.05, head.y || 1.6));
    world.rotation.set(0, ahead - (hand() * Math.PI) / 180, 0);
    if (isInside) {
      world.scale.setScalar(1);
      world.position.set(head.x, eye - 1.62, head.z);
    } else {
      world.scale.setScalar(0.6);
      world.position.set(head.x + look.x * 1.14, eye - 0.78, head.z + look.z * 1.14);
    }
    const put = (panel, turn, dist, y, tilt, scale = 1) => {
      panel.mesh.scale.setScalar(scale);
      const a = ahead - turn;
      panel.mesh.position.set(head.x + Math.cos(a) * dist, y, head.z - Math.sin(a) * dist);
      panel.mesh.rotation.set(0, 0, 0);
      panel.mesh.rotation.order = 'YXZ';
      panel.mesh.rotation.y = a - Math.PI / 2;
      panel.mesh.rotation.x = tilt;
    };
    if (isInside) {
      put(story, -0.98, 1.12, eye - 0.34, -0.26);
      put(clock, 0.92, 1.0, eye - 0.42, -0.34); // clear of the Earth, which floats straight ahead
      put(dates, 0.98, 1.15, eye - 0.3, -0.2);
    } else {
      put(story, -0.8, 1.16, eye - 0.12, -0.05);
      put(dates, 0.8, 1.16, eye - 0.12, -0.05);
      put(clock, 0, 1.95, eye - 0.14, 0.04, 1.75); // beyond the bowl, where no hand has to reach past it
    }
    dates.mesh.visible = !isInside; // inside, the dates are on the wall
    panels.forEach((p) => { p.stale = true; });
  }

  let paintAt = 0;
  const off = listen((k) => {
    if (!rig.visible) return;
    if (k.has('jd')) { clock.stale = true; dates.stale = true; }
    if (k.has('focus') || k.has('detail') || k.has('step') || k.has('show') || k.has('body')) { story.stale = true; dates.stale = true; }
    if (k.has('playing') || k.has('speed')) clock.stale = true;
    if (k.has('jd') && state.detail && !state.playing) story.stale = true;
  });
  void off;

  let two = null;
  function carry() {
    const held = pointers.filter((p) => p.on && p.squeeze);
    if (inside() || !held.length) { two = null; return; }
    if (held.length === 1) {
      two = null;
      const p = held[0];
      o.setFromMatrixPosition(p.c.matrixWorld);
      world.position.add(o).sub(p.last);
      p.last.copy(o);
      return;
    }
    const [a, b] = held.map((p) => new T.Vector3().setFromMatrixPosition(p.c.matrixWorld));
    const span = a.distanceTo(b);
    const turn = Math.atan2(-(b.z - a.z), b.x - a.x);
    const centre = a.clone().add(b).multiplyScalar(0.5);
    if (two) {
      const k = Math.min(2.6, Math.max(0.22, world.scale.x * (span / two.span))) / world.scale.x;
      const spin = turn - two.turn;
      world.position.sub(two.centre).multiplyScalar(k).applyAxisAngle(new T.Vector3(0, 1, 0), spin).add(centre);
      world.scale.multiplyScalar(k);
      world.rotation.y += spin;
    }
    two = { span, turn, centre };
    held.forEach((p) => p.last.setFromMatrixPosition(p.c.matrixWorld));
  }

  function frame(dt) {
    const cam = renderer.xr.getCamera();
    if (!placed && cam.cameras?.length) { placed = true; place(); }
    rig.updateMatrixWorld(true);
    carry();
    let hoverRing = null;
    const now = performance.now();
    const hot = new Map();
    for (const p of pointers) {
      if (!p.on) continue;
      // sticks and buttons
      const pad = p.source?.gamepad;
      if (pad) {
        const x = pad.axes[2] ?? pad.axes[0] ?? 0;
        if (Math.abs(x) > 0.18) {
          cancelTrip();
          const v = Math.sign(x) * ((Math.abs(x) - 0.18) / 0.82) ** 2;
          set({ playing: false, jd: state.jd + v * 95 * dt });
        }
        const down = pad.buttons.map((b) => b.pressed);
        if (down[4] && !p.buttons[4]) { cancelTrip(); set({ playing: !state.playing }); buzz(p); }
        if (down[5] && !p.buttons[5]) { setInside(!inside()); buzz(p); }
        p.buttons = down;
      }
      const hit = aimAt(p);
      p.aim = hit;
      const reach = hit ? hit.t : 2.2;
      p.line.scale.z = Math.max(0.05, reach);
      p.dot.visible = !!hit;
      if (hit) p.dot.position.setFromMatrixPosition(p.c.matrixWorld).addScaledVector(d.set(0, 0, -1).transformDirection(p.c.matrixWorld), hit.t);
      if (p.drag) {
        if (!p.drag.moved && p.drag.body && now - p.drag.at < 350) { /* a tap, perhaps */ } else if (hit?.lon !== undefined) { p.drag.moved = true; dragTo(hit.lon, p.drag); }
      } else if (hit?.panel) hot.set(hit.panel, hit.region?.id ?? null);
      else if (hit?.ring || hit?.body) hoverRing = hit;
      if (p.press) {
        p.press = false;
        if (hit?.region) { hit.region.fn(); hit.panel.stale = true; buzz(p, 0.5, 24); } else if (hit?.earth) { p.drag = { lon: hit.lon, body: hit.body, at: now }; buzz(p); } else if (hit?.ring) { openCalendar(hit.ring.id); buzz(p, 0.5, 24); }
      }
      if (p.lift) {
        p.lift = false;
        if (p.drag?.body && !p.drag.moved) { chooseBody(state.body === p.drag.body ? null : p.drag.body); buzz(p, 0.5, 24); }
        p.drag = null;
      }
    }
    const name = (h) => h?.ring?.id ?? h?.body ?? null;
    if (name(state.hover) !== name(hoverRing)) set({ hover: hoverRing });
    for (const p of panels) {
      const id = hot.get(p) ?? null;
      if (p.hot !== id) { p.hot = id; p.stale = true; }
    }
    // repaint at most one panel a frame, and not faster than the eye
    const next = panels.find((p) => p.stale && p.mesh.visible);
    if (next && now - paintAt > (state.playing ? 90 : 0)) { paintAt = now; next.paint(); }
  }

  return {
    open(session) {
      rig.visible = true;
      placed = false;
      panels.forEach((p) => { p.stale = true; });
      void session;
      void camera;
    },
    close() { rig.visible = false; pointers.forEach((p) => { p.drag = null; }); },
    frame,
    place,
    panels: { story, dates, clock },
    pointers,
  };
}
