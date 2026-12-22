// The rings: which months surround the present, and how much room each ring gets.
// Shared by the flat dial and the space view, so both always agree.

import { ORDER } from './cal/index.js';
import { ABOUT, era } from './data/about.js';
import { earthLonFast, angleDiff } from './astro.js';
import {
  MIN_JDN, MAX_JDN, clampJdn, jdnToGregorian, weekday, mod,
} from './cal/math.js';
import { RULERS, dayFor, ownWeek, rules } from './data/week.js';

/** These consult the Moon or walk day by day; they are the ones worth budgeting for. */
export const HEAVY = new Set(['attic', 'macedonian', 'babylonian', 'hindu', 'tibetan', 'mongolian', 'chinese', 'korean', 'japanese']);
/** A little air before each new family. */
const GAP_BEFORE = new Set(['persian', 'roman', 'islamic', 'attic', 'hindu', 'chinese', 'eightday', 'aztec', 'jd', 'mars']);

export const RINGS = ORDER.map((cal, i) => ({
  cal, id: cal.id, i, follows: ABOUT[cal.id].follows, heavy: HEAVY.has(cal.id),
  segs: [], gap: GAP_BEFORE.has(cal.id) ? 0.5 : 0, weight: 1, r0: 0, r1: 0, life: 1,
}));
export const RING_BY_ID = Object.fromEntries(RINGS.map((r) => [r.id, r]));

const HALF_YEAR = 182.65;
/** Angle of a day's first moment on the orbit; cached on the segment itself. */
const angleOf = (s) => (s.angle ??= earthLonFast(s.start - 0.5));

/**
 * Keep a ring's months covering half a year either side of `jd`.
 * Returns false when it ran out of time; the caller then draws a plain band.
 */
export function ensure(ring, jd, deadline = Infinity) {
  const a = Math.max(MIN_JDN, jd - HALF_YEAR - 1);
  const b = Math.min(MAX_JDN, jd + HALF_YEAR + 1);
  let list = ring.segs;
  if (!list.length || b < list[0].start || a > list[list.length - 1].end) {
    if (ring.heavy && performance.now() > deadline) return false;
    list = [ring.cal.seg(clampJdn(Math.floor(jd + 0.5)))];
    ring.segs = list;
  }
  while (list[0].start > a && list[0].start > MIN_JDN) {
    if (performance.now() > deadline) return false;
    list.unshift(ring.cal.seg(list[0].start - 1));
  }
  while (list[list.length - 1].end < b) {
    if (performance.now() > deadline) return false;
    list.push(ring.cal.seg(list[list.length - 1].end));
  }
  while (list.length > 2 && list[0].end < a - 60) list.shift();
  while (list.length > 2 && list[list.length - 1].start > b + 60) list.pop();
  return true;
}

/**
 * Visible months as angles relative to the hand, −180 … 180, past to future.
 * Calls fn(segment, from, to, isNow, index).
 */
export function eachSegment(ring, jd, handLon, fn) {
  const { segs } = ring;
  for (let i = 0; i < segs.length; i += 1) {
    const s = segs[i];
    const t0 = s.start - 0.5 - jd;
    const t1 = s.end - 0.5 - jd;
    if (t1 <= -HALF_YEAR || t0 >= HALF_YEAR) continue;
    const next = segs[i + 1];
    const a = t0 <= -HALF_YEAR ? -180 : angleDiff(angleOf(s), handLon);
    const e = next ? angleOf(next) : earthLonFast(s.end - 0.5);
    const b = t1 >= HALF_YEAR ? 180 : angleDiff(e, handLon);
    // Near ±180° the wrapped difference can flip sign; keep past negative, future positive.
    const from = t0 < 0 && a > 90 ? -180 : t0 > 0 && a < -90 ? 180 : a;
    const to = t1 > 0 && b < -90 ? 180 : t1 < 0 && b > 90 ? -180 : b;
    if (to > from) fn(s, from, to, t0 <= 0 && t1 > 0, i);
  }
}

/** The moment at which the hand would point `delta` degrees away from where it is now. */
export function momentAt(jd, handLon, delta) {
  let t = jd + (delta / 360) * 365.2422;
  for (let i = 0; i < 3; i += 1) t += angleDiff(handLon + delta, earthLonFast(t)) * 1.0146;
  return t;
}

/** So many rings or fewer are drawn wide enough to be read, all of them. */
export const FEW = 13;

/**
 * Share the space between inner and outer radius among the rings, and let each one
 * wake or fall asleep as the clock enters and leaves the years it was used in.
 * dt = null snaps.
 */
export function layout(show, focus, inner, outer, dt = null, open = 4.4, jd = null) {
  const few = show.size <= FEW;
  const year = jd === null ? null : jdnToGregorian(clampJdn(Math.floor(jd + 0.5))).y;
  let moving = false;
  for (const r of RINGS) {
    const on = show.has(r.id);
    if (year !== null) {
      const alive = era(r.id, year) === 0 ? 1 : 0;
      if (dt === null) r.life = alive;
      else {
        r.life += (alive - r.life) * (1 - Math.exp(-dt * 7));
        if (Math.abs(alive - r.life) > 0.01) moving = true; else r.life = alive;
      }
    }
    const target = !on ? 0.05 : r.id === focus ? (few ? Math.min(1.9, open) : open) : 1;
    const gap = on && !few ? r.gap : on ? 0.2 : 0.01;
    if (dt === null) { r.weight = target; r.air = gap; } else {
      const k = 1 - Math.exp(-dt * 9);
      r.weight += (target - r.weight) * k;
      r.air = (r.air ?? gap) + (gap - (r.air ?? gap)) * k;
      if (Math.abs(target - r.weight) > 0.004) moving = true;
      else r.weight = target;
    }
    r.on = on;
  }
  const total = RINGS.reduce((n, r) => n + r.weight + r.air, 0);
  const unit = (outer - inner) / total;
  let at = inner;
  for (const r of RINGS) {
    at += r.air * unit;
    r.r0 = at;
    at += r.weight * unit;
    r.r1 = at;
  }
  return moving;
}

let strung = { key: '', of: () => [] };
/**
 * Every day within half a year that belongs to one planet, as longitudes: a function
 * from a ring to its list. Rings outside the common week have lists of their own.
 */
export function beads(body, today) {
  const i = RULERS.indexOf(body);
  if (i < 0) return null;
  const key = `${body}/${today}`;
  if (strung.key === key) return strung.of;
  const common = [];
  for (let d = today - 183 + mod(i - weekday(today - 183), 7); d < today + 183; d += 7) common.push(earthLonFast(d));
  const own = {};
  const of = (id) => {
    if (!dayFor(id, body)) return [];
    if (!ownWeek(id)) return common;
    if (!own[id]) {
      own[id] = [];
      for (let d = today - 182; d < today + 183; d += 1) if (rules(id, body, d)) own[id].push(earthLonFast(d));
    }
    return own[id];
  };
  strung = { key, of };
  return of;
}
