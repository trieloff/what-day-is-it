// One date of birth, thirty-eight opinions about it. All of it is worked out here;
// nothing is sent, and nothing is kept.

import { travel, todayJdn } from '../store.js';
import { ORDER, BY_ID } from '../cal/index.js';
import { gregorianToJdn, jdnToGregorian, mod, weekday, clampJdn } from '../cal/math.js';
import { tonalli, akanDay } from '../cal/counts.js';
import { ANIMALS } from '../cal/eastasian.js';
import { burmese } from '../cal/odd.js';
import { nextBirthday } from '../cal/people.js';
import { group } from '../cal/solar.js';
import { ABOUT } from '../data/about.js';
import { patron } from '../data/republic.js';
import {
  el, $, words, upper, dayName, away,
} from '../ui.js';
import { gregorianLabel, openCalendar } from './stage.js';
import { coin } from './coin.js';

const LENDERS = [
  ['Ada Lovelace', '1815-12-10'], ['Johannes Kepler', '1572-01-06'], ['Frida Kahlo', '1907-07-06'], ['Kofi Annan', '1938-04-08'],
];
const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const TONAL = ['Crocodile', 'Wind', 'House', 'Lizard', 'Serpent', 'Death', 'Deer', 'Rabbit', 'Water', 'Dog', 'Monkey', 'Grass', 'Reed', 'Jaguar', 'Eagle', 'Vulture', 'Movement', 'Flint', 'Rain', 'Flower'];
const AKAN = { 1: ['Kwaku', 'Akua'], 2: ['Yaw', 'Yaa'], 3: ['Kofi', 'Afua'], 4: ['Kwame', 'Ama'], 5: ['Kwasi', 'Akosua'], 6: ['Kwadwo', 'Adwoa'], 7: ['Kwabena', 'Abena'] };

const full = (a, b) => { // completed years between two sets of fields
  const n = b.y - a.y;
  return b.m > a.m || (b.m === a.m && b.d >= a.d) ? n : n - 1;
};

export function createYou() {
  const form = $('#born');
  const input = $('#born-date');
  const host = $('#born-answer');
  const borrow = $('#borrow');
  LENDERS.forEach(([name, date], i) => borrow.append(i ? ', ' : '', el('button', { type: 'button', on: { click: () => { input.value = date; answer(name); } } }, name)));
  borrow.append('.');
  // until somebody asks, one of the four stands in
  const [stand, was] = LENDERS[0];
  const [y0, m0, d0] = was.split('-').map(Number);
  host.replaceChildren(...tell(gregorianToJdn(y0, m0, d0), todayJdn(), stand));

  function answer(who = null) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.value);
    if (!m || !input.checkValidity()) return;
    const born = clampJdn(gregorianToJdn(+m[1], +m[2], +m[3]));
    const now = todayJdn();
    host.replaceChildren(...(born > now ? [el('p.big', {}, 'You have not been born yet. Come back later; the calendars will still be here.')] : tell(born, now, who)));
  }

  function tell(born, now, who) {
    const n = now - born;
    const you = who || 'You';
    const g0 = jdnToGregorian(born);
    const g1 = jdnToGregorian(now);
    const age = full(g0, g1);
    const parts = [];

    // ------------------------------------------------ how many birthdays
    const when = new Map();
    for (const c of ORDER) {
      const d = nextBirthday(c, born, now);
      if (d === null || d >= now + 365) continue;
      if (!when.has(d)) when.set(d, []);
      when.get(d).push(c.id);
    }
    const days = [...when.entries()].sort((a, b) => a[0] - b[0]);
    parts.push(el('p.big', {}, `${you} ${who ? 'has' : 'have'} ${words(days.length)} birthdays in the next twelve months.`));
    parts.push(el('ol.cakes', {}, days.map(([d, ids]) => {
      const g = jdnToGregorian(d);
      return el('li', { className: d === now ? 'now' : '' }, el('button', { type: 'button', title: `Show ${gregorianLabel(d)} on the dial`, on: { click: () => { openCalendar(ids[0], { scroll: true }); travel(d); } } },
        el('b', {}, String(g.d)), el('span.month', {}, gregorianLabel(d).replace(/^\d+ /, '')),
        el('span.who-says', {}, ids.map((id) => coin(id)), el('span', {}, listed(ids.map((id) => BY_ID[id].name)))), el('small', {}, away(d - now))));
    })));

    // ------------------------------------------------------ how old, really
    const isl = full(BY_ID.islamic.fields(born), BY_ID.islamic.fields(now));
    const martian = Math.floor(n / ABOUT.mars.year);
    const nextK = Math.ceil((n + 1) / 1000) * 1000;
    const row = (id, value, text) => el('li', {}, coin(id, 'big'), el('div', {}, el('b', {}, value), el('span', { html: text })));
    parts.push(el('h3', {}, who ? `How old would ${who} be?` : 'How old are you?'));
    parts.push(el('ul.cards', {},
      row('gregorian', String(age), 'by the usual count.'),
      isl !== age && row('islamic', String(isl), 'in Mecca, where the years are eleven days shorter.'),
      row('korean', String(g1.y - g0.y + 1), 'in Korea, until June 2023. One was born aged one, and everybody turned a year older on New Year’s Day.'),
      row('mars', String(martian), `on Mars. ${n >= 687 ? 'Patience is a virtue there' : 'The first birthday is a long way off'}.`),
      row('jd', group(n), `days. Number ${group(nextK)} falls on ${gregorianLabel(born + nextK)}.`)));

    // ------------------------------------------------------------- names
    const a = AKAN[akanDay(born).s];
    const [day, , beast, planet] = burmese(born);
    const cy = BY_ID.chinese.fields(born).gy;
    const k = mod(cy - 4, 60);
    const t = tonalli(born);
    const f = BY_ID.french.fields(born);
    const [fr, en] = patron(f.m, f.d);
    const wed = weekday(born) === 2;
    parts.push(el('h3', {}, who ? 'And who was that, exactly?' : 'And who are you, exactly?'));
    parts.push(el('ul.cards', {},
      row('akan', `${a[0]} or ${a[1]}`, `in Kumasi, for having arrived on a ${dayName(born)}.`),
      row('eightday', upper(wed ? 'elephant' : beast.replace(/ with tusks/, '')), wed ? 'in Mandalay: with tusks if it was before noon, without if it was after.' : `in Mandalay. ${day}’s children belong to ${planet}.`),
      row('chinese', ANIMALS[k % 12], `in China, made of ${ELEMENTS[Math.floor((k % 10) / 2)]}.`),
      row('aztec', `${t.n} ${TONAL[t.s]}`, 'in Tenochtitlan, where that would also have been the name.'),
      row('french', upper(en), `in the Republic, where ${f.m > 12 ? 'the last days of the year honored ideas' : `${f.d} ${BY_ID.french.seg(born).name} had no saint but a ${f.d % 10 === 0 ? 'tool' : f.d % 5 === 0 ? 'beast' : 'product of the soil'}`}: <i>${fr.toLowerCase()}.</i>`),
      row('balinese', BY_ID.balinese.show(born).brief.replace(/,.*/, ''), 'in Bali, where the day comes round every 210 days and is celebrated each time.')));
    parts.push(el('button.main', { type: 'button', on: { click: () => { openCalendar('gregorian', { scroll: true }); travel(born); } } }, `Take the dial to ${gregorianLabel(born)}`));
    return parts;
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); answer(); });
  input.addEventListener('change', () => answer());
  return { settle() {} };
}
const listed = (a) => (a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : `${a.slice(0, -1).join(', ')}, and ${a[a.length - 1]}`);
