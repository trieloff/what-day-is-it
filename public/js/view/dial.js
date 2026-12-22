// The flat dial. Seen from above the north pole: December solstice at the top,
// everything turning counter-clockwise, the Earth as the hand of the clock.
//
// A ring is an engraved line that swells where the hand crosses it, provided the
// calendar is in use at that moment. An open ring is a band of enamel with the
// months lettered in metal, and the present month filled in.

import { state } from '../store.js';
import {
  RINGS, ensure, eachSegment, layout, momentAt, beads,
} from '../rings.js';
import { RULERS } from '../data/week.js';
import { feastsBetween } from '../cal/index.js';
import { julianToJdn, jdnToJulian, weekday } from '../cal/math.js';
import {
  earthLonFast, PLANETS, planetPosition, moonPosition, precession, angleDiff,
} from '../astro.js';
import {
  C, METAL, ENAMEL, EDGE, inkOn, PLANET_COLOR, PLANET_METAL, mix,
} from '../palette.js';
import { drawCoin } from './coin.js';
import { reduced } from '../ui.js';

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const FONT = 'Ysabeau, "Gill Sans", sans-serif';

/** Radii of the solar system as fractions of the dial, by rank and not to scale. */
export const ORBITS = { mercury: 0.095, venus: 0.155, earth: 0.243, mars: 0.315, jupiter: 0.36, saturn: 0.4 };
export const MOON_ORBIT = 0.043;
/** The same planets at their mean distances, Saturn kept in place: 1 AU = 0.042 of the dial. */
export const MEASURED = Object.fromEntries(PLANETS.map((p) => [p.id, (p.au / 9.537) * 0.4]));
/** One number that eases between the two; shared so that both views agree. */
export const spread = { k: 0 };
export function easeSpread(dt) {
  const to = state.measured ? 1 : 0;
  if (Math.abs(to - spread.k) < 0.001) { spread.k = to; return false; }
  spread.k += (to - spread.k) * (dt === null ? 1 : 1 - Math.exp(-dt * 4));
  return true;
}
export const orbit = (id) => ORBITS[id] + (MEASURED[id] - ORBITS[id]) * spread.k;
export const shrink = (to) => 1 + (to - 1) * spread.k;
export const RING_IN = 0.455;
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpius', 'Sagittarius', 'Capricornus', 'Aquarius', 'Pisces'];
const AYANAMSA = 23.85; // where the star signs stood in 2000

/** How far a line has swollen, `x` degrees from the hand: 1 at the hand, a hair's breadth far away. */
export const bell = (x) => 0.7 * Math.exp(-((x / 15) ** 2)) + 0.3 * Math.exp(-((x / 56) ** 2));
/** Which of the two tones a month takes, stable while time moves. */
export function parity(ring, s) {
  if (ring.id === 'jd') return Math.floor(s.start / 100);
  if (EVEN.has(ring.id)) return Math.floor(s.start / (s.end - s.start));
  return s.k !== undefined ? s.k : s.m;
}
const EVEN = new Set(['akan', 'balinese', 'iso', 'ce', 'eightday']);

export function createDial(canvas, { onDrag, onPick, onBody, onHover, onRelease }) {
  const host = canvas.parentElement;
  // Touches in the middle move time; touches on the rings scroll the page.
  const pad = document.createElement('div');
  pad.className = 'pad';
  canvas.after(pad);
  const mine = (ev) => ev.target === canvas || ev.target === pad;
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  let R = 0;
  let cx = 0;
  let cy = 0;
  let dpr = 1;
  let hand = 0;
  let sky = []; // where everything in the middle is just now
  let feastCache = { key: '', list: [] };
  let shown = reduced() ? 1 : 0; // the rings unfurl once, from the hand

  function resize() {
    const b = canvas.getBoundingClientRect();
    dpr = Math.min(2.5, window.devicePixelRatio || 1);
    W = b.width;
    H = b.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    R = Math.max(60, Math.min(W, H) / 2 - (Math.min(W, H) > 520 ? 20 : 13));
    cx = W / 2;
    cy = H / 2;
    const d = R * RING_IN * 2;
    Object.assign(pad.style, { width: `${d}px`, height: `${d}px`, left: `${cx - d / 2}px`, top: `${cy - d / 2}px` });
  }

  const sx = (lon, r) => cx + Math.cos(lon * RAD) * r;
  const sy = (lon, r) => cy - Math.sin(lon * RAD) * r;

  /** Stroke an arc between two ecliptic longitudes (increasing = counter-clockwise). */
  function arc(r, w, a, b, color) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, -a * RAD, -b * RAD, true);
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  /** Text bent along a circle, always the right way up. */
  function bent(text, r, mid, size, color, weight = 600, room = Infinity) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    const width = ctx.measureText(text).width;
    if (width > room) return false;
    const up = Math.sin(mid * RAD) >= -0.02;
    const dir = up ? 1 : -1;
    const base = r + (up ? -size * 0.33 : size * 0.33);
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center';
    let done = 0;
    for (let i = 0; i < text.length; i += 1) {
      const upTo = ctx.measureText(text.slice(0, i + 1)).width;
      const at = (done + upTo) / 2 - width / 2;
      done = upTo;
      const lon = mid - (dir * at) / base / RAD;
      ctx.save();
      ctx.translate(sx(lon, base), sy(lon, base));
      ctx.rotate(-lon * RAD + (up ? Math.PI / 2 : -Math.PI / 2));
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
    return true;
  }

  /** A line from `from` to `to` (degrees from the hand) that swells towards the hand. */
  function swell(r, from, to, thin, wide, color) {
    if (wide - thin < 0.25 || from > 100 || to < -100) {
      arc(r, thin, hand + from, hand + to, color);
      return;
    }
    const at = [];
    for (let a = from; a < to;) {
      at.push(a);
      const d = Math.abs(a);
      a += d < 42 ? 2.2 : d < 80 ? 5 : 11;
    }
    at.push(to);
    const half = at.map((a) => (thin + (wide - thin) * bell(a)) / 2);
    ctx.beginPath();
    at.forEach((a, i) => ctx[i ? 'lineTo' : 'moveTo'](sx(hand + a, r + half[i]), sy(hand + a, r + half[i])));
    for (let i = at.length - 1; i >= 0; i -= 1) ctx.lineTo(sx(hand + at[i], r - half[i]), sy(hand + at[i], r - half[i]));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  /** A line straight across a ring. */
  function across(lon, r0, r1, w, color) {
    ctx.beginPath();
    ctx.moveTo(sx(lon, r0), sy(lon, r0));
    ctx.lineTo(sx(lon, r1), sy(lon, r1));
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawRing(ring, jd, ready) {
    const t = ring.r1 - ring.r0;
    const lit = METAL[ring.follows];
    if (!ring.on || t < 0.6) {
      arc((ring.r0 + ring.r1) / 2, 0.5, 0, 360, 'rgba(188,203,234,.22)');
      return;
    }
    const far = shown * 180;
    const open = Math.min(1, Math.max(0, (t - 8.5) / 3.5)); // 0 a line, 1 a band
    const w = t - Math.min(1.6, t * 0.2);
    const r = ring.r0 + t / 2;
    if (state.hover?.ring === ring && open < 1) arc(r, t + 1, 0, 360, 'rgba(244,247,253,.16)');
    if (!ready) { // too fast to read: a plain line
      swell(r, -far, far, Math.max(0.9, w * 0.2), w * (0.35 + 0.65 * ring.life), lit[1]);
      return;
    }
    if (open < 1) {
      ctx.globalAlpha = (1 - open) * (0.62 + 0.38 * ring.life);
      line(ring, jd, r, w, lit, far);
      ctx.globalAlpha = 1;
    }
    if (open > 0) {
      ctx.globalAlpha = open;
      band(ring, jd, r, w, lit, far);
      ctx.globalAlpha = 1;
    }
  }

  /** The closed ring: months as strokes, new years as notches. */
  function line(ring, jd, r, w, lit, far) {
    const thin = Math.min(1.7, Math.max(0.85, w * 0.24));
    const wide = thin + (w - thin) * ring.life;
    const slit = Math.min(0.5, (0.6 / r) / RAD);
    const years = [];
    eachSegment(ring, jd, hand, (s, a, b, now) => {
      const from = Math.max(a + slit, -far);
      const to = Math.min(b - slit, far);
      if (to <= from) return;
      if (s.stub && s.end - s.start < 10) { swell(r, from, to, thin * 0.6, wide * 0.4, lit[0]); return; }
      const color = lit[Math.abs(parity(ring, s)) % 2];
      if (s.leap && wide > 2.4) { // a repeated month is a doubled line
        const k = Math.max(thin, wide * bell((from + to) / 2)) * 0.3;
        swell(r - k, from, to, thin * 0.55, wide * 0.36, now ? lit[0] : color);
        swell(r + k, from, to, thin * 0.55, wide * 0.36, now ? lit[1] : color);
      } else swell(r, from, to, thin, wide, now ? lit[Math.abs(parity(ring, s)) % 2] : color);
      if (s.first && a > -179 && Math.abs(a) < far) years.push(a);
    });
    for (const a of years) across(hand + a, r - w * 0.5, r + w * 0.5, 1.3, C.text);
  }

  /** The open ring: enamel, lettered. */
  function band(ring, jd, r, w, lit, far) {
    const [e0, e1] = EDGE[ring.follows];
    const [dark, less] = ENAMEL[ring.follows];
    const slit = Math.min(0.5, (0.6 / r) / RAD);
    const labels = [];
    const years = [];
    const seams = [];
    arc(r, w, hand - far, hand + far, dark);
    eachSegment(ring, jd, hand, (s, a, b, now) => {
      const from = Math.max(a, -far);
      const to = Math.min(b, far);
      if (to <= from) return;
      const tone = Math.abs(parity(ring, s)) % 2;
      const metal = lit[ring.follows === 'both' ? tone : 0];
      if (s.stub && s.end - s.start < 10) arc(r, w * 0.24, hand + from + slit, hand + to - slit, metal);
      else if (now) arc(r, w, hand + from + slit, hand + to - slit, lit[tone]);
      else if (s.leap) arc(r, w, hand + from, hand + to, mix(metal, C.night, 0.66));
      else if (tone) arc(r, w, hand + from, hand + to, less);
      if (a > -179 && Math.abs(a) < far) (s.first ? years : seams).push([a, metal]);
      if (w >= 10.4) labels.push([s, a, b, now, now ? inkOn(lit[tone]) : s.leap ? C.text : metal]);
    });
    arc(r - w / 2, 1.1, hand - far, hand + far, e0);
    arc(r + w / 2, 1.1, hand - far, hand + far, e1);
    for (const [a, metal] of seams) across(hand + a, r - w / 2, r + w / 2, 0.9, metal);
    for (const [a] of years) across(hand + a, r - w / 2 - 1.5, r + w / 2 + 1.5, 2.2, C.text);
    if (far < 180) return;
    const size = Math.min(17, Math.max(9.4, w * 0.68));
    const coinRoom = (Math.min(13, w * 0.52) + 5) / r / RAD;
    for (const [s, from, to, now, ink] of labels) {
      let mid = hand + (from + to) / 2;
      let room = (to - from) * RAD * r - 6;
      const weight = now ? 760 : 600;
      if (now) { // step aside for the coin on the hand
        const side = to > -from ? to : from;
        const rest = Math.abs(side) - coinRoom;
        if (rest <= 0) continue;
        room = rest * RAD * r - 9; // and leave the first of the month to its red letter
        mid = hand + Math.sign(side) * (coinRoom + rest / 2);
      }
      if (!bent(s.name, r, mid, size, ink, weight, room)) bent(s.short, r, mid, size, ink, weight, room);
    }
  }

  /** Every day that belongs to one planet, as a bead on each ring that agrees. */
  function drawBeads(jd) {
    const of = beads(state.body, Math.floor(jd + 0.5));
    if (!of) return;
    ctx.fillStyle = PLANET_METAL[state.body];
    ctx.strokeStyle = C.deep;
    for (const ring of RINGS) {
      const t = ring.r1 - ring.r0;
      if (!ring.on || t < 2) continue;
      const wide = t > 9;
      const r = wide ? ring.r1 - 0.8 : (ring.r0 + ring.r1) / 2;
      const b = wide ? 2.4 : Math.min(2.2, Math.max(1, t * 0.3));
      ctx.beginPath();
      for (const lon of of(ring.id)) {
        if (Math.abs(angleDiff(lon, hand)) > shown * 180) continue;
        const x = sx(lon, r);
        const y = sy(lon, r);
        ctx.moveTo(x + b, y);
        ctx.arc(x, y, b, 0, TAU);
      }
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fill();
    }
  }

  function drawFeasts(jd) {
    const ring = RINGS.find((r) => r.id === state.focus);
    if (!ring || ring.r1 - ring.r0 < 9 || !ring.segs.length || !ring.on) return;
    const key = `${ring.id}/${Math.floor(jd / 6)}`;
    if (feastCache.key !== key) {
      if (state.playing && state.speed > 400) return;
      feastCache = { key, list: feastsBetween(ring.cal, Math.floor(jd - 176), Math.ceil(jd + 176)).filter((f) => f.rank < 3) };
    }
    const r = ring.r1 - 0.8;
    for (const f of feastCache.list) {
      const lon = earthLonFast(f.day);
      ctx.beginPath();
      ctx.arc(sx(lon, r), sy(lon, r), f.rank === 1 ? 3.6 : 2.6, 0, TAU);
      ctx.fillStyle = C.vermilion;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = C.deep;
      ctx.stroke();
    }
  }

  /** A sphere lit from the Sun's side. */
  function globe(x, y, r, color, sunX, sunY, dark = 0.72) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = mix(color, C.night, dark);
    ctx.fill();
    const a = Math.atan2(sunY - y, sunX - x);
    ctx.beginPath();
    ctx.arc(x, y, r, a - Math.PI / 2, a + Math.PI / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawSky(jd) {
    const ruler = RULERS[weekday(Math.floor(jd + 0.5))];
    const small = R < 230;
    const inner = R * RING_IN;
    // the disc the planets run on
    ctx.beginPath();
    ctx.arc(cx, cy, inner - 3, 0, TAU);
    ctx.fillStyle = C.night;
    ctx.fill();
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, inner * 0.62);
    glow.addColorStop(0, 'rgba(242,182,50,.34)');
    glow.addColorStop(0.16, 'rgba(96,120,190,.3)');
    glow.addColorStop(1, 'rgba(36,72,156,0)');
    ctx.fillStyle = glow;
    ctx.fill();
    // solstices and equinoxes
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(188,203,234,.17)';
    for (let q = 0; q < 4; q += 1) {
      ctx.beginPath();
      ctx.moveTo(sx(q * 90, R * 0.052 * shrink(0.3)), sy(q * 90, R * 0.052 * shrink(0.3)));
      ctx.lineTo(sx(q * 90, inner - 4), sy(q * 90, inner - 4));
      ctx.stroke();
    }
    // the star signs, sliding with precession
    if (!small) {
      const shift = AYANAMSA + precession(jd);
      const on = state.body === 'stars';
      for (let i = 0; i < 12; i += 1) {
        const a = shift + i * 30;
        ctx.beginPath();
        ctx.moveTo(sx(a, inner - 15), sy(a, inner - 15));
        ctx.lineTo(sx(a, inner - 4), sy(a, inner - 4));
        ctx.strokeStyle = on ? C.gold : 'rgba(188,203,234,.4)';
        ctx.stroke();
        bent(SIGNS[i], inner - 9.5, a + 15, R > 330 ? 10.5 : 9, on ? C.gold : 'rgba(188,203,234,.62)', 550, 30 * RAD * (inner - 9) - 6);
      }
    }
    for (const p of PLANETS) {
      ctx.beginPath();
      ctx.arc(cx, cy, orbit(p.id) * R, 0, TAU);
      const on = state.body === p.id || (p.id === 'earth' && state.body === 'sun');
      ctx.strokeStyle = on ? PLANET_METAL[state.body] : p.id === 'earth' ? 'rgba(188,203,234,.42)' : 'rgba(188,203,234,.2)';
      ctx.lineWidth = on ? 2 : 1;
      ctx.stroke();
    }
    // the Sun, with a straight and a crooked ray by turns, as on old clocks
    const sunR = R * 0.036 * shrink(0.17);
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * TAU;
      const tip = sunR * (i % 2 ? 1.72 : 1.95);
      const p = (rad, off) => [cx + Math.cos(a + off) * rad, cy + Math.sin(a + off) * rad];
      ctx.moveTo(...p(sunR * 1.12, -0.16));
      if (i % 2 && sunR > 7) {
        ctx.quadraticCurveTo(...p(sunR * 1.4, -0.2), ...p(sunR * 1.48, -0.02));
        ctx.quadraticCurveTo(...p(sunR * 1.56, 0.12), ...p(tip, 0));
        ctx.quadraticCurveTo(...p(sunR * 1.62, 0.26), ...p(sunR * 1.44, 0.16));
        ctx.quadraticCurveTo(...p(sunR * 1.3, 0.1), ...p(sunR * 1.12, 0.16));
      } else {
        ctx.lineTo(...p(tip, 0));
        ctx.lineTo(...p(sunR * 1.12, 0.16));
      }
    }
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, sunR, 0, TAU);
    ctx.fill();
    // planets
    const at = {};
    for (const p of PLANETS) {
      const pos = p.id === 'earth' ? { lon: hand } : planetPosition(p, jd);
      const r = orbit(p.id) * R;
      at[p.id] = { x: sx(pos.lon, r), y: sy(pos.lon, r), lon: pos.lon };
    }
    const size = { mercury: 0.0075, venus: 0.0115, earth: 0.0165, mars: 0.0095, jupiter: 0.0175, saturn: 0.0145 };
    for (const p of PLANETS) {
      if (p.id === 'earth') continue;
      const { x, y } = at[p.id];
      const r = Math.max(1.8, size[p.id] * R * (p.id === 'mercury' || p.id === 'venus' ? shrink(0.4) : 1));
      if (p.id === 'saturn') {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.45);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.95, r * 0.62, 0, 0, TAU);
        ctx.lineWidth = Math.max(1, r * 0.3);
        ctx.strokeStyle = mix(PLANET_COLOR.saturn, C.night, 0.25);
        ctx.stroke();
        ctx.restore();
      }
      globe(x, y, r, PLANET_COLOR[p.id], cx, cy);
      if (state.body === p.id || p.id === ruler) {
        ctx.beginPath();
        ctx.arc(x, y, r + 4, 0, TAU);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = state.body === p.id ? PLANET_METAL[p.id] : C.text;
        ctx.stroke();
      }
    }
    // Earth and Moon
    const e = at.earth;
    const er = Math.max(4, size.earth * R) * shrink(0.45);
    const m = moonPosition(jd);
    const mr = MOON_ORBIT * R * shrink(0.24);
    ctx.beginPath();
    ctx.arc(e.x, e.y, mr, 0, TAU);
    ctx.lineWidth = state.body === 'moon' ? 2 : 1;
    ctx.strokeStyle = state.body === 'moon' ? C.silver : 'rgba(230,237,249,.4)';
    ctx.stroke();
    globe(e.x, e.y, er, PLANET_COLOR.earth, cx, cy);
    const mx = e.x + Math.cos(m.lon * RAD) * mr;
    const my = e.y - Math.sin(m.lon * RAD) * mr;
    globe(mx, my, Math.max(2.4, er * 0.46) * shrink(0.6), PLANET_COLOR.moon, cx, cy, 0.62);
    // what can be tapped, the small ones first
    sky = [{ id: 'moon', x: mx, y: my, r: 4 }, ...PLANETS.filter((p) => p.id !== 'earth').map((p) => ({ id: p.id, ...at[p.id], r: size[p.id] * R })), { id: 'sun', x: cx, y: cy, r: sunR * 1.6 }, { id: 'earth', x: e.x, y: e.y, r: er }];
    if (R > 250) nameplates(at, size, ruler, { x: e.x, y: e.y, r: mr });
    const held = state.hover?.earth && (sky.find((b) => b.id === state.hover.body) || (!state.hover.body && { x: e.x, y: e.y, r: er }));
    if (held) {
      ctx.beginPath();
      ctx.arc(held.x, held.y, held.r + 5, 0, TAU);
      ctx.lineWidth = 2;
      ctx.strokeStyle = C.text;
      ctx.stroke();
    }
  }

  /** Names beside the planets, each on the first side that is free. */
  function nameplates(at, size, ruler, earth) {
    const px = R > 330 ? 13 : 11.5;
    const taken = PLANETS.filter((p) => p.id !== 'earth').map((p) => ({ x: at[p.id].x - 7, y: at[p.id].y - 7, w: 14, h: 14 }));
    taken.push({ x: earth.x - earth.r, y: earth.y - earth.r, w: earth.r * 2, h: earth.r * 2 });
    const edge = R * RING_IN - 17;
    const free = (b) => taken.every((t) => b.x > t.x + t.w || b.x + b.w < t.x || b.y > t.y + t.h || b.y + b.h < t.y)
      && [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].every(([x, y]) => Math.hypot(x - cx, y - cy) < edge)
      && !(Math.abs(angleDiff(Math.atan2(cy - b.y - b.h / 2, b.x + b.w / 2 - cx) / RAD, hand)) < 5);
    for (const p of PLANETS) {
      if (p.id === 'earth') continue;
      const strong = p.id === ruler || state.body === p.id;
      ctx.font = `${strong ? 700 : 500} ${px}px ${FONT}`;
      const w = ctx.measureText(p.name).width;
      const { x, y } = at[p.id];
      const r = Math.max(2, size[p.id] * R) + (strong ? 7 : p.id === 'saturn' ? 8 : 4);
      const spots = [[x + r, y - px / 2], [x - r - w, y - px / 2], [x - w / 2, y + r], [x - w / 2, y - r - px]];
      const best = spots.map(([bx, by]) => ({ x: bx, y: by, w, h: px })).find(free);
      if (!best) continue;
      taken.push(best);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = strong ? C.text : 'rgba(188,203,234,.85)';
      ctx.fillText(p.name, best.x, best.y + px / 2 + 0.5);
    }
  }

  function drawHand() {
    const a = hand;
    const from = orbit('earth') * R + MOON_ORBIT * R * shrink(0.24) + 3;
    const to = R + 3;
    across(a, from, to, 4.2, 'rgba(11,28,73,.6)');
    across(a, from, to, 1.7, C.text);
    ctx.beginPath();
    ctx.moveTo(sx(a, R + 1), sy(a, R + 1));
    ctx.lineTo(sx(a - 0.95, R + 9), sy(a - 0.95, R + 9));
    ctx.lineTo(sx(a + 0.95, R + 9), sy(a + 0.95, R + 9));
    ctx.closePath();
    ctx.fillStyle = C.text;
    ctx.fill();
    for (const ring of RINGS) {
      const t = ring.r1 - ring.r0;
      if (!ring.on || t < 9.5) continue;
      const r = (ring.r0 + ring.r1) / 2;
      drawCoin(ctx, ring.id, sx(a, r), sy(a, r), Math.min(13, t * 0.5), { edge: C.night, alpha: Math.min(1, (t - 9.5) / 2.5) });
    }
  }

  /** The plate behind the rings, lighter where the hand is, and the scale round its edge. */
  function drawPlate() {
    ctx.beginPath();
    ctx.arc(cx, cy, R + 1, 0, TAU);
    if (ctx.createConicGradient) {
      const g = ctx.createConicGradient(-hand * RAD, cx, cy);
      [[0, '#1d45a0'], [0.1, '#163684'], [0.3, C.deep], [0.5, '#0e2256'], [0.7, C.deep], [0.9, '#163684'], [1, '#1d45a0']].forEach(([k, c]) => g.addColorStop(k, c));
      ctx.fillStyle = g;
    } else ctx.fillStyle = C.deep;
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 72; i += 1) {
      const long = i % 6 === 0;
      ctx.moveTo(sx(i * 5, R - (long ? 4 : 2)), sy(i * 5, R - (long ? 4 : 2)));
      ctx.lineTo(sx(i * 5, R + 1), sy(i * 5, R + 1));
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(188,203,234,.5)';
    ctx.stroke();
  }

  function drawRim(jd) {
    if (R > 235) {
      const size = 12.5;
      const near = (q) => Math.abs(angleDiff(hand, q)) > 9;
      [['September equinox', 0], ['December solstice', 90], ['March equinox', 180], ['June solstice', 270]].forEach(([s, q]) => {
        if (near(q)) bent(s, R + 9.5, q + (q === 0 || q === 180 ? 0.001 : 0), size, C.soft, 550);
      });
    }
    if (state.body === 'sirius' || (state.focus === 'egyptian' && state.show.has('egyptian'))) {
      const { y } = jdnToJulian(Math.floor(jd + 0.5));
      const lon = earthLonFast(julianToJdn(y, 7, 19) - 0.3);
      const x = sx(lon, R + 9);
      const yy = sy(lon, R + 9);
      star(x, yy, 7, C.gold);
      if (R > 235) bent('Sirius returns', R + 9.5, lon + 10.5, 12.5, C.gold, 650);
    }
  }
  function star(x, y, r, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.42 : r;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  /** Draw one frame. Returns true while something is still settling. */
  function draw(dt) {
    if (!W) resize();
    const { jd } = state;
    hand = earthLonFast(jd);
    const easing = easeSpread(dt);
    if (shown < 1) shown = dt === null || dt > 0.09 ? Math.min(1, shown + 0.05) : Math.min(1, shown + dt / 1.5);
    const moving = layout(state.show, state.focus, R * RING_IN, R - 5, dt, 4.4, jd) || easing || shown < 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'butt';
    drawPlate();
    const rush = state.playing && state.speed > 1000;
    const budget = performance.now() + (rush ? 5 : 40);
    let pending = false;
    for (const ring of RINGS) {
      const skip = !ring.on || (ring.heavy && rush && state.speed > 3000);
      const ready = !skip && ensure(ring, jd, ring.heavy ? budget : Infinity);
      if (!ready && !skip) pending = true;
      drawRing(ring, jd, ready);
    }
    drawBeads(jd);
    if (state.hover?.ring) {
      const h = state.hover.ring;
      ctx.beginPath();
      ctx.arc(cx, cy, h.r0, 0, TAU);
      ctx.moveTo(cx + h.r1, cy);
      ctx.arc(cx, cy, h.r1, 0, TAU);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(244,247,253,.7)';
      ctx.stroke();
    }
    drawSky(jd);
    drawFeasts(jd);
    drawHand();
    drawRim(jd);
    return moving || pending;
  }

  // ------------------------------------------------------------- pointer

  const local = (ev) => {
    const b = canvas.getBoundingClientRect();
    const x = ev.clientX - b.left - cx;
    const y = cy - (ev.clientY - b.top);
    return { x, y, r: Math.hypot(x, y), lon: Math.atan2(y, x) / RAD };
  };
  const isHandle = (p) => {
    if (p.r < R * RING_IN) return true;
    const off = Math.abs(angleDiff(p.lon, hand)) * RAD * p.r;
    return p.r < R + 16 && off < 9;
  };
  /** Which body in the sky is under the pointer? The ring of signs stands for the stars. */
  function bodyAt(p, reach = 8) {
    let best = null;
    for (const b of sky) {
      const d = Math.hypot(cx + p.x - b.x, cy - p.y - b.y) - b.r;
      if (d < reach && (!best || d < best.d)) best = { id: b.id, d };
    }
    if (best) return best.id === 'earth' ? null : best.id;
    return R > 190 && p.r > R * RING_IN - 17 && p.r < R * RING_IN - 2 ? 'stars' : null;
  }
  function hoverAt(p) {
    if (isHandle(p)) return { earth: true, body: bodyAt(p) };
    const ring = RINGS.find((r) => r.on && p.r >= r.r0 && p.r <= r.r1);
    if (!ring) return null;
    const delta = angleDiff(p.lon, hand);
    if (Math.abs(delta) > 179.2) return null;
    const t = momentAt(state.jd, hand, delta);
    const dayThere = Math.floor(t + 0.5);
    const seg = ring.segs.find((s) => s.start <= dayThere && dayThere < s.end);
    const feast = ring.id === state.focus && feastCache.list.find((f) => Math.abs(f.day - t) < 2.5);
    return { ring, seg, day: dayThere, feast, lon: p.lon };
  }

  let grip = null;
  host.addEventListener('pointerdown', (ev) => {
    if (!mine(ev)) return;
    const p = local(ev);
    if (p.r > R + 18) return;
    grip = { drag: isHandle(p), lon: p.lon, x: ev.clientX, y: ev.clientY, moved: false };
    if (grip.drag) {
      ev.target.setPointerCapture(ev.pointerId);
      host.classList.add('gripping');
      ev.preventDefault();
    }
  });
  host.addEventListener('pointermove', (ev) => {
    if (!grip && !mine(ev)) { if (state.hover?.ring || state.hover?.earth) onHover(null); return; }
    const p = local(ev);
    if (grip?.drag) {
      const d = angleDiff(p.lon, grip.lon);
      if (Math.abs(ev.clientX - grip.x) + Math.abs(ev.clientY - grip.y) > 3) grip.moved = true;
      grip.lon = p.lon;
      if (d) onDrag(momentAt(state.jd, hand, d));
      hand = earthLonFast(state.jd);
      return;
    }
    if (ev.pointerType === 'touch') return;
    const h = hoverAt(p);
    ev.target.style.cursor = h ? (h.earth && !h.body ? 'grab' : 'pointer') : 'default';
    onHover(h, ev);
  });
  const end = (ev) => {
    if (!grip) return;
    const g = grip;
    grip = null;
    host.classList.remove('gripping');
    if (g.drag) {
      const body = !g.moved && bodyAt(local(ev), ev.pointerType === 'touch' ? 15 : 8);
      if (body) onBody(body);
      onRelease?.();
      return;
    }
    if (Math.abs(ev.clientX - g.x) + Math.abs(ev.clientY - g.y) > 8) return;
    const h = hoverAt(local(ev));
    if (h?.ring) onPick(h);
  };
  host.addEventListener('pointerup', end);
  host.addEventListener('pointercancel', () => { grip = null; host.classList.remove('gripping'); });
  host.addEventListener('pointerleave', () => { if (!grip) onHover(null); });

  return { draw, resize, get radius() { return R; }, get center() { return [cx, cy]; } };
}
