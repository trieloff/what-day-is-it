// Seven bodies on a circle, what everybody calls their days, and the eighth.

import { todayJdn, listen, state } from '../store.js';
import { weekday } from '../cal/math.js';
import { PLANETS, BY_SPEED, WEEK_OF, COUNTED } from '../data/week.js';
import { burmese } from '../cal/odd.js';
import {
  el, svg, $, dayName,
} from '../ui.js';
import { gregorianLabel, chooseBody, openCalendar } from './stage.js';
import { coin, sign } from './coin.js';

const NAME = Object.fromEntries(PLANETS.map((p) => [p.id, p.name]));
const the = (id) => (id === 'sun' || id === 'moon' ? `the ${NAME[id]}` : NAME[id]);
const show = (body) => { chooseBody(body); $('#top').scrollIntoView({ behavior: 'smooth' }); };
/** Languages from west to east, with the calendars that use them. */
const TONGUES = ['julian', 'pataphysical', 'gregorian', 'swedish', 'hindu', 'tamil', 'bengali', 'tibetan', 'mongolian', 'eightday', 'balinese', 'korean', 'japanese', 'mars'];

function put(x, y, r, node) {
  Object.entries({ x: x - r, y: y - r, width: r * 2, height: r * 2 }).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

function heptagram() {
  const at = (i, r) => { const a = -Math.PI / 2 + (i / 7) * Math.PI * 2; return [160 + Math.cos(a) * r, 160 + Math.sin(a) * r]; };
  const pts = BY_SPEED.map((_, i) => at(i, 104));
  const path = [];
  for (let k = 0; k <= 7; k += 1) path.push(pts[(k * 3) % 7]);
  const spots = BY_SPEED.map((id, i) => {
    const [x, y] = at(i, 104);
    const [lx, ly] = at(i, 134);
    const c = Math.cos(-Math.PI / 2 + (i / 7) * Math.PI * 2);
    const g = svg('g', { class: 'spot', 'data-id': id, role: 'button', tabindex: 0, 'aria-label': `${NAME[id]}: show its day on the dial` },
      svg('circle', { class: 'halo', cx: x, cy: y, r: 25 }),
      put(x, y, 20, sign(id)),
      svg('text', { x: lx, y: ly + 5 + (Math.abs(c) < 0.5 ? Math.sign(ly - 160) * 5 : 0), 'text-anchor': Math.abs(c) < 0.5 ? 'middle' : c > 0 ? 'start' : 'end' }, NAME[id]));
    g.addEventListener('click', () => show(id));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(id); } });
    return g;
  });
  const arrow = svg('line', { class: 'leap', 'marker-end': 'url(#leap-tip)' });
  $('#heptagram').append(svg('svg', { viewBox: '-14 0 348 320', role: 'group', 'aria-label': 'Seven bodies arranged by speed; stepping three places round the circle gives the order of the weekdays.' },
    svg('defs', {}, svg('marker', { id: 'leap-tip', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 4, markerHeight: 4, orient: 'auto-start-reverse' }, svg('path', { d: 'M0 0l8 4-8 4z' }))),
    svg('circle', { cx: 160, cy: 160, r: 104, class: 'ring' }),
    svg('polyline', { points: path.map((p) => p.join(',')).join(' '), class: 'star' }), arrow, spots));
  return (w) => {
    const i = BY_SPEED.indexOf(PLANETS[w].id);
    spots.forEach((s, k) => s.classList.toggle('now', k === i));
    const [[x1, y1], [x2, y2]] = [pts[i], pts[(i + 3) % 7]];
    const L = Math.hypot(x2 - x1, y2 - y1);
    const u = [(x2 - x1) / L, (y2 - y1) / L];
    Object.entries({ x1: x1 + u[0] * 27, y1: y1 + u[1] * 27, x2: x2 - u[0] * 26, y2: y2 - u[1] * 26 }).forEach(([k, v]) => arrow.setAttribute(k, v));
  };
}

/** The eight posts of a Burmese pagoda, north at the top. */
const POSTS = [ // clockwise from the north: body, animal, weekday (Rāhu has the afternoon of the third)
  ['venus', 'guinea pig', 4], ['sun', 'garuḍa', 6], ['moon', 'tiger', 0], ['mars', 'lion', 1],
  ['mercury', 'tusked elephant', 2], ['saturn', 'nāga', 5], ['jupiter', 'rat', 3], ['rahu', 'tuskless elephant', 2],
];
function posts() {
  const g = POSTS.map(([body, beast, w], i) => {
    const a = -Math.PI / 2 + (i / 8) * Math.PI * 2;
    const [x, y] = [170 + Math.cos(a) * 104, 160 + Math.sin(a) * 104];
    const c = Math.cos(a);
    const mid = Math.abs(c) < 0.3;
    const lx = 170 + c * (Math.abs(c) > 0.9 ? 138 : 150);
    const ly = 160 + Math.sin(a) * (mid && a < 0 ? 153 : mid ? 141 : 116) + 4;
    const day = body === 'rahu' ? 'Wed. p.m.' : w === 2 ? 'Wed. a.m.' : dayName(w).slice(0, 3);
    return svg('g', { class: 'spot', 'data-w': w, 'data-body': body },
      svg('circle', { class: 'halo', cx: x, cy: y, r: 24 }), put(x, y, 19, sign(body)),
      svg('text', { x: lx, y: ly - (mid ? 0 : 6), 'text-anchor': mid ? 'middle' : c > 0 ? 'start' : 'end' }, beast,
        svg('tspan', { x: lx, dy: 15, class: 'small' }, day)));
  });
  $('#posts').append(svg('svg', { viewBox: '-70 -6 480 336', role: 'img', 'aria-label': 'The eight planetary posts of a pagoda, by direction: Friday north, Sunday north-east, Monday east, Tuesday south-east, Wednesday morning south, Saturday south-west, Thursday west, and Wednesday afternoon, for Rāhu, north-west.' },
    svg('path', { class: 'compass', d: 'M170 96l8 56 60 8-60 8-8 60-8-60-60-8 60-8z' }), svg('text', { x: 170, y: 91, 'text-anchor': 'middle', class: 'small' }, 'N'), g));
  return (w) => g.forEach((s) => s.classList.toggle('now', +s.dataset.w === w));
}

export function createWeek() {
  const table = $('#week-table');
  const head = el('tr', {}, el('td'), PLANETS.map((p, i) => el('th', { scope: 'col', data: { i } },
    el('button', { type: 'button', title: `Show the day of ${the(p.id)} on the dial`, on: { click: () => show(p.id) } }, sign(p.id, 'big'), p.name))));
  const cell = (n, i, off) => el('td', { data: { i }, className: off ? 'other' : '' }, n);
  const named = TONGUES.map((id) => {
    const w = WEEK_OF[id];
    return el('tr', {}, el('th', { scope: 'row' }, el('button', { type: 'button', on: { click: () => openCalendar(id, { scroll: true }) } }, coin(id), w.lang === 'Latin' && id === 'mars' ? 'Latin, on Mars' : w.lang)), w.names.map((n, i) => cell(n, i, w.for && !w.for[i])));
  });
  const counted = COUNTED.map(([lang, names, [id]]) => el('tr', {}, el('th', { scope: 'row' }, el('button', { type: 'button', on: { click: () => openCalendar(id, { scroll: true }) } }, coin(id), lang)), names.map((n, i) => cell(n, i))));
  table.append(el('thead', {}, head), el('tbody', {}, named),
    el('tbody.counted', {}, el('tr.sep', {}, el('th', { colSpan: 8 }, 'These preferred to count')), counted));
  const paintStar = heptagram();
  const paintPosts = posts();
  const lead = $('#week-now');
  const post = $('#post-now');
  let last = null;
  const mark = () => table.querySelectorAll('thead [data-i]').forEach((c) => c.classList.toggle('chosen', PLANETS[+c.dataset.i].id === state.body));
  listen((k) => { if (k.has('body')) mark(); });
  return (jdn) => {
    const w = weekday(jdn);
    if (jdn === last) return;
    last = jdn;
    table.querySelectorAll('[data-i]').forEach((c) => c.classList.toggle('now', +c.dataset.i === w));
    paintStar(w);
    paintPosts(w);
    const today = todayJdn();
    const is = jdn === today ? 'is' : jdn < today ? 'was' : 'will be';
    lead.textContent = `${gregorianLabel(jdn)} ${is} a ${dayName(jdn)}, the day of ${the(PLANETS[w].id)}. Three steps on comes ${the(PLANETS[(w + 1) % 7].id)}.`;
    const [name, , beast] = burmese(jdn);
    post.textContent = w === 2
      ? `${gregorianLabel(jdn)} ${is} two days at once: the elephant’s until noon, and after that the other elephant’s.`
      : `${gregorianLabel(jdn)} ${is} ${name}, and belongs to the ${beast}.`;
  };
}
