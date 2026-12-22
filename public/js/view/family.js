// The family chart: who was in use when, and who learned what from whom.

import { state, set, listen, cancelTrip } from '../store.js';
import { LANES, LINKS, LANE_BY_ID, kin } from '../data/lineage.js';
import { BY_ID } from '../cal/index.js';
import { ABOUT } from '../data/about.js';
import { gregorianToJdn, clampJdn } from '../cal/math.js';
import { el, svg, $ } from '../ui.js';
import { openCalendar } from './stage.js';
import { coin } from './coin.js';

const W = 1120;
const ROW = 22;
const TOP = 34;
const LEFT = 16;
const RIGHT = 232; // room for the names
const H = TOP + LANES.length * ROW + 30;
const Y0 = -2750;
const Y1 = 2060;
/** Recent centuries get more room than ancient ones. */
const POW = 0.62;
const X = (y) => LEFT + (W - LEFT - RIGHT) * (1 - (Math.max(0, Y1 - y) / (Y1 - Y0)) ** POW);
const yearAt = (x) => Y1 - (Y1 - Y0) * Math.max(0, 1 - (x - LEFT) / (W - LEFT - RIGHT)) ** (1 / POW);
const rowY = (i) => TOP + i * ROW + ROW / 2;
const yearLabel = (y) => (y <= 0 ? `${1 - y} BC` : `AD ${y}`);

export function createFamily() {
  const host = $('#family-chart');
  const note = $('#family-note');
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'family', role: 'img', 'aria-label': 'Timeline of the calendars with lines showing which one was derived from which. The same information is listed under each calendar.' });
  const defs = svg('defs', {}, svg('linearGradient', { id: 'both', x1: 0, x2: 1, gradientUnits: 'objectBoundingBox' }));
  root.append(defs);

  const grid = svg('g', { class: 'grid' });
  [-2499, -1999, -1499, -999, -499, 1, 500, 1000, 1500, 1800, 2000].forEach((y) => {
    grid.append(svg('line', { x1: X(y), x2: X(y), y1: TOP - 6, y2: H - 22 }), svg('text', { x: X(y), y: 16 }, yearLabel(y).replace('AD ', y === 1 ? 'AD ' : '')));
  });
  root.append(grid);
  // names of the regions, between the lines
  let g = null;
  LANES.forEach((l, i) => {
    if (l.group !== g) {
      if (i) root.append(svg('line', { class: 'fold', x1: LEFT, x2: W, y1: TOP + i * ROW, y2: TOP + i * ROW }));
      root.append(svg('text', { class: 'region', x: W - 2, y: rowY(i) + 5 }, l.group));
    }
    g = l.group;
  });

  const links = LINKS.map((l) => {
    const a = LANE_BY_ID[l.from];
    const b = LANE_BY_ID[l.to];
    const land = l.land ?? l.at;
    const x0 = X(l.at) - (l.land ? 0 : 0);
    const x1 = X(land);
    const ya = rowY(a.row);
    const yb = rowY(b.row);
    const lead = l.land ? (x1 - x0) * 0.5 : 26;
    const first = X(a.span[0]);
    const last = a.span[1] === null ? Infinity : X(a.span[1]);
    const start = Math.min(last, Math.max(first, l.land ? x0 : x0 - lead));
    const d = `M${start} ${ya} C${start + lead * 0.7} ${ya}, ${x1 - lead * 0.55} ${yb}, ${x1} ${yb}`;
    const p = svg('path', { d, class: `link ${l.kind}`, 'data-from': l.from, 'data-to': l.to }, svg('title', {}, `${name(l.from)} to ${name(l.to)}: ${l.what}`));
    root.append(p);
    return { l, p };
  });

  function name(id) { return LANE_BY_ID[id].ghost || BY_ID[id].name; }
  const lanes = LANES.map((l, i) => {
    const lane = LANE_BY_ID[l.id];
    const [from, to] = lane.span;
    const x0 = X(from);
    const x1 = to === null ? W - RIGHT + 8 : X(to);
    const y = rowY(i);
    const gp = svg('g', { class: `lane ${lane.follows}${l.ghost ? ' ghost' : ''}`, 'data-id': l.id });
    if (l.fuzzy) gp.append(svg('line', { class: 'fuzzy', x1: x0 - 26, x2: x0, y1: y, y2: y }));
    gp.append(svg('rect', { class: 'hit', x: 0, y: y - ROW / 2, width: W, height: ROW }));
    gp.append(svg('line', { class: 'life', x1: x0, x2: x1, y1: y, y2: y }));
    if (lane.follows === 'both') gp.append(svg('line', { class: 'life second', x1: x0, x2: x1, y1: y + 2.2, y2: y + 2.2 }));
    if (l.ghost) { if (!l.fuzzy) gp.append(svg('circle', { cx: x0, cy: y, r: 3.4 })); } else {
      const c = coin(l.id);
      Object.entries({ x: x0 - 9, y: y - 9, width: 18, height: 18 }).forEach(([k, v]) => c.setAttribute(k, v));
      gp.append(c);
    }
    if (l.id === 'french') gp.append(svg('circle', { cx: X(1871), cy: y, r: 2.6, class: 'again' }));
    const alive = to === null;
    const place = { egyptian: [x0 + 14, y - 6, 'start'], babylonian: [x0 + 14, y - 6, 'start'], roman: [x0 - 36, y + 5, 'end'], eightday: [x0 - 36, y + 5, 'end'], olmec: [x0, y - 6, 'start'] }[l.id] || [x1 + 9, y + 5, 'start'];
    gp.append(svg('text', { x: place[0], y: place[1], 'text-anchor': place[2], class: 'name' }, name(l.id),
      !alive && svg('tspan', { class: 'end', dx: 6 }, `until ${yearLabel(to).replace('AD ', '')}`)));
    root.append(gp);
    gp.addEventListener('pointerenter', () => light(l.id));
    gp.addEventListener('pointerleave', () => light(null));
    gp.addEventListener('click', () => { if (!l.ghost) { picked = l.id; openCalendar(l.id); } light(l.id); });
    return gp;
  });

  // where we are
  const cursor = svg('g', { class: 'cursor' }, svg('line', { y1: TOP - 8, y2: H - 16 }), svg('path', { d: `M-6 ${H - 16}h12l-6-8z` }));
  root.append(cursor);
  host.append(root);
  // on a phone, begin at the present end, where the names are
  requestAnimationFrame(() => { host.scrollLeft = host.scrollWidth; });

  let picked = null;
  function light(id) {
    const x = id || picked;
    root.classList.toggle('lit', !!x);
    const { up, down } = x ? kin(x) : { up: new Set(), down: new Set() };
    lanes.forEach((n) => {
      const k = n.dataset.id;
      n.classList.toggle('self', k === x);
      n.classList.toggle('up', up.has(k));
      n.classList.toggle('down', down.has(k));
    });
    links.forEach(({ l, p }) => {
      const on = x && ((l.to === x || up.has(l.to)) && (up.has(l.from)) || (l.from === x || down.has(l.from)) && down.has(l.to));
      p.classList.toggle('on', !!on);
    });
    note.replaceChildren();
    if (!x) { note.append(el('p', { html: 'Pick a calendar to follow its line. Solid lines are descent, dashed ones are loans. Drag the marker at the foot to move through time.' })); return; }
    const lane = LANE_BY_ID[x];
    const from = LINKS.filter((l) => l.to === x);
    const to = LINKS.filter((l) => l.from === x);
    note.append(el('h3', {}, coin(x, 'big'), name(x)));
    if (lane.note) note.append(el('p', { html: lane.note }));
    else note.append(el('p', { html: `${ABOUT[x].use}.` }));
    const li = (l, other, word) => el('li', {}, el('b', {}, `${word} ${name(other)}`), el('span', { html: ` ${l.what}.` }));
    note.append(el('ul', {}, from.map((l) => li(l, l.from, 'From')), to.map((l) => li(l, l.to, 'To'))));
    if (!from.length && !to.length) note.append(el('p', {}, 'No known relatives.'));
  }
  light(null);
  listen((k) => { if (k.has('focus') || k.has('detail')) { picked = state.detail ? state.focus : null; light(null); } });

  // drag the marker
  let held = false;
  const seek = (e) => {
    const b = root.getBoundingClientRect();
    const y = yearAt(((e.clientX - b.left) / b.width) * W);
    cancelTrip();
    set({ playing: false, jd: clampJdn(gregorianToJdn(Math.floor(y), 1, 1) + (y % 1) * 365) });
  };
  root.addEventListener('pointerdown', (e) => {
    const b = root.getBoundingClientRect();
    const px = ((e.clientX - b.left) / b.width) * W;
    const py = ((e.clientY - b.top) / b.height) * H;
    if (Math.abs(px - cursorX) < 12 || py > H - 26 || py < TOP - 6) { held = true; root.setPointerCapture(e.pointerId); seek(e); e.preventDefault(); }
  });
  root.addEventListener('pointermove', (e) => { if (held) seek(e); });
  root.addEventListener('pointerup', () => { held = false; });
  root.addEventListener('pointercancel', () => { held = false; });

  let cursorX = 0;
  return {
    paint() {
      const y = (state.jd - 1721060) / 365.2425;
      cursorX = Math.min(W - RIGHT + 8, X(Math.max(Y0, y)));
      cursor.setAttribute('transform', `translate(${cursorX.toFixed(1)} 0)`);
    },
  };
}
