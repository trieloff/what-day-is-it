// What the page asks of every calendar, and the sums it does with the answers.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ORDER, BY_ID } from '../public/js/cal/index.js';
import { gregorianToJdn as G, weekday, MIN_JDN, MAX_JDN } from '../public/js/cal/math.js';
import { nextBirthday, dayOfMonth } from '../public/js/cal/people.js';
import { ABOUT, BODIES, FOLLOWS, era } from '../public/js/data/about.js';
import { EMBLEM, SIGN } from '../public/js/data/emblems.js';
import { FACTS, MOMENTS } from '../public/js/data/facts.js';
import { LANES, LINKS, LANE_BY_ID } from '../public/js/data/lineage.js';
import { STORY } from '../public/js/data/story.js';
import { WEEK_OF, RULERS, dayFor, rules, ownWeek } from '../public/js/data/week.js';
import { beads } from '../public/js/rings.js';
import { earthLonFast } from '../public/js/astro.js';
import { words } from '../public/js/ui.js';

const IDS = ORDER.map((c) => c.id);
const sorted = (a) => [...a].sort();
const source = (f) => fs.readFileSync(new URL(`../public/js/${f}`, import.meta.url), 'utf8');
const listIn = (f, name) => [...new RegExp(`const ${name} = (?:new Set\\()?\\[([^\\]]+)\\]`).exec(source(f))[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]);

test('every calendar has a description, a coin, and a lane in the family', () => {
  assert.equal(IDS.length, 38);
  const bodies = BODIES.map((b) => b.id);
  assert.deepEqual(sorted(Object.keys(ABOUT)), sorted(IDS));
  for (const id of IDS) {
    const a = ABOUT[id];
    assert.ok(a.follows in FOLLOWS, `${id} follows ${a.follows}`);
    assert.ok(a.sky.length && a.sky.every((b) => bodies.includes(b)), `${id} looks up at ${a.sky}`);
    for (const k of ['at', 'use', 'how', 'odd']) assert.ok(a[k]?.length > 5, `${id} has no «${k}»`);
    assert.ok(a.span.length === 2 && (a.span[1] === null || a.span[1] > a.span[0]), `${id} was in use ${a.span}`);
    assert.ok(EMBLEM[id], `${id} has no emblem`);
    assert.ok(LANE_BY_ID[id], `${id} has no lane`);
  }
  for (const b of bodies) assert.ok(b in SIGN, `${b} has no sign`);
  for (const l of LINKS) assert.ok(LANE_BY_ID[l.from] && LANE_BY_ID[l.to], `${l.from} to ${l.to}`);
  assert.equal(new Set(LANES.map((l) => l.id)).size, LANES.length);
});
test('their number is the same wherever it is written out', () => {
  const root = new URL('../', import.meta.url);
  const count = /\b((?:twenty|thirty|forty|fifty)(?:-\w+)?) (?:\w+ )?(?:calendars?|dates|tiles)\b/gi;
  for (const [file, times] of [['public/index.html', 8], ['public/404.html', 1], ['README.md', 3], ['package.json', 1], ['public/js/cal/index.js', 1], ['public/js/view/stage.js', 1], ['public/js/view/sections.js', 1]]) {
    const text = fs.readFileSync(new URL(file, root), 'utf8').replace(/&#8209;/g, '-').replace(/\s+/g, ' ');
    const said = [...text.matchAll(count)].map((m) => m[1].toLowerCase());
    assert.deepEqual(said, Array(times).fill(words(IDS.length)), file);
  }
});
test('the question goes round to everybody, and the mosaic comes out even', () => {
  assert.deepEqual(sorted(listIn('view/ask.js', 'ROUND')), sorted(IDS));
  assert.deepEqual(sorted(listIn('view/sections.js', 'WALL')), sorted(IDS));
  const squares = IDS.length + listIn('view/sections.js', 'WIDE').length + listIn('view/sections.js', 'TALL').length;
  for (const columns of [2, 4, 6, 8]) assert.equal(squares % columns, 0, `${squares} squares in ${columns} columns`);
});
test('the story and the oddities refer to calendars and days that exist', () => {
  for (const s of STORY) {
    assert.ok(IDS.includes(s.focus), s.title);
    if (s.show !== 'all') assert.ok(s.show.includes(s.focus) && s.show.every((id) => IDS.includes(id)), s.title);
  }
  for (const f of FACTS) {
    for (const id of f.with || []) assert.ok(IDS.includes(id), `${f.title}: ${id}`);
    if (f.go !== undefined) assert.ok(f.go >= MIN_JDN && f.go <= MAX_JDN && f.label, f.title);
    if (f.img) assert.ok(fs.existsSync(new URL(`../public/img/${f.img[0]}.webp`, import.meta.url)) && f.img[3], f.title);
    assert.ok(f.src?.length, f.title);
  }
  for (const m of MOMENTS) assert.ok(m.jdn >= MIN_JDN && m.jdn <= MAX_JDN, m.label);
});

// ------------------------------------------------------------- the week
test('week: seven names each, and as many days for Mars as the page says', () => {
  for (const [id, w] of Object.entries(WEEK_OF)) {
    assert.ok(BY_ID[id], id);
    assert.equal(new Set(w.names).size, 7, id);
  }
  const naming = (b) => IDS.filter((id) => dayFor(id, b)).length;
  assert.deepEqual(RULERS.map(naming), [19, 18, 18, 18, 18, 16, 18]);
  assert.equal(dayFor('japanese', 'mars'), 'kayōbi');
  assert.equal(dayFor('icelandic', 'mars'), null); // the bishop saw to that
  assert.equal(dayFor('egyptian', 'mars'), null);
});
test('week: 22 December 2026 belongs to Mars, except where it does not', () => {
  const jdn = G(2026, 12, 22);
  const agree = IDS.filter((id) => dayFor(id, 'mars') && rules(id, 'mars', jdn));
  const not = IDS.filter((id) => dayFor(id, 'mars') && !rules(id, 'mars', jdn));
  assert.equal(agree.length, 15);
  assert.deepEqual(sorted(not), ['fixed', 'mars', 'pataphysical']);
  assert.ok(not.every(ownWeek));
});
test('week: the beads fall on that day, and on no other', () => {
  const today = G(2026, 12, 22);
  const of = beads('jupiter', today);
  const at = new Map();
  for (let d = today - 183; d < today + 183; d += 1) at.set(earthLonFast(d), d);
  assert.deepEqual(of('egyptian'), []);
  for (const id of ['gregorian', 'balinese', 'fixed', 'mars']) {
    const days = of(id).map((lon) => at.get(lon));
    assert.ok(days.length > 45 && days.length < 58, `${id}: ${days.length}`);
    for (const d of days) assert.ok(rules(id, 'jupiter', d), `${id} on ${d}`);
  }
  assert.ok(of('gregorian').every((lon) => weekday(at.get(lon)) === 3));
  assert.equal(beads('sirius', today), null);
});

// ------------------------------------------------------------- the vote
test('vote: on 22 December 2026 the 13th wins with five out of twenty', () => {
  const jdn = G(2026, 12, 22);
  const say = {};
  for (const id of IDS.filter((x) => era(x, 2026) === 0)) { const d = dayOfMonth(id, jdn); if (d !== null && d <= 31) (say[d] ??= []).push(id); }
  assert.deepEqual(sorted(say[13]), ['coptic', 'ethiopian', 'hindu', 'mongolian', 'tibetan']);
  assert.deepEqual(sorted(say[14]), ['chinese', 'japanese', 'korean']);
  assert.deepEqual(sorted(say[22]), ['ce', 'cherokee', 'gregorian', 'pataphysical']);
  assert.equal(Object.values(say).flat().length, 20);
});

// -------------------------------------------------------- the birthdays
test('birthdays: the ones that can be looked up', () => {
  const now = G(2026, 12, 22);
  const next = (id, y, m, d) => nextBirthday(BY_ID[id], G(y, m, d), now);
  assert.equal(next('gregorian', 1815, 12, 10), G(2027, 12, 10));
  assert.equal(next('gregorian', 1990, 12, 22), now);
  assert.equal(next('gregorian', 2000, 2, 29), G(2027, 2, 28));
  assert.equal(next('julian', 1990, 1, 7), G(2027, 1, 7)); // Christmas on Mount Athos
  assert.equal(next('hebrew', 2000, 3, 10), G(2027, 3, 12)); // 3 Adar II, eleven days before Purim
  assert.equal(next('chinese', 2000, 2, 5), G(2027, 2, 6)); // born at New Year
  assert.equal(next('korean', 2000, 2, 5), G(2027, 2, 7)); // the same, a day later, that once
  assert.equal(next('french', 1994, 9, 23), G(2027, 9, 23)); // 1 Vendémiaire, equinox in the morning both times
  assert.equal(next('jd', 2000, 1, 1), null);
});
test('birthdays: the same day of the same month, within the year', () => {
  const now = G(2026, 12, 22);
  for (const c of ORDER) {
    for (let born = 2430000; born < now; born += 1487) {
      const d = nextBirthday(c, born, now);
      if (d === null) continue;
      assert.ok(d >= now && d <= now + (c.id === 'mars' ? 700 : 400), `${c.id}, born ${born}: ${d - now} days`);
      if (['balinese', 'maya', 'aztec'].includes(c.id)) { assert.equal((d - born) % (c.id === 'balinese' ? 210 : 260), 0, c.id); continue; }
      const [a, b] = [c.seg(born), c.seg(d)];
      assert.ok(d - b.start === born - a.start || d === b.end - 1, `${c.id}, born ${born}: day ${born - a.start} became ${d - b.start}`);
    }
  }
});
