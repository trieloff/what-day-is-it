// Wires the clock to everything that shows it.

import {
  state, set, listen, day, tick, travel, travelling, cancelTrip, readHash, writeHash, todayJdn, hush,
} from './store.js';
import { createDial } from './view/dial.js';
import { RULERS } from './data/week.js';
import { BODIES } from './data/about.js';
import {
  createStage, openCalendar, gregorianLabel, goStep, chooseBody, verdict,
} from './view/stage.js';
import { createTimebar, moveBy, togglePlay } from './view/timebar.js';
import { step } from './cal/index.js';
import { weekday, clampJdn, jdnToGregorian } from './cal/math.js';
import { moonPhase, solarTerm, lunationAt, newMoon } from './astro.js';
import {
  el, svg, $, debounce, dayName, away, upper,
} from './ui.js';
import { focused } from './store.js';

readHash();

const canvas = $('#dial');
const tip = $('#tip');
const hooks = {
  onDrag(jd) { cancelTrip(); set({ playing: false, jd }); },
  onRelease() { settle(); },
  onPick(h) { openCalendar(h.ring.id); },
  /** A tap on something in the sky: who counts by it, and who names a day for it? */
  onBody(id) { tip.hidden = true; chooseBody(state.body === id ? null : id); },
  onHover(h, ev) {
    if (!h && !state.hover) return;
    set({ hover: h });
    if (h?.body && h.body !== state.body) tip.replaceChildren(el('b', {}, upper(BODIES.find((b) => b.id === h.body).name)), verdict(h.body));
    else if (h?.ring && h.seg) {
      const s = h.seg;
      const [g0, g1] = [jdnToGregorian(s.start), jdnToGregorian(s.end - 1)];
      const from = g0.y !== g1.y ? gregorianLabel(s.start) : g0.m !== g1.m ? gregorianLabel(s.start, { year: false }) : g0.d;
      const span = `${from} to ${gregorianLabel(s.end - 1)}`;
      tip.replaceChildren(el('b', {}, h.ring.cal.name), `${s.name}${s.year && s.year !== s.name ? `, ${s.year}` : ''}`, el('br'), span);
    } else { tip.hidden = true; return; }
    if (h.feast) tip.append(el('em', {}, `${h.feast.name}, ${gregorianLabel(h.feast.day, { year: false })}`));
    tip.hidden = false;
    const b = $('#centre').getBoundingClientRect();
    const half = tip.offsetWidth / 2;
    tip.style.left = `${Math.min(b.width - half, Math.max(half, ev.clientX - b.left))}px`;
    const y = ev.clientY - b.top;
    tip.style.top = `${y < 110 ? y + tip.offsetHeight + 26 : y - 14}px`;
  },
  /** In a headset the space view drives the clock itself. */
  advance(now, dt) { advance(now, dt); },
  onSession(on) { if (!on) { settling = 3; wake(); } },
};
const dial = createDial(canvas, hooks);
const stage = createStage();
const timebar = createTimebar();

// Everything below the dial is built when the browser has a moment, one piece at a
// time, and afterwards worked out again only when somebody is near enough to read it.
let family = null;
const lower = [];
const idle = window.requestIdleCallback ? (fn) => requestIdleCallback(fn, { timeout: 1500 }) : (fn) => setTimeout(fn, 80);
function lazily(host, paint) {
  let near = false;
  let stale = false;
  const run = () => { stale = false; paint(day()); };
  new IntersectionObserver((seen) => {
    near = seen[seen.length - 1].isIntersecting;
    if (near && stale) run();
  }, { rootMargin: '600px' }).observe(host);
  run();
  return { settle() { if (near) run(); else stale = true; } };
}
const still = { settle() {} };
const plans = [
  async () => lazily($('#written'), (await import('./view/sections.js')).createWritten()),
  async () => (await import('./view/you.js')).createYou(),
  async () => lazily($('#vote'), (await import('./view/vote.js')).createVote()),
  async () => lazily($('#ahead-section'), (await import('./view/sections.js')).createAhead()),
  async () => { family = (await import('./view/family.js')).createFamily(); family.paint(); return { settle() { family.paint(); } }; },
  async () => { const ny = (await import('./view/newyears.js')).createNewYears(); ny.settle(); return ny; },
  async () => lazily($('#week'), (await import('./view/weeks.js')).createWeek()),
  async () => { (await import('./view/sections.js')).createOddities(); return still; },
];
const buildNext = async () => {
  const section = await plans.shift()();
  if (section) lower.push(section);
  if (plans.length) idle(buildNext);
};

// ------------------------------------------------------- the four corners

const moonDisc = svg('path', { fill: '#e6edf9' });
$('#moon').append(
  svg('svg', { viewBox: '-20 -20 40 40', 'aria-hidden': 'true' }, svg('circle', { r: 18, fill: '#0b1c49', stroke: '#bccbea', 'stroke-width': 1 }), moonDisc),
  el('div', {}, el('b'), el('span')),
);
const [moonName, moonAge] = [$('#moon b'), $('#moon span')];
$('#season').append(el('b'), el('span'));
$('#ruler').append(el('b'), el('span'));
const RULER_NAME = { moon: 'the Moon', sun: 'the Sun' };
let lastSky = null;
function paintSky() {
  const jdn = day();
  if (jdn === lastSky) return;
  lastSky = jdn;
  const jd = jdn; // noon
  const p = moonPhase(jd);
  // the lit part: a half disc plus or minus an ellipse
  const k = Math.cos((p * Math.PI) / 180) * 18;
  const right = p < 180;
  moonDisc.setAttribute('d', `M0 -18 A18 18 0 0 ${right ? 1 : 0} 0 18 A${Math.abs(k).toFixed(2)} 18 0 0 ${(k > 0) === right ? 0 : 1} 0 -18Z`);
  const names = [[7, 'New Moon'], [83, 'Waxing crescent'], [97, 'First quarter'], [173, 'Waxing gibbous'], [187, 'Full Moon'], [263, 'Waning gibbous'], [277, 'Last quarter'], [353, 'Waning crescent'], [361, 'New Moon']];
  moonName.textContent = names.find(([d]) => p < d)[1];
  const age = Math.floor(jd - newMoon(lunationAt(jd)));
  moonAge.textContent = age === 0 ? 'less than a day old' : `${age} day${age === 1 ? '' : 's'} old`;
  // nearest solstice or equinox
  const { y } = jdnToGregorian(jdn);
  const marks = [];
  for (let c = y - 1; c <= y + 1; c += 1) [[0, 'March equinox'], [6, 'June solstice'], [12, 'September equinox'], [18, 'December solstice']].forEach(([n, t]) => marks.push([Math.floor(solarTerm(c, n) + 0.5), t]));
  const [d, t] = marks.reduce((a, b) => (Math.abs(b[0] - jdn) < Math.abs(a[0] - jdn) ? b : a));
  const off = jdn - d;
  $('#season b').textContent = t;
  $('#season span').textContent = off === 0 ? 'today' : `${Math.abs(off)} day${Math.abs(off) === 1 ? '' : 's'} ${off > 0 ? 'ago' : 'ahead'}`;
  const r = RULERS[weekday(jdn)];
  $('#ruler b').textContent = dayName(jdn);
  $('#ruler span').replaceChildren(el('span', { class: 'roomy' }, 'the '), `day of ${RULER_NAME[r] || r[0].toUpperCase() + r.slice(1)}`);
}

// -------------------------------------------------------------- the frame

let space = null;
let raf = 0;
let before = 0;
let settling = 3;
let slow = 0;
let pendingSettle = false;

export function wake() { if (!raf) { before = performance.now(); raf = requestAnimationFrame(frame); } }

function frame(now) {
  raf = 0;
  if (space?.renderer.xr.isPresenting) return;
  const dt = Math.min(0.1, (now - before) / 1000);
  before = now;
  advance(now, dt);
  if (state.view === 'dial') { if (dial.draw(dt)) settling = 3; } else space?.frame(dt, now);
  if (settling > 0 || state.playing || travelling() || (state.view === 'space' && space)) wakeNext();
}
/** Move the clock and repaint whatever is made of text. */
function advance(now, dt) {
  const moved = tick(dt);
  timebar.paint();
  const rush = state.playing;
  if (!rush || now - slow > 110) {
    slow = now;
    stage.paintDates();
    paintSky();
    family?.paint();
  }
  if (moved) { settling = 3; pendingSettle = true; }
  settling -= 1;
  if (pendingSettle && !state.playing && !travelling()) { pendingSettle = false; settle(); }
}
function wakeNext() { if (!raf) raf = requestAnimationFrame(frame); }

const announce = $('#announce');
const settle = debounce(() => {
  stage.settle();
  lower.forEach((s) => s.settle());
  writeHash();
  if (!hush.on) announce.textContent = `${dayName(day())}, ${gregorianLabel(day())}. ${focused().name}: ${focused().show(day()).main}`;
  hush.on = false;
}, 160);

listen((k) => {
  settling = Math.max(settling, 3);
  if (k.has('detail') || k.has('focus') || (k.has('playing') && !state.playing)) settle();
  if (k.has('jd') && !state.playing && !travelling()) settle();
  wake();
});

// ------------------------------------------------------------ keys, sizes

canvas.addEventListener('keydown', (e) => {
  const go = (unit, dir) => { e.preventDefault(); travel(clampJdn(step(focused(), day(), unit, dir)), { ms: 420 }); };
  if (e.key === 'ArrowRight') go('day', 1);
  else if (e.key === 'ArrowLeft') go('day', -1);
  else if (e.key === 'ArrowUp') go('month', 1);
  else if (e.key === 'ArrowDown') go('month', -1);
  else if (e.key === 'PageUp') go('year', 1);
  else if (e.key === 'PageDown') go('year', -1);
  else if (e.key === 'Home') { e.preventDefault(); travel(todayJdn()); } else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
});
new ResizeObserver(() => { dial.resize(); space?.resize(); settling = 3; wake(); }).observe($('#centre'));
addEventListener('hashchange', () => { if (readHash()) settle(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

// ------------------------------------------------------------- space view

const views = { dial: $('#view-dial'), space: $('#view-space') };
async function show(view) {
  if (view === 'space' && !space) {
    views.space.textContent = 'Loading …';
    try {
      const { createSpace } = await import('./view/space.js');
      space = await createSpace($('#space'), hooks);
    } catch (err) {
      views.space.textContent = 'In space';
      views.space.title = 'This browser could not start WebGL.';
      views.space.disabled = true;
      console.error(err);
      return;
    }
    views.space.textContent = 'In space';
  }
  $('#space').hidden = view !== 'space';
  canvas.hidden = view === 'space';
  document.body.classList.toggle('in-space', view === 'space');
  Object.entries(views).forEach(([v, b]) => { b.ariaPressed = String(v === view); });
  set({ view, hover: null });
  tip.hidden = true;
  if (view === 'space') { space.resize(); space.enter(); } else dial.resize();
  settling = 3;
  wake();
}
const measured = $('#measured');
measured.addEventListener('click', () => set({ measured: !state.measured }));
listen((k) => { if (k.has('measured')) measured.ariaPressed = String(state.measured); });

views.dial.addEventListener('click', () => show('dial'));
views.space.addEventListener('click', () => show('space'));

document.fonts?.ready.then(() => { settling = 3; wake(); });
settle();
wake();
idle(buildNext);
if (new URLSearchParams(location.search).get('view') === 'space') show('space');
sessionStorage.removeItem('retry');
// for the tests, the curious, and guard.js
window.kalends = { state, set, travel, goStep, moveBy, day, show, away, chooseBody, openCalendar, get space() { return space; } };
