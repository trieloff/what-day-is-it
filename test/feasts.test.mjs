// Significant dates against the published ones, and the promises every calendar makes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER, BY_ID, feastsBetween, segments, step, yearStart, nextYearStart, nextFeast } from '../public/js/cal/index.js';
import { gregorianToJdn, jdnToGregorian, MIN_JDN, MAX_JDN } from '../public/js/cal/math.js';
import { adaduanan } from '../public/js/cal/counts.js';

const J = (s) => gregorianToJdn(...s.split('-').map(Number));
const known = [
  // calendar, feast, date, tolerance in days
  ['gregorian', 'Easter Sunday', '2027-03-28'],
  ['julian', 'Orthodox Easter', '2027-05-02'],
  ['julian', 'Orthodox Christmas', '2027-01-07'],
  ['coptic', 'Nayrouz', '2026-09-11'],
  ['coptic', 'Nativity', '2027-01-07'],
  ['coptic', 'Nativity', '2028-01-07'],
  ['ethiopian', 'Enkutatash', '2027-09-12'],
  ['ethiopian', 'Ṭəmqät', '2027-01-19'],
  ['ethiopian', 'Adwa', '1896-03-01'],
  ['french', '9 Thermidor', '1794-07-27'],
  ['french', '18 Brumaire', '1799-11-09'],
  ['french', 'Feast of the Supreme Being', '1794-06-08'],
  ['persian', 'Nowruz', '2026-03-21'],
  ['persian', 'Yalda', '2026-12-21'],
  ['bengali', 'Pohela Boishakh', '2027-04-14'],
  ['bengali', 'Victory Day, 1971', '1971-12-16'],
  ['bengali', 'Rabindra Jayanti', '2027-05-08'],
  ['icelandic', 'Sumardagurinn fyrsti', '2027-04-22'],
  ['icelandic', 'Bóndadagur', '2027-01-22'],
  ['icelandic', 'Konudagur', '2027-02-21'],
  ['icelandic', 'Fyrsti vetrardagur', '2026-10-24'],
  ['iso', 'Week 53', '2026-12-28'],
  ['islamic', 'Islamic New Year', '2026-06-17', 1],
  ['islamic', 'Ramadan begins', '2027-02-08', 1],
  ['islamic', 'ʿId al-Fitr', '2027-03-10', 1],
  ['hebrew', 'Rosh Hashanah', '2026-09-12'],
  ['hebrew', 'Hanukkah', '2026-12-05'],
  ['hebrew', 'Purim', '2027-03-23'],
  ['hebrew', 'Passover', '2027-04-22'],
  ['hebrew', 'Shavuot', '2027-06-11'],
  ['chinese', 'Spring Festival', '2026-02-17'],
  ['chinese', 'Spring Festival', '2027-02-06'],
  ['chinese', 'Dragon Boat Festival', '2026-06-19'],
  ['chinese', 'Mid-Autumn', '2026-09-25'],
  ['chinese', 'Qīngmíng', '2026-04-05'],
  ['korean', 'Seollal', '2027-02-07'],
  ['korean', 'Chuseok', '2026-09-25'],
  ['korean', 'Hansik', '2026-04-06', 1],
  ['japanese', 'Setsubun', '2027-02-03'],
  ['tibetan', 'Losar', '2026-02-18'],
  ['tibetan', 'Losar', '2027-02-07'],
  ['tibetan', 'Saga Dawa Düchen', '2026-05-31'],
  ['hindu', 'Ugādi · Guḍī Pāḍvā', '2026-03-19', 1],
  ['hindu', 'Ugādi · Guḍī Pāḍvā', '2027-04-07', 1],
  ['hindu', 'Dīpāvalī', '2026-11-08'],
  ['hindu', 'Kṛṣṇa Janmāṣṭamī', '2026-09-04', 1],
  ['hindu', 'Gaṇeśa Caturthī', '2026-09-14', 1],
  ['hindu', 'Mahā Śivarātri', '2027-03-06', 1],
  ['hindu', 'Holikā Dahana', '2026-03-03', 1],
  ['hindu', 'Makara Saṅkrānti', '2027-01-14', 1],
  ['balinese', 'Galungan', '2026-06-17'],
  ['balinese', 'Kuningan', '2026-06-27'],
  ['maya', 'Uayeb', '2027-03-25'],
];
test('published feast days', () => {
  const wrong = [];
  for (const [id, name, date, tol = 0] of known) {
    assert.ok(BY_ID[id].feasts.some((f) => f.name === name), `${id} has no feast «${name}»`);
    const want = J(date);
    const got = feastsBetween(BY_ID[id], want - 190, want + 190).filter((f) => f.name === name).map((f) => f.day);
    const best = got.sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
    if (best === undefined || Math.abs(best - want) > tol) { const g = best && jdnToGregorian(best); wrong.push(`${id} ${name}: want ${date}, got ${g ? `${g.y}-${g.m}-${g.d}` : 'nothing'}`); }
  }
  assert.deepEqual(wrong, []);
});
test('Akwasidae of 1978, as recorded in Kwahu', () => {
  for (const d of ['1978-01-08', '1978-02-19']) assert.equal(adaduanan(J(d)), 27);
});
test('leap months of record: 1987, 2020, 2023, 2025, 2033', () => {
  const leaps = (y) => segments(BY_ID.chinese, J(`${y}-02-20`), J(`${y + 1}-02-10`)).filter((s) => s.leap).map((s) => s.m);
  assert.deepEqual([1987, 2020, 2023, 2025, 2033].map(leaps), [[6], [4], [2], [6], [11]]);
});

for (const cal of ORDER) {
  test(`${cal.id}: months join up, steps land, feasts stay inside`, () => {
    for (const j of [MIN_JDN + 400, 584283, 1448700, 1721425, 2299161, 2461397, 2488000, MAX_JDN - 400]) {
      let s = cal.seg(j);
      assert.ok(s.start <= j && j < s.end, 'segment contains its day');
      for (let i = 0; i < 30; i += 1) {
        const n = cal.seg(s.end);
        if (cal.id === 'september' && n === s) break; // the month without end
        assert.equal(n.start, s.end, `gap after ${s.start}`);
        assert.equal(cal.seg(n.start - 1).start, s.start);
        assert.ok(typeof n.name === 'string' && n.name.length > 0);
        s = n;
      }
      for (const f of feastsBetween(cal, j, j + 380)) assert.ok(f.day >= j && f.day < j + 380 && f.name && f.note);
      const shown = cal.show(j);
      assert.ok(shown.main && !/undefined|NaN/.test([shown.main, ...(shown.sub || []), shown.native || ''].join(' ')), shown.main);
      for (const unit of ['day', 'month', 'year']) {
        const f = step(cal, j, unit, 1);
        const b = step(cal, j, unit, -1);
        assert.ok(f > j && b < j, `${unit} ${b} ${j} ${f}`);
        const far = { jd: 1000, mars: 700 }[cal.id] || 390; // a «year» of a thousand days, and one of 687
        assert.ok(f - j <= far && j - b <= far, `${unit} step too long`);
      }
      const endless = cal.seg(j).end > MAX_JDN; // September 1993 has no next year either
      if (yearStart(cal, j) !== null && !endless) assert.ok(nextYearStart(cal, j) > j && yearStart(cal, j) <= j);
    }
    assert.ok(nextFeast(cal, 2461397).day > 2461397);
    assert.ok(nextFeast(cal, 2461397, -1).day < 2461397);
  });
}
