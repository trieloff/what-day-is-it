// Calendars that consult the sky, against the same oracle. Two ephemerides can
// disagree by minutes about antiquity, so a new moon near midnight may land on
// either side. Such cases must be old, few, and off by exactly one day.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BY_ID } from '../public/js/cal/index.js';

const load = (f) => fs.readFileSync(new URL(`./fixtures/${f}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const astro = load('astro');
const hinduRows = load('hindu');
const RD = 1721425;
const ANTIQUITY = -182620; // 1 January 501 BC

function compare(name, rows, fn, allowed, before = ANTIQUITY) {
  test(`${name}: 404 days, at most ${allowed} old one-day differences`, () => {
    const off = [];
    for (const r of rows) {
      const [got, want] = fn(r, r.rd + RD);
      if (JSON.stringify(got) === JSON.stringify(want)) continue;
      assert.ok(r.rd < before, `day ${r.rd + RD}: ${JSON.stringify(got)} vs ${JSON.stringify(want)}`);
      assert.deepEqual(got.slice(0, -1), want.slice(0, -1), `day ${r.rd + RD}`);
      assert.equal(Math.abs(got.at(-1) - want.at(-1)), 1);
      off.push(r.rd);
    }
    assert.ok(off.length <= allowed, `${off.length} differences`);
  });
}
compare('chinese', astro, (r, j) => { const f = BY_ID.chinese.fields(j); return [[f.cycle, f.y, f.m, f.leap, f.d], r.chinese]; }, 9);
compare('babylonian', astro, (r, j) => { const f = BY_ID.babylonian.fields(j); return [[f.y, f.m, f.leap, f.d], r.babylonian]; }, 5);
compare('french', astro, (r, j) => { const f = BY_ID.french.fields(j); return [[f.y, f.m, f.d], r.french]; }, 1);
compare('hindu solar', hinduRows, (r, j) => { const f = BY_ID.hindu.fields(j).solar; return [[f.y, f.m, f.d], r.hsolar]; }, 0);
compare('hindu lunar', hinduRows, (r, j) => { const f = BY_ID.hindu.fields(j).lunar; return [[f.y, f.m, f.leap, f.leapDay, f.d], [...r.hlunar.slice(0, 3), r.hlunar[4], r.hlunar[3]]]; }, 0);
compare('hindu extras', hinduRows, (r, j) => { const f = BY_ID.hindu.fields(j); return [[f.station, f.yoga, f.jovian, f.ahargana], [r.station, r.yoga, r.jovian, r.ahargana]]; }, 0);
// The book takes true noon in Tehran; Iran takes noon at 52.5° E. They part ways
// when the equinox falls between the two, as in 2091. ICU (see icu.test.mjs) sides with Iran.
compare('persian', astro, (r, j) => { const f = BY_ID.persian.fields(j); return [[f.y > 0 ? f.y : f.y - 1, f.m, f.d], r.persian]; }, 4, Infinity);
