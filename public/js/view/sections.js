// Everything below the dial that is made of words: the day written out in full,
// the red-letter days ahead, and the oddities.

import { state, travel, listen } from '../store.js';
import { ALPHABETICAL, ORDER, BY_ID, feastsBetween } from '../cal/index.js';
import { jdnToGregorian } from '../cal/math.js';
import { ABOUT } from '../data/about.js';
import { FACTS } from '../data/facts.js';
import {
  el, $, typo, away, words, MONTHS, loose,
} from '../ui.js';
import { openCalendar, standing, gregorianLabel } from './stage.js';
import { coin } from './coin.js';

// ----------------------------------------------------------- written out

/** What to set large where a calendar has no script of its own. */
const LARGE = {
  gregorian: (s) => s.main.replace(/, AD.*/, ''),
  ce: (s) => s.main.split(' ').slice(2).join(' '),
  julian: (s) => s.main.replace(/, .*/, ''),
  iso: (s) => s.main,
  jd: (s) => s.main,
  icelandic: (s) => s.main.split(', ')[1].replace(/ \S+$/, ''),
  french: (s) => s.brief.split(',')[0],
  akan: (s) => s.main,
  aztec: (s) => s.main.split(', ')[1],
  balinese: (s) => s.brief.split(',')[0],
  swedish: (s) => s.main.replace(/ \S+$/, ''),
  fixed: (s) => s.main.replace(/^[^,]*, /, '').replace(/ \d+$/, ''),
  pataphysical: (s) => s.brief.replace(/ \d+ E\.P\.$/, ''),
  mars: (s) => s.brief,
};
/** Long ones get a tile of double width. Two get one of double height: Mongolian hangs, and Attic is a stone slab. */
const WIDE = new Set(['tibetan', 'hindu', 'soviet', 'maya', 'roman', 'tamil', 'babylonian', 'macedonian']);
const TALL = new Set(['mongolian', 'attic']);
// Thirty-eight tiles, eight of them wide and two tall, make forty-eight squares, which
// come out even in 2, 4, 6, and 8 columns.
/** The order on the wall: metals mixed, so that no corner is all gold. */
const WALL = ['ethiopian', 'hebrew', 'mongolian', 'maya', 'gregorian', 'chinese', 'bengali', 'jd', 'soviet', 'islamic', 'coptic', 'balinese', 'hindu', 'mars', 'cherokee', 'armenian',
  'attic', 'aztec', 'japanese', 'persian', 'september', 'roman', 'macedonian', 'pataphysical', 'akan', 'tibetan', 'egyptian', 'swedish', 'tamil', 'eightday', 'fixed', 'korean', 'babylonian', 'iso', 'julian', 'french', 'ce', 'icelandic'];

export function createWritten() {
  const host = $('#wall');
  const cells = new Map();
  host.addEventListener('pointermove', (e) => { // the lamp
    host.style.setProperty('--px', `${e.clientX}px`);
    host.style.setProperty('--py', `${e.clientY}px`);
  });
  for (const id of WALL) {
    const cal = BY_ID[id];
    const big = el(`span.big.n-${id}`, { translate: 'no' });
    const main = el('span.main-line', { translate: 'no' });
    const sub = el('span.sub', { translate: 'no' });
    const button = el('button', { type: 'button', on: { click: () => openCalendar(id, { scroll: true }) } }, el('span.who', {}, coin(id), cal.name), big, main, sub);
    const cell = el(`li.tile.${ABOUT[id].follows}${WIDE.has(id) ? '.wide' : ''}${TALL.has(id) ? '.tall' : ''}`, { data: { id } }, button);
    host.append(cell);
    cells.set(id, { cell, big, main, sub });
  }
  return (jdn) => {
    for (const cal of ALPHABETICAL) {
      const c = cells.get(cal.id);
      const s = cal.show(jdn);
      const large = s.native || LARGE[cal.id]?.(s) || s.main;
      c.big.textContent = loose(large);
      c.big.dir = s.native && s.rtl ? 'rtl' : 'ltr';
      c.big.classList.toggle('latin', !s.native);
      c.big.classList.toggle('long', [...large].length > (WIDE.has(cal.id) ? 24 : 13));
      c.main.textContent = large === s.main ? '' : s.main;
      c.sub.textContent = s.sub?.length ? typo(s.sub[0]) : '';
      const st = standing(cal.id, jdn);
      c.cell.classList.toggle('off', st !== '');
      c.cell.title = st ? `${cal.name}: ${st}` : '';
    }
  };
}

// ------------------------------------------------------------ days ahead

export function createAhead() {
  const host = $('#ahead');
  const only = $('#ahead-only');
  let mine = false;
  const label = () => { only.textContent = mine ? 'All calendars' : `Only ${BY_ID[state.focus].name}`; };
  let latest = 0;
  const paint = (jdn) => {
    latest = jdn;
    label();
    const cals = mine ? [BY_ID[state.focus]] : ORDER;
    const list = cals.flatMap((c) => feastsBetween(c, jdn, jdn + (mine ? 400 : 75)))
      .filter((f) => f.rank <= (mine ? 3 : 2) && (mine || standing(f.cal.id, f.day) === ''))
      .sort((a, b) => a.day - b.day || a.rank - b.rank);
    const days = [];
    for (const f of list) {
      const d = days[days.length - 1];
      if (d && d.day === f.day) d.items.push(f);
      else if (days.length < 12) days.push({ day: f.day, items: [f] });
      else break;
    }
    if (!days.length) {
      host.replaceChildren(el('li.none', {}, mine ? 'Nothing to celebrate for more than a year. Some calendars are like that.' : `On this day none of the ${words(ORDER.length)} had been invented, and nobody was late for anything.`));
      return;
    }
    host.replaceChildren(...days.map(({ day: d, items }) => {
      const g = jdnToGregorian(d);
      return el('li', {},
        el('button.stamp', { type: 'button', title: `Go to ${gregorianLabel(d)}`, on: { click: () => { travel(d); $('#top').scrollIntoView({ behavior: 'smooth' }); } } },
          el('b', {}, String(g.d)), el('span', {}, MONTHS[g.m - 1]), el('small', {}, away(d - jdn))),
        el('ul', {}, items.map((f) => el('li', {},
          el('h3', {}, f.name),
          el('p.by', {}, coin(f.cal.id), el('button', { type: 'button', on: { click: () => openCalendar(f.cal.id, { scroll: true }) } }, f.cal.name), ` ${f.cal.show(f.day).brief || f.cal.show(f.day).main}`),
          el('p', { html: f.note })))));
    }));
  };
  only.addEventListener('click', () => { mine = !mine; paint(latest); });
  listen((k) => { if (k.has('focus')) { if (mine) paint(latest); else label(); } });
  return paint;
}

// -------------------------------------------------------------- oddities

export function createOddities() {
  const host = $('#facts');
  let clock = null;
  for (const f of FACTS) {
    const parts = [];
    if (f.img) {
      const [file, w, h, alt, how] = f.img;
      parts.push(el(`img${how ? `.${how}` : ''}`, { src: `/img/${file}.webp`, width: w, height: h, alt, loading: 'lazy', decoding: 'async' }));
    }
    parts.push(el('h3', {}, f.title), el('p', { html: f.text }));
    if (f.clock) {
      clock = el('span', { translate: 'no' });
      parts.push(el('p.decimal', {}, 'In Paris it is now ', clock));
    }
    const foot = el('p.foot', {});
    if (f.go !== undefined) {
      foot.append(el('button', { type: 'button', on: { click: () => { openCalendar(f.with[0]); travel(f.go); $('#top').scrollIntoView({ behavior: 'smooth' }); } } }, `Go to ${f.label}`));
    }
    f.src.forEach(([name, url]) => foot.append(url ? el('a', { href: url, rel: 'noopener' }, name) : el('span', {}, name)));
    parts.push(foot);
    host.append(el(`article${f.img ? '.pictured' : ''}`, {}, parts));
  }
  if (clock) {
    const tick = () => {
      const t = (((Date.now() / 86400000) + (2 + 20 / 60 + 15 / 3600) / 360) % 1) * 10; // Paris mean solar time
      const h = Math.floor(t);
      const m = Math.floor((t % 1) * 100);
      const s = Math.floor((((t % 1) * 100) % 1) * 100);
      clock.textContent = `${h === 0 ? 10 : h} h ${String(m).padStart(2, '0')} m ${String(s).padStart(2, '0')} s`;
    };
    tick();
    setInterval(tick, 432);
  }
}
