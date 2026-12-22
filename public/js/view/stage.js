// The two columns beside the dial: the question (or the explanation, or one calendar
// in detail) on the left; on the right, a coin for everything in the sky one can
// count by, and the thirty-eight dates.

import { state, set, listen, day, todayJdn, travel } from '../store.js';
import { ALPHABETICAL, ORDER, BY_ID, feastsBetween, nextFeast } from '../cal/index.js';
import { ABOUT, FOLLOWS, BODIES, era } from '../data/about.js';
import { dayFor, WEEK_OF, RULERS } from '../data/week.js';
import { STORY } from '../data/story.js';
import { LINKS, LANE_BY_ID } from '../data/lineage.js';
import { jdnToGregorian, weekday } from '../cal/math.js';
import { HEAVY, RING_BY_ID } from '../rings.js';
import {
  el, $, typo, loose, away, dayName, MONTHS, reduced, words, upper,
} from '../ui.js';
import { coin, sign } from './coin.js';
import { createAsk } from './ask.js';

export const gregorianLabel = (jdn, { year = true, weekday: w = false } = {}) => {
  const g = jdnToGregorian(jdn);
  const y = g.y > 0 ? g.y : `${1 - g.y} BC`;
  return `${w ? `${dayName(jdn)}, ` : ''}${g.d} ${MONTHS[g.m - 1]}${year ? ` ${y}` : ''}`;
};
/** Was the calendar in use on that day? */
export function standing(id, jdn) {
  const e = era(id, jdnToGregorian(jdn).y);
  if (e < 0) return ABOUT[id].waiting ? 'not in use yet' : 'before its time';
  return e > 0 ? 'retired' : '';
}
/** The list is narrow, and some of them have grand names. */
export const CALLED = { balinese: 'Balinese', september: 'September', french: 'French' };
const everything = () => new Set(ORDER.map((c) => c.id));

export function openCalendar(id, { scroll = false } = {}) {
  const has = state.show.has(id);
  set({ focus: id, detail: true, show: has ? state.show : everything(), body: has ? state.body : null });
  if (scroll) $('#top').scrollIntoView({ behavior: 'smooth' });
}
/** Light the rings that look up at one body, or that name a day for it. */
export function chooseBody(b) {
  if (!b) { set({ body: null, show: everything() }); return; }
  const counts = ORDER.filter((c) => ABOUT[c.id].sky.includes(b)).map((c) => c.id);
  const show = new Set([...counts, ...ORDER.filter((c) => dayFor(c.id, b)).map((c) => c.id)]);
  set({ body: b, show, detail: false, playing: false, focus: show.has(state.focus) ? state.focus : counts[0] || [...show][0] });
}

// ----------------------------------------------------------------- story

export function goStep(i) {
  const n = Math.max(0, Math.min(STORY.length - 1, i));
  const s = STORY[n];
  set({
    step: n, detail: false, body: s.body || null, focus: s.focus,
    show: s.show === 'all' ? everything() : new Set(s.show),
    speed: s.speed || state.speed,
    playing: s.speed > 0 && !reduced(), // the play button is still there for those who want it
  });
}

let ask = null;
/** For those who have no page to press the button on. */
export const askElsewhere = () => ask?.next.click();
function storyPanel() {
  const s = STORY[state.step];
  const last = state.step === STORY.length - 1;
  const first = state.step === 0;
  return el('div.story', {},
    first ? el('h1', {}, s.title) : el('h2', { tabIndex: -1 }, s.title),
    el('p', { html: s.text }),
    s.hint && el('p.hint', { html: s.hint }),
    first && ask.node,
    el('div.steps', {},
      first && ask.next,
      !first && el('button.quiet', { type: 'button', on: { click: () => goStep(state.step - 1) } }, 'Back'),
      last
        ? el('button.main', { type: 'button', on: { click: () => { goStep(0); travel(todayJdn()); } } }, 'Back to today')
        : el('button.main', { type: 'button', on: { click: () => goStep(state.step + 1) } }, first ? 'Explain, please' : 'Next'),
      s.link && el('a.quiet', { href: s.link[0] }, s.link[1])),
    el('ol.dots', { ariaLabel: 'Steps' }, STORY.map((x, i) => el('li', {}, el('button', {
      type: 'button', title: x.title, ariaLabel: `${i + 1}. ${x.title}`, ariaCurrent: i === state.step ? 'step' : 'false', on: { click: () => goStep(i) },
    })))),
  );
}

// ---------------------------------------------------------------- detail

function relatives(id) {
  const rows = [];
  const chip = (other) => {
    const lane = LANE_BY_ID[other];
    if (lane.ghost) return el('span.chip.ghost', {}, lane.ghost);
    return el('button.chip', { type: 'button', on: { click: () => openCalendar(other) } }, coin(other), BY_ID[other].name);
  };
  for (const l of LINKS.filter((x) => x.to === id)) rows.push(el('li', {}, 'From ', chip(l.from), el('span', { html: ` ${l.what[0].toLowerCase()}${l.what.slice(1)}.` })));
  for (const l of LINKS.filter((x) => x.from === id)) rows.push(el('li', {}, 'To ', chip(l.to), el('span', { html: ` ${l.what[0].toLowerCase()}${l.what.slice(1)}.` })));
  return rows.length ? [el('h3', {}, 'Family'), el('ul.kin', {}, rows)] : [];
}

function feastList(id, jdn) {
  const cal = BY_ID[id];
  const list = feastsBetween(cal, jdn, jdn + 380).filter((f) => f.rank < 3).slice(0, 4);
  const before = nextFeast(cal, jdn, -1, 2);
  const row = (f) => el('li', {},
    el('button.day', { type: 'button', title: `Go to ${gregorianLabel(f.day)}`, on: { click: () => travel(f.day) } }, f.name),
    el('span.when', {}, `${gregorianLabel(f.day, { year: Math.abs(f.day - jdn) > 380 })}, ${away(f.day - jdn)}`),
    el('p', { html: f.note }));
  return el('ul.feasts', {}, list.map(row), before && list.length < 3 ? row(before) : null);
}

function weekText(id, jdn) {
  const w = WEEK_OF[id];
  if (!w) return null;
  const i = w.day ? w.day(jdn) : weekday(jdn);
  if (i === null) return 'A day that belongs to no week';
  const planet = !w.for || w.for[i] ? BODIES.find((b) => b.id === RULERS[i]).name : null;
  return `${w.names[i]}${planet ? `, the day of ${planet}` : ''}${w.day ? ', in a week of its own' : ''}`;
}

function detailPanel() {
  const id = state.focus;
  const cal = BY_ID[id];
  const a = ABOUT[id];
  const jdn = day();
  const s = cal.show(jdn);
  const e = era(id, jdnToGregorian(jdn).y);
  const usual = ['Not yet invented on this day; projected backwards.', 'No longer in use on this day; shown as if it had gone on.'];
  const status = e === 0 ? '' : (a.status || usual)[e < 0 ? 0 : 1] || usual[e < 0 ? 0 : 1];
  const w = weekText(id, jdn);
  return el('div.detail', {},
    el('button.close', { type: 'button', ariaLabel: 'Close', on: { click: () => set({ detail: false }) } }, '×'),
    el('h2', { tabIndex: -1 }, coin(id, 'big'), cal.name.replace('-', '\u2011')), // no break at a hyphen
    s.native && el(`p.native.n-${id}`, { dir: s.rtl ? 'rtl' : null, translate: 'no' }, loose(s.native)),
    el('p.full', { translate: 'no' }, s.main),
    (s.sub || []).map((x) => el('p.sub', { translate: 'no' }, typo(x))),
    status && el('p.status', {}, status),
    el('p', { html: a.how }),
    el('dl', {},
      el('dt', {}, 'Follows'), el('dd', {}, FOLLOWS[a.follows].label === 'Neither' ? 'Neither Sun nor Moon' : FOLLOWS[a.follows].label),
      a.year ? [el('dt', {}, 'Its year'), el('dd', {}, yearText(a))] : null,
      w ? [el('dt', {}, 'Its week'), el('dd', { translate: 'no' }, w)] : null,
      el('dt', {}, 'In use'), el('dd', { html: a.use })),
    el('h3', {}, 'Red-letter days'),
    feastList(id, jdn),
    relatives(id),
    el('p.odd', { html: a.odd }),
  );
}
function yearText(a) {
  if (a.follows === 'mars') return typo('668.6 sols, or 687 days');
  if (a.year === 365.2422) return 'as long as the Sun decides';
  if (a.year === 365.25636) return 'as long as the stars decide, which is twenty minutes more than the Sun does';
  const drift = a.year - 365.24219;
  const len = a.year === 365 ? '365' : a.year.toFixed(a.year === 365.25 ? 2 : 4);
  if (Math.abs(drift) > 1) return `${len} days, ${Math.abs(drift).toFixed(1)} short of the seasons`;
  const years = Math.round(1 / Math.abs(drift));
  const round = years > 1000 ? Math.round(years / 100) * 100 : years;
  return typo(`${len} days; a day ${drift > 0 ? 'late' : 'early'} after ${String(round).replace(/\B(?=(\d{3})+$)/g, ' ')} years`);
}

// ------------------------------------------------------------------ list

/** Under which headings the calendars stand, now and here. */
function headings(jdn) {
  const ids = ALPHABETICAL.map((c) => c.id);
  const b = state.body;
  if (!b) {
    const { y } = jdnToGregorian(jdn);
    return [['In use', ids.filter((id) => era(id, y) === 0)], ['No longer in use', ids.filter((id) => era(id, y) > 0)], ['Not in use yet', ids.filter((id) => era(id, y) < 0)]];
  }
  const counts = (id) => ABOUT[id].sky.includes(b);
  const names = (id) => !!dayFor(id, b);
  const it = b === 'stars' ? 'them' : 'it';
  return [
    [`Count by ${it}, and name a day for ${it}`, ids.filter((id) => counts(id) && names(id))],
    [b === 'nothing' ? 'Count without looking up' : `Count by ${it}`, ids.filter((id) => counts(id) && !names(id))],
    [`Name a day for ${it}`, ids.filter((id) => !counts(id) && names(id))],
  ];
}

function buildList(host) {
  const rows = new Map();
  for (const cal of ALPHABETICAL) {
    const date = el('span.date', { translate: 'no' });
    const row = el('button.row', {
      type: 'button',
      data: { id: cal.id },
      on: {
        click: () => openCalendar(cal.id),
        pointerenter: () => set({ hover: { ring: RING_BY_ID[cal.id] } }),
        pointerleave: () => set({ hover: null }),
      },
    }, coin(cal.id), el('span.name', {}, CALLED[cal.id] || cal.name), date);
    rows.set(cal.id, { row, item: el('li', {}, row), date, text: '' });
  }
  const groups = [0, 1, 2].map((i) => {
    const title = el('p.group-name', { id: `group-${i}` });
    const list = el('ul', {}); // named by its heading
    list.setAttribute('aria-labelledby', `group-${i}`);
    const box = el('div.group', {}, title, list);
    host.append(box);
    return { title, list, box };
  });
  let order = '';
  /** Put every calendar under its heading; those that change places are seen to move. */
  function arrange(jdn) {
    const want = headings(jdn);
    const key = want.map(([t, ids]) => t + ids.join()).join('|');
    if (key === order) return;
    const before = new Map();
    const glide = order && !reduced() && !(state.playing && state.speed > 4000);
    if (glide) for (const [id, { row }] of rows) if (row.isConnected) before.set(id, row.getBoundingClientRect().top);
    order = key;
    want.forEach(([title, ids], i) => {
      groups[i].title.textContent = title;
      groups[i].box.hidden = !ids.length;
      groups[i].list.replaceChildren(...ids.map((id) => rows.get(id).item));
    });
    if (!glide) return;
    const view = host.getBoundingClientRect();
    for (const [id, { row }] of rows) {
      if (!row.isConnected) continue;
      const top = row.getBoundingClientRect().top;
      const from = before.get(id);
      if (from === undefined) { row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); continue; }
      const d = from - top;
      if (d && (top < view.bottom || from < view.bottom)) row.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)' });
    }
  }
  return { rows, arrange };
}

/** «Two count by it. Eighteen name a day for it, and this is the day.» */
export function verdict(id) {
  const c = ORDER.filter((x) => ABOUT[x.id].sky.includes(id)).length;
  const n = ORDER.filter((x) => dayFor(x.id, id)).length;
  const it = id === 'stars' ? 'them' : 'it';
  if (id === 'nothing') return `${upper(words(c))} of ${words(ORDER.length)}.`;
  const i = RULERS.indexOf(id);
  const today = weekday(day()) === i;
  return `${upper(words(c))} ${c === 1 ? 'counts' : 'count'} by ${it}.${n ? ` ${upper(words(n))} name a day for ${it}, ${today ? 'and this is the day' : `${dayName(i)} in English`}.` : ''}`;
}

function buildBodies(host) {
  const note = $('#body-note');
  const name = $('#body-name');
  const label = (b) => { name.textContent = b ? `${b.name}?` : '…'; name.classList.toggle('blank', !b); };
  const chosen = () => BODIES.find((x) => x.id === state.body);
  for (const b of BODIES) {
    host.append(el('button', {
      type: 'button', data: { body: b.id }, ariaPressed: 'false', ariaLabel: b.short, title: upper(b.name),
      on: {
        click: () => chooseBody(state.body === b.id ? null : b.id),
        pointerenter: () => label(b),
        pointerleave: () => label(chosen()),
        focus: () => label(b),
        blur: () => label(chosen()),
      },
    }, sign(b.id)));
  }
  const paint = () => {
    const b = chosen();
    host.querySelectorAll('button').forEach((x) => { x.ariaPressed = String(x.dataset.body === state.body); });
    host.classList.toggle('chosen', !!b);
    label(b);
    note.replaceChildren();
    if (b) note.append(el('p.verdict', {}, verdict(b.id)), el('p', { html: b.text }));
    note.hidden = !b;
  };
  listen((k) => { if (k.has('body')) paint(); });
  paint();
}

export function createStage() {
  const left = $('#panel');
  ask = createAsk({ open: (id) => openCalendar(id) });
  const { rows, arrange } = buildList($('#dates'));
  buildBodies($('#bodies'));

  const paintPanel = (focus) => {
    const first = !state.detail && state.step === 0;
    if (first) ask.paint();
    // The opening words are already in the page; add the controls and leave them be.
    const printed = left.querySelector('.story > h1');
    if (printed && !focus && first) {
      left.firstElementChild.append(...[...storyPanel().children].slice(2));
      ask.start();
      return;
    }
    left.replaceChildren(...(first ? [] : [el('h1.visually-hidden', {}, STORY[0].title)]), state.detail ? detailPanel() : storyPanel());
    left.scrollTop = 0;
    if (focus) left.querySelector('h2, h1')?.focus({ preventScroll: true });
    if (first) ask.start();
  };
  let last = -1;
  let turn = 0;
  function paintDates(force) {
    const jdn = day();
    if (jdn === last && !force) return;
    const rush = state.playing && state.speed > 800;
    last = jdn;
    turn = (turn + 1) % HEAVY.size;
    const due = [...HEAVY][turn]; // in a hurry, only one of the laborious ones per round
    arrange(jdn);
    if (!state.detail && state.step === 0) ask.paint();
    for (const cal of ALPHABETICAL) {
      const r = rows.get(cal.id);
      const word = state.body && dayFor(cal.id, state.body);
      if (!word && rush && HEAVY.has(cal.id) && cal.id !== due) continue;
      const s = word ? null : cal.show(jdn);
      const text = word || s.brief || s.main;
      if (text !== r.text) { r.date.textContent = text; r.text = text; }
      const st = standing(cal.id, jdn);
      r.row.classList.toggle('off', st !== '');
      r.row.classList.toggle('word', !!word);
      r.row.title = word ? `${WEEK_OF[cal.id].lang}` : st ? `${s.main} (${st})` : s.main;
    }
  }
  const paintRows = () => {
    for (const [id, { row }] of rows) {
      row.classList.toggle('dim', !state.show.has(id));
      row.classList.toggle('on', state.focus === id);
      row.classList.toggle('hover', state.hover?.ring?.id === id);
    }
  };
  /** Keep the row of whoever is speaking in sight, without moving the page. */
  const follow = () => {
    const host = $('#dates');
    if (host.scrollHeight <= host.clientHeight + 2 || host.matches(':hover')) return;
    const { row } = rows.get(state.focus);
    if (!row.isConnected) return;
    const a = row.getBoundingClientRect();
    const b = host.getBoundingClientRect();
    if (a.top < b.top + 30 || a.bottom > b.bottom - 8) host.scrollTo({ top: host.scrollTop + a.top - b.top - b.height / 2, behavior: reduced() ? 'auto' : 'smooth' });
  };
  listen((k) => {
    if (k.has('detail') || k.has('step') || (k.has('focus') && state.detail)) paintPanel(true);
    if (k.has('body')) paintDates(true);
    if (k.has('focus') || k.has('show') || k.has('hover')) paintRows();
    if (k.has('focus') || k.has('body')) follow();
  });
  paintPanel(false);
  paintRows();

  return {
    paintDates,
    /** Called when time has come to rest. */
    settle() { if (state.detail) { const t = left.scrollTop; paintPanel(false); left.scrollTop = t; } },
  };
}
