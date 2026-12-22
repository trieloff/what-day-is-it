// The ten that came later: Tamil, Mongolian, and the reformers, rebels, and Mars,
// each against somebody else's table.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BY_ID, feastsBetween, segments, step } from '../public/js/cal/index.js';
import { gregorianToJdn, jdnToGregorian, julianToJdn, gregorianLeap, mod } from '../public/js/cal/math.js';
import { marsSolDate, darianFromSol, marsSeason, POMPEII, FIVE } from '../public/js/cal/odd.js';

const load = (f) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}.json`, import.meta.url), 'utf8'));
const G = gregorianToJdn;
const iso = (j) => { const g = jdnToGregorian(j); return `${String(g.y).padStart(4, '0')}-${String(g.m).padStart(2, '0')}-${String(g.d).padStart(2, '0')}`; };
const main = (id, j) => BY_ID[id].show(j).main.replace(/\u202f/g, ',');

// ---------------------------------------------------------------- Tamil
test('tamil: 517 days against the Lisp program, sunset at Chennai', () => {
  let near = 0;
  for (const [rd, y, m, d] of load('tamil')) {
    const f = BY_ID.tamil.fields(rd + 1721425);
    if (f.y === y && f.m === m && f.d === d) continue;
    // Two ingresses fall so close to sunset that the ephemerides disagree about which came first.
    assert.deepEqual([f.y, f.m, Math.abs(f.d - d)], [y, m, 1], `day ${rd}`);
    near += 1;
  }
  assert.ok(near <= 2, `${near} differences`);
});
test('tamil: New Year, Pongal, and the sixty-year names as printed', () => {
  for (const y of [2024, 2025, 2026, 2027]) assert.deepEqual([BY_ID.tamil.fields(G(y, 4, 14)).m, BY_ID.tamil.fields(G(y, 4, 14)).d], [1, 1], `Puttāṇṭu ${y}`);
  assert.equal(main('tamil', G(2026, 12, 16)), '1 Mārgaḻi, Parābhava');
  assert.equal(BY_ID.tamil.fields(G(1987, 5, 1)).name, 1); // 1987–88 is Prabhava
  assert.equal(BY_ID.tamil.fields(G(2025, 5, 1)).name, 39);
});

// ------------------------------------------------------------ Mongolian
const TSAGAAN = `2000-02-06 2001-02-24 2002-02-13 2003-02-02 2004-02-21 2005-02-09 2006-01-30 2007-02-18 2008-02-08 2009-02-25
  2010-02-14 2011-02-03 2012-02-22 2013-02-11 2014-01-31 2015-02-19 2016-02-09 2017-02-27 2018-02-16 2019-02-05
  2020-02-24 2021-02-12 2022-02-02 2023-02-21 2024-02-10 2025-03-01 2026-02-18 2027-02-07 2028-02-26 2029-02-14 2030-02-03`.split(/\s+/);
test('mongolian: thirty-one New Years from Janson, table 9', () => {
  const got = feastsBetween(BY_ID.mongolian, G(2000, 1, 1), G(2030, 12, 31)).filter((f) => f.name === 'Tsagaan Sar').map((f) => iso(f.day));
  assert.deepEqual(got, TSAGAAN);
});
test('tibetan: thirty-one New Years from Janson, table 9', () => {
  const LOSAR = `2000-02-06 2001-02-24 2002-02-13 2003-03-03 2004-02-21 2005-02-09 2006-02-28 2007-02-18 2008-02-07 2009-02-25
    2010-02-14 2011-03-05 2012-02-22 2013-02-11 2014-03-02 2015-02-19 2016-02-09 2017-02-27 2018-02-16 2019-02-05
    2020-02-24 2021-02-12 2022-03-03 2023-02-21 2024-02-10 2025-02-28 2026-02-18 2027-02-07 2028-02-26 2029-02-14 2030-03-05`.split(/\s+/);
  const got = feastsBetween(BY_ID.tibetan, G(2000, 1, 1), G(2030, 12, 31)).filter((f) => f.name === 'Losar').map((f) => iso(f.day));
  assert.deepEqual(got, LOSAR);
});
test('mongolian: leap months from Janson, table 7', () => {
  const got = segments(BY_ID.mongolian, G(2000, 3, 1), G(2020, 1, 20)).filter((s) => s.leap).map((s) => [s.y, s.m]);
  assert.deepEqual(got, [[2000, 8], [2003, 4], [2006, 1], [2008, 9], [2011, 6], [2014, 2], [2016, 11], [2019, 7]]);
});
test('mongolian: doubled and skipped days of 2012 from Janson, table 8', () => {
  const want = { 1: [4, -20], 2: [8, -13], 3: [-17], 4: [2, -11], 5: [-14, 28], 6: [-6], 7: [-9, 25], 8: [-2], 9: [-6, 20, -29], 10: [], 11: [-4, 12, -28], 12: [15, -22] };
  const got = {};
  for (const s of segments(BY_ID.mongolian, G(2012, 2, 22), G(2013, 2, 10))) {
    const seen = {};
    for (let j = s.start; j < s.end; j += 1) { const { d } = BY_ID.mongolian.fields(j); seen[d] = (seen[d] || 0) + 1; }
    got[s.m] = Array.from({ length: 30 }, (_, i) => i + 1).filter((d) => seen[d] !== 1).map((d) => (seen[d] ? d : -d));
  }
  assert.deepEqual(got, want);
});

// -------------------------------------------------------------- Swedish
test('swedish: a month of thirty days, and one of seventeen', () => {
  assert.equal(main('swedish', julianToJdn(1700, 2, 28)), '28 februari 1700');
  assert.equal(main('swedish', julianToJdn(1700, 2, 29)), '1 mars 1700');
  assert.equal(iso(julianToJdn(1712, 2, 29)), '1712-03-11');
  assert.equal(main('swedish', G(1712, 3, 11)), '30 februari 1712');
  assert.equal(main('swedish', G(1712, 3, 12)), '1 mars 1712');
  assert.equal(main('swedish', G(1753, 2, 28)), '17 februari 1753');
  assert.equal(main('swedish', G(1753, 3, 1)), '1 mars 1753');
  const len = (j) => { const s = BY_ID.swedish.seg(j); return s.end - s.start; };
  assert.deepEqual([len(G(1700, 2, 20)), len(G(1712, 3, 1)), len(G(1753, 2, 20)), len(G(1704, 3, 1))], [28, 30, 17, 29]);
  assert.equal(segments(BY_ID.swedish, G(1712, 1, 12), G(1713, 1, 12)).reduce((n, s) => n + (s.y === 1712 ? s.end - s.start : 0), 0), 367);
});

// ------------------------------------------------------- Eastman Kodak
test('fixed: month boundaries from the published table', () => {
  const common = ['01-01', '01-29', '02-26', '03-26', '04-23', '05-21', '06-18', '07-16', '08-13', '09-10', '10-08', '11-05', '12-03'];
  const leap = ['01-01', '01-29', '02-26', '03-25', '04-22', '05-20', '06-18', '07-16', '08-13', '09-10', '10-08', '11-05', '12-03'];
  for (const y of [2026, 2028]) assert.deepEqual(segments(BY_ID.fixed, G(y, 1, 1), G(y + 1, 1, 1)).map((s) => iso(s.start).slice(5)), gregorianLeap(y) ? leap : common);
  assert.equal(main('fixed', G(2026, 12, 31)), 'Year Day, 2026');
  assert.equal(main('fixed', G(2028, 6, 17)), 'Leap Day, 2028');
  assert.equal(main('fixed', G(2028, 6, 18)), 'Sunday, 1 Sol 2028');
  assert.equal(main('fixed', G(2026, 12, 22)), 'Friday, 20 December 2026');
});

// --------------------------------------------------------------- Soviet
test('soviet: the two pages that survive, and the colors of 1930', () => {
  assert.match(main('soviet', G(1935, 10, 22)), /fourth day of the six-day week/); // Sixday.jpg
  assert.match(main('soviet', G(1937, 12, 12)), /sixth day of the six-day week/); // Revolution kalendar.jpg
  const colors = Array.from({ length: 365 }, (_, i) => BY_ID.soviet.fields(G(1930, 1, 1) + i).five).filter((c) => c !== null);
  assert.equal(colors.length, 360); // five holidays stand outside
  assert.ok(colors.every((c, i) => c === i % FIVE.length), 'seventy-two whole weeks');
  assert.equal(BY_ID.soviet.fields(G(1929, 10, 1)).five, 0);
});

// -------------------------------------------------------- ’Pataphysical
test('pataphysical: the examples of the College', () => {
  assert.equal(main('pataphysical', G(1873, 9, 8)), 'dimanche 1 Absolu 1 E.P.');
  assert.match(main('pataphysical', G(2000, 1, 1)), /^\w+ 4 Décervelage 127 E.P.$/);
  assert.equal(main('pataphysical', G(2012, 11, 10)), 'dimanche 8 As 140 E.P.');
  for (const [d, m, gm, gd, y] of [[29, 11, 7, 13, 2026], [29, 6, 2, 23, 2028], [1, 7, 2, 23, 2027], [1, 7, 2, 24, 2028], [27, 2, 11, 1, 2026]]) {
    const f = BY_ID.pataphysical.fields(G(y, gm, gd));
    assert.deepEqual([f.d, f.m], [d, m], `${y}-${gm}-${gd}`);
  }
  for (let j = G(2026, 9, 8); j < G(2027, 9, 8); j += 1) if (BY_ID.pataphysical.fields(j).d === 13) assert.match(main('pataphysical', j), /^vendredi/);
});

// --------------------------------------------- September, market, turtle
test('september has not ended', () => {
  assert.equal(main('september', G(1993, 9, 30)), 'September 30, 1993');
  assert.equal(main('september', G(1993, 10, 1)), 'September 31, 1993');
  assert.equal(main('september', G(2026, 12, 22)), 'September 12,166, 1993');
  assert.equal(main('september', G(1993, 8, 31)), '31 August 1993');
  assert.equal(segments(BY_ID.september, G(2026, 1, 1), G(2027, 1, 1)).length, 1);
  assert.equal(feastsBetween(BY_ID.september, G(2026, 1, 1), G(2030, 1, 1)).length, 2);
  assert.equal(step(BY_ID.september, G(2026, 12, 22), 'month', 1), G(2027, 1, 21));
});
test('eight-day week: the markets on the wall at Pompeii', () => {
  assert.equal(BY_ID.eightday.show(POMPEII).main.split(', ')[1], 'market day at Pompeii');
  assert.equal(iso(POMPEII - 3), '0060-02-04'); // 6 February, Julian: Cumae
  assert.equal(BY_ID.eightday.show(POMPEII + 1).main.split(', ')[1], '7 days to market at Pompeii');
  assert.equal(BY_ID.eightday.fields(julianToJdn(60, 1, 1)).letter, 0);
});
test('cherokee: the Moon counted round the shell', () => {
  assert.match(BY_ID.cherokee.show(G(2026, 12, 9)).sub[0], /scute 1 of/); // new Moon 00:52 UT
  assert.match(BY_ID.cherokee.show(G(2026, 12, 8)).sub[0], /run out of scutes/);
});

// ----------------------------------------------------------------- Mars
const M = load('mars');
test(`mars: ${M.landings.length} landings, arrivals, and losses`, () => {
  const wrong = [];
  for (const { event, utc: [y, m, d, h], darian, msd } of M.landings) {
    const sol = Math.floor(marsSolDate(G(y, m, d) - 0.5 + h / 24 + 65 / 86400));
    const f = darianFromSol(sol + 94129);
    const [dd, name, yy] = darian.split(' ');
    const got = ['Sagittarius', 'Dhanus', 'Capricornus', 'Makara', 'Aquarius', 'Kumbha', 'Pisces', 'Mina', 'Aries', 'Mesha', 'Taurus', 'Rishabha', 'Gemini', 'Mithuna', 'Cancer', 'Karka', 'Leo', 'Simha', 'Virgo', 'Kanya', 'Libra', 'Tula', 'Scorpius', 'Vrishika'][f.m - 1];
    if (sol !== msd || f.d !== +dd || got !== name || f.y !== +yy) wrong.push(`${event}: ${sol} ${f.d}.${f.m}.${f.y} (${got}), table ${msd} ${darian}`);
  }
  // Two rows of the table contradict themselves: ExoMars is given the sol date of another
  // row, and InSight a day of the month that its own sol count puts at 28.
  assert.deepEqual(wrong.map((w) => w.split(' ')[0]), ['ExoMars', 'InSight'], wrong.join('\n'));
});
test('mars: years before the first one have a minus sign, not a hyphen', () => {
  assert.equal(main('mars', G(-400, 4, 7)), 'Sol Jovis, 26 Tula −1069');
});
test('mars: the year begins within two days of the northern equinox, 1953 to 2028', () => {
  for (const [my, y, m, d] of M.years) {
    const f = BY_ID.mars.fields(G(y, m, d));
    const s = BY_ID.mars.seg(f.m === 24 ? G(y, m, d) + 6 : G(y, m, d));
    assert.deepEqual([s.m, s.y], [1, my + 183], `MY ${my}`);
    assert.ok(Math.abs(s.start - G(y, m, d)) <= 2, `MY ${my}: ${iso(s.start)}`);
    assert.ok(Math.abs(mod(marsSeason(G(y, m, d)) + 180, 360) - 180) < 1.2, `Ls at MY ${my}`);
  }
});
