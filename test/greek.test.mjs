// The Greeks: what somebody wrote down at the time, the days counted backwards, and the Games.
//
// A program that computes the Moon cannot agree with magistrates who moved their months about, nor to
// the day with astronomers who filed theirs in cycles of nineteen years. Three days is the most that
// any of these is off, and the month is the right one except where it says so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BY_ID, feastsBetween, segments } from '../public/js/cal/index.js';
import { atticDay, HESIOD } from '../public/js/cal/greek.js';
import { gregorianToJdn as G, julianToJdn as J, mod } from '../public/js/cal/math.js';
import { greek } from '../public/js/cal/numerals.js';
import { juneSolstice } from '../public/js/astro.js';

const { attic, macedonian, babylonian } = BY_ID;
const name = (cal, jdn) => cal.seg(jdn).name;

// --------------------------------------------------------------- Athens
const RECORD = [ // astronomical years: −431 is 432 BC
  ['Meton watches the solstice (Diodorus XII 36)', J(-431, 6, 27), 'Skirophorion', 13],
  ['the truce of 423 BC (Thucydides IV 118)', J(-422, 3, 24), 'Elaphebolion', 14],
  ['the peace of Nicias (Thucydides V 19)', J(-420, 4, 11), 'Elaphebolion', 25],
  ['the Moon covers a star in the Scorpion (Ptolemy VII 3)', J(-294, 12, 21), 'Poseideon', 25],
  ['the Moon touches Spica (Ptolemy VII 3)', J(-282, 11, 9), 'Pyanepsion', 25],
  ['Proclus dies (Marinus 36)', J(485, 4, 17), 'Mounichion', 17],
];
for (const [what, jdn, month, day] of RECORD) {
  test(`attic: ${what}, ${day} ${month}`, () => {
    assert.equal(name(attic, jdn), month);
    const off = attic.fields(jdn).d - day;
    assert.ok(Math.abs(off) <= 3, `${off} days`);
  });
}
test('attic: two more nights of Timocharis, whose leap months fell elsewhere', () => {
  for (const [jdn, day, theirs, ours] of [[J(-293, 3, 10), 15, 'Elaphebolion', 'Anthesterion'], [J(-282, 1, 30), 8, 'Anthesterion', 'Gamelion']]) {
    assert.equal(attic.fields(jdn).d, day - 1, theirs);
    assert.equal(name(attic, jdn), ours, theirs);
  }
});
test('attic: the year begins with the first crescent after the solstice, seven leap months in nineteen years', () => {
  const months = segments(attic, G(1900, 7, 20), G(2033, 7, 20));
  for (const s of months.filter((x) => x.first)) {
    const y = s.y - 776;
    const wait = s.start - juneSolstice(y);
    assert.ok(wait > 0 && wait < 31, `Hekatombaion of ${y} comes ${wait} days after the solstice`);
  }
  assert.equal(months.filter((s) => s.leap).length, 49); // seven times nineteen years
  assert.ok(months.filter((s) => s.leap).every((s) => s.name === 'Poseideon II'));
});
test('attic: the last ten days are counted down, and a short month skips the second', () => {
  const of = (len) => Array.from({ length: len }, (_, i) => atticDay(i + 1, len)[0]);
  const [long, short] = [of(30), of(29)];
  assert.equal(new Set(long).size, 30);
  assert.equal(long[27], 'trite phthinontos'); // the day Alexander put in the place of the thirtieth
  assert.deepEqual([long[0], long[1], long[19], long[20], long[21]], ['noumenia', 'deutera histamenou', 'dekate protera', 'dekate hystera', 'enate phthinontos']);
  assert.deepEqual([long[29], short[28]], ['hene kai nea', 'hene kai nea']);
  assert.deepEqual(long.filter((d) => !short.includes(d)), ['deutera phthinontos']);
  assert.ok(Object.keys(HESIOD).every((d) => d >= 1 && d <= 30));
});

// ------------------------------------------------------------- Olympia
const gamesBetween = (from, to) => feastsBetween(attic, from, to).filter((f) => f.name === 'Olympic Games').map((f) => f.day);
test('attic: Games every four years from 776 BC, after 49 months or after 50', () => {
  const days = gamesBetween(J(-775, 1, 1), J(394, 1, 1));
  assert.equal(days.length, 293); // the last were those of 393
  const gaps = days.slice(1).map((d, i) => Math.round((d - days[i]) / 29.530589));
  assert.deepEqual([...new Set(gaps)].sort(), [49, 50]);
  for (const d of days) {
    const { y } = attic.seg(d);
    assert.equal(mod(y, 4), 1);
    assert.ok(d - J(y - 776, 7, 1) < 65, `the Games of year ${y} fall ${d - J(y - 776, 7, 1)} days after 1 July`);
  }
});
test('attic: Tokyo opened the evening before, and Athens in 1896 was a year early', () => {
  assert.deepEqual(gamesBetween(G(2021, 1, 1), G(2022, 1, 1)), [G(2021, 7, 24)]);
  assert.match(attic.show(G(2021, 7, 24)).main, /Ol\. 700\.1$/);
  assert.deepEqual(gamesBetween(G(1896, 1, 1), G(1897, 1, 1)), []);
  assert.equal(gamesBetween(G(1897, 1, 1), G(1898, 1, 1)).length, 1);
});

// ------------------------------------------------------------ Macedonia
test('macedonian: Alexander dies at the end of Daisios', () => {
  const f = macedonian.fields(J(-322, 6, 11));
  assert.equal(name(macedonian, J(-322, 6, 11)), 'Daisios');
  assert.ok(Math.abs(f.d - 28) <= 1); // the 28th in the diary, the 29th in Babylon
  assert.equal(babylonian.show(J(-322, 6, 11)).main.split(',')[0], '29 Ayyaru');
});
test('macedonian: the era begins in the autumn of 312 BC, half a year before Babylon’s', () => {
  assert.equal(macedonian.show(J(-311, 10, 7)).main, '1 Dios, 1 SE');
  const months = segments(macedonian, G(2000, 1, 1), G(2040, 1, 1));
  for (const s of months) {
    const b = babylonian.seg(s.start);
    assert.deepEqual([s.start, s.end, s.leap], [b.start, b.end, b.leap]);
    assert.equal(s.y - b.y, s.m <= 6 ? 1 : 0, `${s.name} ${s.y}`);
  }
});
test('macedonian: a horoscope from Dura, 9 Panemos 487, by when the East was a month behind', () => {
  const jdn = J(176, 7, 3);
  const f = macedonian.fields(jdn);
  assert.equal(f.y, 487);
  assert.ok(Math.abs(f.d - 9) <= 1);
  assert.match(macedonian.show(jdn).sub[1], /say Panemos$/);
});

// ------------------------------------------------------------- numerals
test('greek numerals run the way the coins have them, small end first', () => {
  const want = { 1: 'Α', 6: 'Ϝ', 12: 'ΒΙ', 30: 'Λ', 90: 'Ϙ', 161: 'ΑΞΡ', 487: 'ΖΠΥ', 900: 'Ϡ', 2338: 'ΗΛΤ͵Β' };
  for (const [n, s] of Object.entries(want)) assert.equal(greek(+n), s, n);
});
