// «What day is it?» asked round the world, one calendar after another. The ring of
// whoever is answering opens on the dial.

import { state, set, listen, day, todayJdn, travelling, hush } from '../store.js';
import { BY_ID } from '../cal/index.js';
import { ABOUT, era } from '../data/about.js';
import { jdnToGregorian } from '../cal/math.js';
import { el, svg, reduced, loose } from '../ui.js';
import { coin } from './coin.js';

/** In the order they are asked: neighbours on the dial should not answer one after another. */
const ROUND = ['ethiopian', 'hebrew', 'september', 'tamil', 'attic', 'chinese', 'mars', 'persian', 'julian', 'macedonian', 'mongolian', 'fixed', 'islamic', 'coptic',
  'jd', 'japanese', 'pataphysical', 'balinese', 'tibetan', 'cherokee', 'maya', 'hindu', 'swedish', 'akan', 'korean', 'iso',
  'eightday', 'armenian', 'bengali', 'soviet', 'egyptian', 'aztec', 'icelandic', 'babylonian', 'french', 'roman', 'ce', 'gregorian'];
const EVERY = 5200;

/** «In Addis Ababa it is» */
export const where = (id, jdn) => `${ABOUT[id].at} ${verb(id, jdn)}`;
function verb(id, jdn) {
  const now = todayJdn();
  const a = ABOUT[id];
  if (jdn === now && a.says) return a.says;
  if (!a.waiting && era(id, jdnToGregorian(jdn).y) !== 0) return jdn < now ? 'it would have been' : 'it would be';
  return jdn === now ? 'it is' : jdn < now ? 'it was' : 'it will be';
}

export function createAsk({ open }) {
  let at = 0;
  let running = !reduced();
  let timer = 0;
  let held = false; // the reader is looking at the answer, or pointing at it

  const face = el('span.face');
  const place = el('span');
  const place0 = el('p.where', {}, face, place);
  const native = el('span.native', { translate: 'no' });
  const main = el('span.main-date', { translate: 'no' });
  const reply = el('button.reply', { type: 'button', on: { click: () => open(ROUND[at]) } }, native, main);
  const answer = el('div.answer', {}, place0, reply);
  const pause = el('button.round', { type: 'button', on: { click: () => { running = !running; paintPause(); plan(); } } });
  const node = el('div.asking', {}, answer, pause);
  const elsewhere = el('button.quiet', { type: 'button', title: 'Ask another calendar', on: { click: () => next(true) } }, 'Elsewhere?');

  function paintPause() {
    pause.replaceChildren(svg('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, svg('path', { d: running ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M4 2.5v11l9.5-5.5z' })));
    pause.ariaLabel = running ? 'Stop asking round' : 'Keep asking round';
    pause.title = pause.ariaLabel;
  }
  /** Write the present answer for the present day. */
  function paint() {
    const id = ROUND[at];
    const jdn = day();
    const s = BY_ID[id].show(jdn);
    place.textContent = where(id, jdn);
    native.className = `native n-${id}`;
    native.textContent = loose(s.native || '');
    native.dir = s.rtl ? 'rtl' : 'ltr';
    native.hidden = !s.native;
    reply.classList.toggle('hangs', id === 'mongolian');
    main.textContent = s.main;
    main.classList.toggle('alone', !s.native && s.main.length < 40);
    reply.title = `More about the ${BY_ID[id].name} calendar`;
  }
  function turnTo(i, loud) {
    at = (i + ROUND.length) % ROUND.length;
    const change = () => { face.replaceChildren(coin(ROUND[at])); paint(); };
    if (reduced() || !answer.isConnected || !place.textContent) change();
    else {
      answer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }).onfinish = () => {
        change();
        answer.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
      };
    }
    hush.on = !loud;
    set({ focus: ROUND[at] });
  }
  const next = (loud) => { turnTo(at + 1, loud); plan(); };
  const idle = () => running && !held && state.step === 0 && !state.detail && !state.body && !state.playing && !state.hover && !document.hidden && node.isConnected && !travelling();
  function plan() {
    clearTimeout(timer);
    timer = setTimeout(() => { if (idle()) turnTo(at + 1, false); plan(); }, EVERY);
  }
  for (const n of [node, elsewhere]) {
    ['pointerenter', 'focusin'].forEach((e) => n.addEventListener(e, () => { held = true; }));
    ['pointerleave', 'focusout'].forEach((e) => n.addEventListener(e, () => { held = false; }));
  }
  listen((k) => {
    // somebody has opened a ring by hand; the round resumes from there
    if (k.has('focus') && ROUND[at] !== state.focus && state.step === 0) { at = ROUND.indexOf(state.focus); face.replaceChildren(coin(ROUND[at])); paint(); }
  });
  paintPause();
  return {
    node,
    next: elsewhere,
    paint,
    start() { if (!face.firstChild) { turnTo(state.focus === 'gregorian' ? 0 : ROUND.indexOf(state.focus), false); plan(); } },
  };
}
