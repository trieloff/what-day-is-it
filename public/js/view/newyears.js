// Where each year begins. One row per calendar; across, the seasons from one
// December solstice to the next; down, sixty years with the present in the middle.

import { day, travel } from '../store.js';
import { BY_ID } from '../cal/index.js';
import { ABOUT } from '../data/about.js';
import { sunLonFast } from '../astro.js';
import { mod, jdnToGregorian } from '../cal/math.js';
import { C, METAL } from '../palette.js';
import { el, $, debounce } from '../ui.js';
import { gregorianLabel, openCalendar } from './stage.js';
import { coin } from './coin.js';

const IDS = ['gregorian', 'iso', 'icelandic', 'persian', 'bengali', 'tamil', 'french', 'pataphysical', 'julian', 'coptic', 'ethiopian', 'chinese', 'korean', 'japanese', 'tibetan', 'mongolian', 'hebrew', 'babylonian', 'macedonian', 'attic', 'hindu', 'egyptian', 'armenian', 'maya', 'aztec', 'islamic', 'mars'];
const SPAN = 30; // years either side
/** Position in the seasonal year: 0 and 1 are December solstices. */
const season = (jdn) => mod(sunLonFast(jdn) - 270, 360) / 360;

export function createNewYears() {
  const host = $('#newyears-chart');
  const tip = $('#newyears-tip');
  const rows = IDS.map((id) => {
    const canvas = el('canvas', { height: 34 });
    const row = el('li', {},
      el('button.who', { type: 'button', on: { click: () => openCalendar(id, { scroll: true }) } }, coin(id), BY_ID[id].name),
      canvas, el('span.next', { translate: 'no' }));
    host.append(row);
    const r = { id, row, canvas, days: [], next: row.querySelector('.next') };
    canvas.addEventListener('pointermove', (e) => {
      const hit = pick(r, e);
      tip.hidden = !hit;
      if (!hit) return;
      tip.textContent = `${BY_ID[id].name} new year: ${gregorianLabel(hit)}`;
      const b = host.getBoundingClientRect();
      tip.style.left = `${Math.min(b.width - 150, Math.max(90, e.clientX - b.left))}px`;
      tip.style.top = `${e.clientY - b.top - 14}px`;
    });
    canvas.addEventListener('pointerleave', () => { tip.hidden = true; });
    canvas.addEventListener('click', (e) => { const hit = pick(r, e); if (hit) { travel(hit); $('#top').scrollIntoView({ behavior: 'smooth' }); } });
    return r;
  });
  function pick(r, e) {
    const b = r.canvas.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width;
    const y = (e.clientY - b.top) / b.height;
    let best = null;
    let dist = 0.035;
    for (const d of r.days) {
      const dy = (d - centre) / 365.2422 / (2 * SPAN) + 0.5 - y;
      const dd = Math.hypot(season(d) - x, dy * 0.12);
      if (dd < dist) { dist = dd; best = d; }
    }
    return best;
  }

  let centre = day();
  function draw(r) {
    const { canvas } = r;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w) return;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const c = canvas.getContext('2d');
    c.scale(dpr, dpr);
    c.fillStyle = 'rgba(188,203,234,.2)';
    for (const q of [0.25, 0.5, 0.75]) c.fillRect(Math.round(q * w), 0, 1, h);
    const [a, b] = METAL[ABOUT[r.id].follows];
    const now = r.days.reduce((x, d) => (Math.abs(d - centre) < Math.abs(x - centre) ? d : x), r.days[0] ?? 0);
    r.days.forEach((d, i) => {
      const y = ((d - centre) / 365.2422 / (2 * SPAN) + 0.5) * h;
      if (y < 0.5 || y > h - 0.5) return;
      c.fillStyle = i % 2 && ABOUT[r.id].follows === 'both' ? b : a;
      c.globalAlpha = 0.9;
      c.fillRect(season(d) * w - 1.6, y - 0.7, 3.2, 1.4);
    });
    c.globalAlpha = 1;
    if (now) {
      const x = season(now) * w;
      const y = ((now - centre) / 365.2422 / (2 * SPAN) + 0.5) * h;
      c.beginPath();
      c.arc(x, y, 4.2, 0, Math.PI * 2);
      c.fillStyle = C.vermilion;
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = C.lapis;
      c.stroke();
      r.next.textContent = gregorianLabel(now, { year: false });
    }
  }

  let worker = null;
  let wanted = 0;
  const ask = debounce(() => {
    centre = day();
    wanted += 1;
    worker ??= Object.assign(new Worker(new URL('../worker.js', import.meta.url), { type: 'module' }), {
      onmessage: ({ data }) => {
        if (data.ticket !== wanted) return;
        const r = rows.find((x) => x.id === data.id);
        r.days = data.days;
        draw(r);
        host.classList.remove('stale');
      },
    });
    host.classList.add('stale');
    const y = jdnToGregorian(centre).y;
    $('#newyears-span').textContent = `${y - SPAN <= 0 ? `${1 - (y - SPAN)} BC` : y - SPAN} to ${y + SPAN <= 0 ? `${1 - (y + SPAN)} BC` : y + SPAN}`;
    worker.postMessage({ ticket: wanted, ids: IDS, from: centre - Math.round((SPAN + 1) * 365.25), to: centre + Math.round((SPAN + 1) * 365.25) });
  }, 200);

  let seen = false;
  let stale = true;
  new IntersectionObserver((es) => {
    seen = es.some((e) => e.isIntersecting);
    if (seen && stale) { stale = false; ask(); }
  }, { rootMargin: '400px' }).observe(host);
  addEventListener('resize', debounce(() => rows.forEach(draw), 150));
  return { settle() { if (day() === centre && rows[0].days.length) return; stale = true; if (seen) { stale = false; ask(); } } };
}
