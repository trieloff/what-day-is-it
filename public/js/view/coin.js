// Every calendar has a coin: its emblem, struck in the metal of whatever it follows.
// Those that keep both Sun and Moon get a silver core in a gold rim.

import { EMBLEM, SIGN, HEAVIER } from '../data/emblems.js';
import { ABOUT } from '../data/about.js';
import { LANE_BY_ID } from '../data/lineage.js';
import { C, METAL, PLANET_METAL } from '../palette.js';
import { svg } from '../ui.js';

const CORE = 77;

/** One sheet of dies, which every coin on the page refers to. Not symbols: those clip the edge. */
const dies = svg('defs');
const sheet = svg('svg', { class: 'coin-sheet', width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false' }, dies);
const strike = (id, d, w = 0) => dies.append(svg('g', { id: `coin-${id}` },
  svg('circle', { class: 'c-rim', cx: 100, cy: 100, r: 99 }),
  svg('circle', { class: 'c-core', cx: 100, cy: 100, r: CORE }),
  svg('path', { class: 'c-mark', d, 'stroke-width': w })));
for (const [id, d] of Object.entries(EMBLEM)) strike(id, d, HEAVIER[id]);
for (const [id, d] of Object.entries(SIGN)) strike(`body-${id}`, d);
document.body.append(sheet);

const metal = (id) => ABOUT[id]?.follows || LANE_BY_ID[id].follows;
export const coin = (id, extra = '') => svg('svg', { class: `coin ${metal(id)} ${extra}`, viewBox: '0 0 200 200', 'aria-hidden': 'true' }, EMBLEM[id] ? svg('use', { href: `#coin-${id}` }) : svg('circle', { class: 'c-rim', cx: 100, cy: 100, r: 60 }));
export const sign = (body, extra = '') => svg('svg', { class: `coin body-${body} ${extra}`, viewBox: '0 0 200 200', 'aria-hidden': 'true' }, svg('use', { href: `#coin-body-${body}` }));

// ---------------------------------------------------------------- on canvas

const PATH = {};
const path = (id) => (PATH[id] ??= new Path2D(EMBLEM[id]));
const signs = {};
/** The coin of a body in the sky. */
export function drawSign(ctx, body, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = PLANET_METAL[body];
  ctx.fill();
  ctx.translate(x - r, y - r);
  ctx.scale(r / 100, r / 100);
  ctx.fillStyle = C.night;
  if (SIGN[body]) ctx.fill(signs[body] ??= new Path2D(SIGN[body]));
  ctx.restore();
}
/** Strike a coin of radius r at (x, y). */
export function drawCoin(ctx, id, x, y, r, { alpha = 1, edge = null } = {}) {
  const [a, b] = METAL[ABOUT[id].follows];
  const both = ABOUT[id].follows === 'both';
  ctx.save();
  ctx.globalAlpha = alpha;
  if (edge) {
    ctx.beginPath();
    ctx.arc(x, y, r + Math.max(1, r * 0.14), 0, Math.PI * 2);
    ctx.fillStyle = edge;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = a;
  ctx.fill();
  if (both) {
    ctx.beginPath();
    ctx.arc(x, y, (r * CORE) / 100, 0, Math.PI * 2);
    ctx.fillStyle = b;
    ctx.fill();
  }
  if (r > 5) {
    const k = r / 100;
    ctx.translate(x - r, y - r);
    ctx.scale(k, k);
    ctx.fillStyle = C.night;
    ctx.fill(path(id));
    if (HEAVIER[id]) { ctx.lineWidth = HEAVIER[id]; ctx.strokeStyle = C.night; ctx.stroke(path(id)); }
  }
  ctx.restore();
}
