// The clock's controls: step, play, jump, and a ruler from 4713 BC to 3501.

import { state, set, listen, day, todayJd, todayJdn, travel, cancelTrip, focused } from '../store.js';
import { step } from '../cal/index.js';
import { gregorianToJdn, julianToJdn, jdnToGregorian, clampJdn, MAX_JDN } from '../cal/math.js';
import { ABOUT } from '../data/about.js';
import { MOMENTS } from '../data/facts.js';
import { LANES } from '../data/lineage.js';
import { el, svg, $, dayName, MONTHS } from '../ui.js';
import { gregorianLabel } from './stage.js';

export const SPEEDS = [
  [1, 'a day'], [7, 'a week'], [30, 'a month'], [365.2425, 'a year'], [14610, 'forty years'],
];
let unit = 'day';

export function moveBy(dir) {
  const cal = focused();
  const to = step(unit === 'day' ? cal : cal, day(), unit, dir);
  travel(clampJdn(to), { ms: 600 });
}
export function togglePlay() {
  cancelTrip();
  set({ playing: !state.playing });
}

export function createTimebar() {
  const bar = $('#timebar');
  const title = el('strong.date-now', { translate: 'no' });
  const sub = el('span.of');
  const play = el('button.play', { type: 'button', on: { click: togglePlay } });
  const speed = el('select', {
    ariaLabel: 'Speed',
    on: { change: (e) => set({ speed: +e.target.value }) },
  }, SPEEDS.map(([v, t]) => el('option', { value: v }, `${t} per second`)));
  const units = ['day', 'month', 'year'].map((u) => el('button', {
    type: 'button', ariaPressed: String(u === unit), on: { click: () => { unit = u; paintUnits(); } },
  }, u));
  const paintUnits = () => units.forEach((b, i) => { b.ariaPressed = String(['day', 'month', 'year'][i] === unit); });
  const today = el('button.quiet', { type: 'button', on: { click: () => travel(todayJdn()) } }, 'Today');
  const go = el('button.quiet', { type: 'button', ariaExpanded: 'false', on: { click: () => toggleGo() } }, 'Go to');

  // the ruler
  const X = (jdn) => (jdn / MAX_JDN) * 1000;
  const marker = svg('g', { class: 'marker' }, svg('line', { x1: 0, x2: 0, y1: 1, y2: 25 }), svg('path', { d: 'M-5 0h10l-5 7z' }));
  const ticks = [];
  for (let y = -4500; y <= 3500; y += 100) {
    const x = X(gregorianToJdn(y, 1, 1));
    const k = y % 1000 === 0;
    ticks.push(svg('line', { x1: x, x2: x, y1: k ? 12 : 19, y2: 25, class: k ? 'k' : null }));
  }
  const labels = [];
  for (let y = -4000; y <= 3000; y += 1000) labels.push(el('span', { style: { left: `${X(gregorianToJdn(y || 1, 1, 1)) / 10}%` } }, y < 0 ? `${-y} BC` : y === 0 ? 'AD 1' : String(y)));
  const births = LANES.filter((l) => !l.ghost).map((l) => {
    const y = ABOUT[l.id].span[0];
    const x = X(gregorianToJdn(y, 1, 1));
    return svg('line', { x1: x, x2: x, y1: 3, y2: 10, class: `birth ${ABOUT[l.id].follows}` });
  });
  const strip = svg('svg', { viewBox: '0 0 1000 26', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, ticks, births);
  const pin = svg('svg', { class: 'pin', viewBox: '-6 0 12 26', 'aria-hidden': 'true' }, marker);
  const ruler = el('div.ruler', {
    role: 'slider', tabIndex: 0, ariaLabel: 'Year', ariaValueMin: '-4713', ariaValueMax: '3501',
  }, strip, el('div.years', { ariaHidden: 'true' }, labels), pin);
  let held = false;
  const seek = (e) => {
    const b = ruler.getBoundingClientRect();
    cancelTrip();
    set({ playing: false, jd: clampJdn(((e.clientX - b.left) / b.width) * MAX_JDN) });
  };
  ruler.addEventListener('pointerdown', (e) => { held = true; ruler.setPointerCapture(e.pointerId); seek(e); });
  ruler.addEventListener('pointermove', (e) => { if (held) seek(e); });
  ruler.addEventListener('pointerup', () => { held = false; });
  ruler.addEventListener('pointercancel', () => { held = false; });
  ruler.addEventListener('keydown', (e) => {
    const years = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 100, PageDown: -100 }[e.key];
    if (!years) return;
    e.preventDefault();
    travel(clampJdn(Math.round(state.jd + years * 365.2425)), { ms: 300 });
  });

  // the go-to panel
  const f = {
    d: el('input', { type: 'number', min: 1, max: 31, ariaLabel: 'Day', inputMode: 'numeric' }),
    m: el('select', { ariaLabel: 'Month' }, MONTHS.map((n, i) => el('option', { value: i + 1 }, n))),
    y: el('input', { type: 'number', min: 1, max: 4713, ariaLabel: 'Year', inputMode: 'numeric' }),
    e: el('select', { ariaLabel: 'Era' }, el('option', { value: 'ad' }, 'AD'), el('option', { value: 'bc' }, 'BC')),
    c: el('select', { ariaLabel: 'Calendar' }, el('option', { value: 'g' }, 'Gregorian'), el('option', { value: 'j' }, 'Julian')),
  };
  const panel = el('form.goto', { id: 'goto', hidden: true, on: { submit: (e) => {
    e.preventDefault();
    const y = f.e.value === 'bc' ? 1 - +f.y.value : +f.y.value;
    if (!f.y.value) return;
    travel(clampJdn((f.c.value === 'j' ? julianToJdn : gregorianToJdn)(y, +f.m.value, Math.min(31, Math.max(1, +f.d.value || 1)))));
    toggleGo(false);
  } } },
  el('div.fields', {}, f.d, f.m, f.y, f.e, f.c, el('button.main', { type: 'submit' }, 'Go')),
  el('p', {}, 'Or to a day when somebody started counting:'),
  el('ul', {}, MOMENTS.map((m) => el('li', {}, el('button', { type: 'button', on: { click: () => { travel(m.jdn); toggleGo(false); } } }, m.label)))));
  function toggleGo(open = panel.hidden) {
    panel.hidden = !open;
    go.ariaExpanded = String(open);
    if (open) {
      const g = jdnToGregorian(day());
      f.d.value = g.d; f.m.value = g.m; f.y.value = g.y > 0 ? g.y : 1 - g.y; f.e.value = g.y > 0 ? 'ad' : 'bc'; f.c.value = 'g';
      f.d.focus();
    }
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { toggleGo(false); go.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !panel.contains(e.target) && e.target !== go) toggleGo(false); });

  bar.append(ruler, el('div.controls', {},
    el('div.when', {}, title, sub),
    el('div.stepper', { role: 'group', ariaLabel: 'Step through time' },
      el('button.arrow', { type: 'button', ariaLabel: 'Back', on: { click: () => moveBy(-1) } }, '‹'),
      el('div.seg', {}, units),
      el('button.arrow', { type: 'button', ariaLabel: 'Forward', on: { click: () => moveBy(1) } }, '›')),
    el('div.run', {}, play, speed),
    el('div.jump', {}, today, go)), panel);

  const paintPlay = () => {
    play.replaceChildren(svg('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, svg('path', { d: state.playing ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M4 2.5v11l9.5-5.5z' })));
    play.ariaLabel = state.playing ? 'Pause' : 'Play';
    const near = SPEEDS.reduce((a, b) => (Math.abs(b[0] - state.speed) < Math.abs(a[0] - state.speed) ? b : a));
    speed.value = String(near[0]);
  };
  const paintFocus = () => { sub.textContent = state.focus === 'gregorian' || state.focus === 'ce' ? '' : `Steps are ${focused().name}`; };
  listen((k) => {
    if (k.has('playing') || k.has('speed')) paintPlay();
    if (k.has('focus')) paintFocus();
  });
  paintPlay();
  paintFocus();

  let last = null;
  return {
    paint() {
      const jdn = day();
      pin.style.left = `${(state.jd / MAX_JDN) * 100}%`;
      if (jdn === last) return;
      last = jdn;
      title.textContent = `${dayName(jdn)}, ${gregorianLabel(jdn)}`;
      ruler.ariaValueNow = String(jdnToGregorian(jdn).y);
      ruler.ariaValueText = gregorianLabel(jdn);
      today.disabled = jdn === Math.floor(todayJd() + 0.5);
    },
  };
}
