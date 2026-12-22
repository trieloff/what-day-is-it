// One clock for the whole page. Everything that shows a date listens here.

import { clampJdn, MIN_JDN, MAX_JDN, jdnToGregorian, gregorianToJdn } from './cal/math.js';
import { ORDER, BY_ID } from './cal/index.js';
import { reduced } from './ui.js';

const nowJd = () => Date.now() / 86400000 + 2440587.5;

export const state = {
  jd: nowJd(),        // continuous Julian date, UT
  playing: false,
  speed: 30,          // days per second
  focus: 'gregorian', // the ring that is opened up
  detail: false,      // left panel shows the focused calendar instead of the story
  body: null,         // celestial filter
  step: 0,            // story step
  show: new Set(ORDER.map((c) => c.id)),
  view: 'dial',       // 'dial' or 'space'
  measured: false,    // planets at their true relative distances
  hover: null,
};
/** The civil day: JD x.5 is midnight. */
export const day = () => Math.floor(state.jd + 0.5);
export const todayJdn = () => Math.floor(nowJd() + 0.5);
export const todayJd = nowJd;
export const focused = () => BY_ID[state.focus];

/** Set while the page changes something of its own accord, which need not be read out. */
export const hush = { on: false };

const listeners = new Set();
export const listen = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export function set(patch) {
  const changed = Object.keys(patch).filter((k) => state[k] !== patch[k]);
  if (!changed.length) return;
  Object.assign(state, patch);
  if (changed.includes('jd')) state.jd = Math.min(MAX_JDN + 0.49, Math.max(MIN_JDN - 0.49, state.jd));
  const keys = new Set(changed);
  listeners.forEach((fn) => fn(keys));
}

// ---------------------------------------------------------------- travel

let trip = null;
/**
 * Go to a day. Short hops glide; long ones pull away from here and arrive from
 * just beyond there, so that no calendar has to be worked out in between.
 */
export function travel(jdn, { ms = 900 } = {}) {
  const to = clampJdn(jdn);
  set({ playing: false });
  const from = state.jd;
  const span = to - from;
  if (reduced() || Math.abs(span) < 0.01 || document.hidden) { trip = null; set({ jd: to }); return; }
  const far = Math.abs(span) > 420;
  const lead = Math.sign(span) * 130;
  trip = { from, to, far, lead, ms: far ? ms + 350 : Math.min(ms, 260 + Math.abs(span) * 6), t: 0 };
  const news = new Set(['trip']); // the frame loop may be asleep
  listeners.forEach((fn) => fn(news));
}
export const travelling = () => trip !== null;
export const cancelTrip = () => { trip = null; };

const inOut = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - ((-2 * x + 2) ** 3) / 2);
/** Advance the clock by dt seconds. Returns true if time moved. */
export function tick(dt) {
  if (trip) {
    trip.t = Math.min(1, trip.t + (dt * 1000) / trip.ms);
    const { t, from, to, far, lead } = trip;
    let jd;
    if (!far) jd = from + (to - from) * inOut(t);
    else if (t < 0.4) jd = from + lead * (t / 0.4) ** 2;
    else jd = to - lead * (1 - (t - 0.4) / 0.6) ** 3;
    if (t >= 1) { jd = to; trip = null; }
    set({ jd });
    return true;
  }
  if (state.playing) {
    const jd = state.jd + state.speed * Math.min(dt, 0.1);
    if (jd >= MAX_JDN) set({ playing: false });
    set({ jd });
    return true;
  }
  return false;
}

// -------------------------------------------------------------- deep links

const pad = (n, w) => String(Math.abs(n)).padStart(w, '0');
/** #2026-12-22/hebrew, with a minus sign for years before 1 BC. */
export function readHash() {
  const m = /^#(-?\d{1,4})-(\d{2})-(\d{2})(?:\/([a-z]+))?$/.exec(location.hash);
  if (!m) return false;
  set({ jd: clampJdn(gregorianToJdn(+m[1], +m[2], +m[3])) });
  if (m[4] && BY_ID[m[4]]) set({ focus: m[4], detail: true });
  return true;
}
export function writeHash() {
  const g = jdnToGregorian(day());
  const date = `${g.y < 0 ? '-' : ''}${pad(g.y, 4)}-${pad(g.m, 2)}-${pad(g.d, 2)}`;
  const plain = day() === todayJdn() && !state.detail;
  const hash = plain ? '' : `#${date}${state.detail ? `/${state.focus}` : ''}`;
  if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname + location.search);
}
