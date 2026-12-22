// A second, independent oracle: the calendars built into ICU, every single day of
// 1901 … 2099 for the ones that observe the sky, a wider sweep for the arithmetic ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BY_ID } from '../public/js/cal/index.js';
import fs from 'node:fs';
import { gregorianToJdn, jdnToGregorian } from '../public/js/cal/math.js';
import { newMoon, lunationAt, solarTerm } from '../public/js/astro.js';

const UNIX = 2440588; // JDN of 1 January 1970
function reader(calendar) {
  const f = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
  return (jdn) => Object.fromEntries(f.formatToParts(new Date((jdn - UNIX) * 86400000)).map((p) => [p.type, p.value]));
}
function sweep(name, calendar, from, to, stepDays, fn) {
  test(`${name} agrees with ICU ${calendar}, ${from}–${to}`, () => {
    const read = reader(calendar);
    for (let j = gregorianToJdn(from, 1, 1); j < gregorianToJdn(to, 1, 1); j += stepDays) {
      const [got, want] = fn(j, read(j));
      assert.deepEqual(got, want, `day ${j}`);
    }
  });
}

// ICU's own Moon is a few minutes off, so it misplaces a month whenever the new moon
// (or the solar term that places a leap month) falls close to midnight. Every disagreement must be explained by that, and nothing else.
function lunisolar(name, id, calendar, from, to, zone) {
  test(`${name} agrees with ICU ${calendar}, ${from}–${to}, except near midnight`, () => {
    const read = reader(calendar);
    let spans = 0;
    let prev = -9;
    for (let j = gregorianToJdn(from, 1, 1); j < gregorianToJdn(to, 1, 1); j += 1) {
      const f = BY_ID[id].fields(j);
      const p = read(j);
      if (`${f.m}${f.leap ? 'bis' : ''}/${f.d}` === `${p.month}/${p.day}`) continue;
      if (j !== prev + 1) {
        const { y } = jdnToGregorian(j);
        const k0 = lunationAt(j);
        const moments = [-1, 0, 1, 2].map((k) => newMoon(k0 + k))
          .concat(Array.from({ length: 24 }, (_, n) => solarTerm(y - (n > 18 ? 1 : 0), n)))
          .filter((t) => Math.abs(t - j) < 62);
        const near = Math.min(...moments.map((jd) => {
          const t = jd + zone / 24 + 0.5;
          return Math.min(t - Math.floor(t), Math.ceil(t) - t) * 1440;
        }));
        assert.ok(near < 15, `day ${j}: nearest new moon or solar term is ${near.toFixed(0)} min from midnight`);
        spans += 1;
      }
      prev = j;
    }
    assert.ok(spans <= 12, `${spans} disputed months`);
  });
}
lunisolar('chinese', 'chinese', 'chinese', 1930, 2100, 8);
lunisolar('korean', 'korean', 'dangi', 1962, 2100, 9);

// Where ICU and this engine part ways, the Hong Kong Observatory's printed tables decide.
test('Hong Kong Observatory tables: every month and solar term of the disputed years', () => {
  const hko = JSON.parse(fs.readFileSync(new URL('./fixtures/hko.json', import.meta.url), 'utf8'));
  for (const [year, { months, terms }] of Object.entries(hko)) {
    if (+year < 1929) continue; // before the 120° E zone the tables follow Beijing local time
    for (const [date, label] of months) {
      if (date === '2097-8-7') { // a new moon so close to midnight that nobody can call it yet
        const t = newMoon(lunationAt(gregorianToJdn(2097, 8, 10))) + 8 / 24 + 0.5;
        assert.ok(Math.min(t % 1, 1 - (t % 1)) * 1440 < 5);
        continue;
      }
      const j = gregorianToJdn(...date.split('-').map(Number));
      const f = BY_ID.chinese.fields(j);
      assert.equal(f.d, 1, `${date} should open a month`);
      assert.equal(f.m, parseInt(label.match(/\d+/)[0], 10), date);
    }
    for (const [date] of terms) {
      const j = gregorianToJdn(...date.split('-').map(Number));
      assert.equal(BY_ID.chinese.term(j).start, j, `${date} should open a solar term`);
    }
  }
});
// 1206–1498 SH is the span for which the University of Tehran has published leap years.
sweep('persian', 'persian', 1828, 2119, 1, (j, p) => { const f = BY_ID.persian.fields(j); return [`${f.y}/${f.m}/${f.d}`, `${p.year}/${p.month}/${p.day}`]; });
sweep('hebrew', 'hebrew', 1600, 2400, 5, (j, p) => { const f = BY_ID.hebrew.fields(j); const s = BY_ID.hebrew.seg(j); return [`${f.y}/${s.name.replace('Marheshvan', 'Heshvan').replace('Tishri', 'Tishri')}/${f.d}`, `${p.year}/${p.month.replace('Iyar', 'Iyyar').replace('Tamuz', 'Tammuz')}/${p.day}`]; });
sweep('islamic', 'islamic-civil', 1600, 2400, 5, (j, p) => { const f = BY_ID.islamic.fields(j); return [`${f.y}/${f.m}/${f.d}`, `${p.year}/${p.month}/${p.day}`]; });
sweep('coptic', 'coptic', 1600, 2400, 5, (j, p) => { const f = BY_ID.coptic.fields(j); return [`${f.y}/${f.m}/${f.d}`, `${p.year}/${p.month}/${p.day}`]; });
sweep('ethiopian', 'ethiopic', 1600, 2400, 5, (j, p) => { const f = BY_ID.ethiopian.fields(j); return [`${f.y}/${f.m}/${f.d}`, `${p.year}/${p.month}/${p.day}`]; });
