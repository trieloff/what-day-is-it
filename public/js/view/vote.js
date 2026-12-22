// What day of the month is it? One coin, one vote.

import { ORDER, BY_ID } from '../cal/index.js';
import { era } from '../data/about.js';
import { jdnToGregorian } from '../cal/math.js';
import { dayOfMonth } from '../cal/people.js';
import { moonPhase, newMoon, lunationAt } from '../astro.js';
import { group } from '../cal/solar.js';
import {
  svg, $, words, nth, typo,
} from '../ui.js';
import { openCalendar, gregorianLabel } from './stage.js';
import { coin } from './coin.js';

/**
 * Two ways to lay it out: days from left to right with the coins piled up, or, on a
 * phone, days from top to bottom with the coins in a row. `deep` is the number of
 * coins that fit before they have to overlap.
 */
const UPRIGHT = {
  size: 34.75, deep: 7, box: [1240, 277],
  day: (d) => ({ x: d * 38.75 - 19.4, y: 269 }),
  floor: { x1: 0, x2: 1201, y1: 247, y2: 247 },
  spot: (d, h) => [(d - 1) * 38.75 + 2, 245 - 34.75 - h],
  crown: (d, h) => ({ x: (d - 1) * 38.75 + 1, y: 245 - h - 4, width: 36.75, height: h + 34 }),
};
const UPENDED = {
  size: 23, deep: 12, box: [326, 31 * 25],
  day: (d) => ({ x: 25, y: d * 25 - 7.5 }),
  floor: { x1: 32, x2: 32, y1: 0, y2: 31 * 25 },
  spot: (d, h) => [38 + h, (d - 1) * 25 + 1],
  crown: (d, h) => ({ x: 0, y: (d - 1) * 25 - 0.5, width: h + 42, height: 26 }),
};
const MOON = ['islamic', 'attic', 'macedonian', 'babylonian', 'hebrew', 'hindu', 'tibetan', 'mongolian', 'chinese', 'korean', 'japanese'];

const WHY = {
  roman: 'counts down, not up', iso: 'has no months', eightday: 'has a market to go to', balinese: 'has ten answers', akan: 'has names, not numbers',
  aztec: 'has two answers', maya: 'has three answers', jd: 'has only the one number',
};

export function createVote() {
  const phone = matchMedia('(max-width: 720px)');
  let form = null;
  const root = svg('svg', { class: 'votes', role: 'img', 'aria-label': 'Coins piled up over the days of the month, one coin for each calendar. The result is given in words below.' });
  const axis = svg('g', { class: 'days-axis' });
  for (let d = 1; d <= 31; d += 1) axis.append(svg('text', {}, String(d)));
  const crown = svg('rect', { class: 'crown', rx: 8 });
  const floor = svg('line', { class: 'floor' });
  root.append(crown, floor, axis);
  const coins = new Map();
  for (const c of ORDER) {
    const k = coin(c.id);
    const title = svg('title', {});
    const g = svg('g', { class: 'vote-coin', 'data-id': c.id }, title, k);
    g.addEventListener('click', () => openCalendar(c.id, { scroll: true }));
    root.append(g);
    coins.set(c.id, { g, title, k });
  }
  $('#ballot').append(root);
  const result = $('#result');
  const abstain = $('#abstain');
  const put = (node, attrs) => Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, +v.toFixed(1)));
  function lay() {
    form = phone.matches ? UPENDED : UPRIGHT;
    root.setAttribute('viewBox', `0 0 ${form.box.join(' ')}`);
    root.classList.toggle('upended', form === UPENDED);
    put(floor, form.floor);
    [...axis.children].forEach((t, i) => put(t, form.day(i + 1)));
    coins.forEach(({ k }) => put(k, { width: form.size, height: form.size }));
  }
  let latest = null;
  phone.addEventListener('change', () => { lay(); if (latest !== null) paint(latest); });
  lay();

  function paint(jdn) {
    latest = jdn;
    const { y } = jdnToGregorian(jdn);
    const piles = Array.from({ length: 32 }, () => []);
    const out = [];
    for (const c of ORDER) {
      const d = dayOfMonth(c.id, jdn);
      const alive = era(c.id, y) === 0;
      const { g, title } = coins.get(c.id);
      g.classList.toggle('ghost', !alive);
      if (d === null || d > 31) { g.style.display = 'none'; if (alive) out.push([c, d]); continue; }
      g.style.display = '';
      title.textContent = `${c.name}: ${c.show(jdn).main}`;
      piles[d].push({ id: c.id, alive });
    }
    let best = 0;
    const count = piles.map((p) => p.filter((v) => v.alive).length);
    count.forEach((n, d) => { if (n > count[best]) best = d; });
    const winners = count.map((n, d) => [n, d]).filter(([n]) => n === count[best] && n > 0).map(([, d]) => d);
    piles.forEach((p, d) => {
      p.sort((a, b) => b.alive - a.alive);
      const step = Math.min(form.size, ((form.deep - 1) * form.size) / Math.max(1, p.length - 1));
      p.forEach((v, i) => {
        const [x, y2] = form.spot(d, i * step);
        coins.get(v.id).g.style.transform = `translate(${x.toFixed(1)}px, ${y2.toFixed(1)}px)`;
      });
    });
    const total = count.reduce((a, b) => a + b, 0);
    axis.querySelectorAll('text').forEach((t, i) => t.classList.toggle('won', winners.includes(i + 1)));
    crown.style.display = winners.length === 1 ? '' : 'none';
    if (winners.length === 1) put(crown, form.crown(best, Math.min(piles[best].length, form.deep) * form.size));
    if (!total) { result.textContent = 'Nobody with days in their months was in office yet. The question lapses.'; abstain.textContent = ''; return; }
    const g = jdnToGregorian(jdn).d;
    const many = (n) => `${words(n)} ${n === 1 ? 'vote' : 'votes'}`;
    const lead = winners.length > 1
      ? `On ${gregorianLabel(jdn)} there is a tie between the ${winners.map(nth).join(' and the ')}, with ${many(count[best])} each out of ${words(total)}.`
      : `On ${gregorianLabel(jdn)} the ${nth(best)} wins with ${many(count[best])} out of ${words(total)}.`;
    const expected = winners.includes(g) || era('gregorian', y) !== 0 ? '' : ` The ${nth(g)}, which you may have been expecting, gets ${words(count[g])}.`;
    // how the Moon's party voted
    const party = MOON.filter((id) => era(id, y) === 0).map((id) => dayOfMonth(id, jdn)).sort((a, b) => a - b);
    const wraps = party.length && party[party.length - 1] - party[0] > 15;
    const age = Math.floor(jdn - newMoon(lunationAt(jdn)));
    const bloc = party.length > 1 && !wraps
      ? ` The Moon’s party says ${party[0] === party[party.length - 1] ? `the ${nth(party[0])}` : `the ${nth(party[0])} to the ${nth(party[party.length - 1])}`}, the Moon being ${words(Math.max(0, age)).replace('none', 'no')} days old${Math.abs(moonPhase(jdn) - 180) < 14 ? ' and full' : ''}.`
      : party.length > 1 ? ' The Moon’s party is split between the end of one month and the beginning of the next.' : '';
    result.textContent = lead + expected + bloc;
    const say = out.map(([c, d]) => (d ? `${c.name} says the ${group(d)}${nth(d).replace(/^\d+/, '')}, which has been ruled invalid` : `${c.name} ${WHY[c.id]}`));
    abstain.textContent = say.length ? typo(`Not counted: ${say.join('; ')}.`) : '';
  }
  return paint;
}
