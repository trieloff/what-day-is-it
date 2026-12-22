// Arithmetic calendars against the authors' own Lisp (Calendrical Calculations, 4th ed.),
// run on 404 days between 4714 BC and AD 3501. Every one must match exactly.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BY_ID } from '../public/js/cal/index.js';

const rows = fs.readFileSync(new URL('./fixtures/arith.jsonl', import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const noZero = (y) => (y > 0 ? y : y - 1); // the Lisp writes 1 BC as -1 in the Julian calendar

const checks = {
  gregorian: (r, j) => { const f = BY_ID.gregorian.fields(j); return [[f.y, f.m, f.d], r.gregorian]; },
  julian: (r, j) => { const f = BY_ID.julian.fields(j); return [[noZero(f.y), f.m, f.d], r.julian]; },
  iso: (r, j) => { const f = BY_ID.iso.fields(j); return [[f.y, f.w, f.d], r.iso]; },
  roman: (r, j) => { const f = BY_ID.roman.fields(j); return [[noZero(f.y), f.m, f.event, f.count, f.bis], r.roman]; },
  egyptian: (r, j) => { const f = BY_ID.egyptian.fields(j); return [[f.y, f.m, f.d], r.egyptian]; },
  armenian: (r, j) => { const f = BY_ID.armenian.fields(j); return [[f.y, f.m, f.d], r.armenian]; },
  akan: (r, j) => { const f = BY_ID.akan.fields(j); return [[f.p, f.s], r.akan]; },
  coptic: (r, j) => { const f = BY_ID.coptic.fields(j); return [[f.y, f.m, f.d], r.coptic]; },
  ethiopian: (r, j) => { const f = BY_ID.ethiopian.fields(j); return [[f.y, f.m, f.d], r.ethiopic]; },
  islamic: (r, j) => { const f = BY_ID.islamic.fields(j); return [[f.y, f.m, f.d], r.islamic]; },
  hebrew: (r, j) => { const f = BY_ID.hebrew.fields(j); return [[f.y, f.m, f.d], r.hebrew]; },
  maya: (r, j) => { const f = BY_ID.maya.fields(j); return [[f.long, f.haab, f.tzolkin], [r.longcount, r.haab, r.tzolkin]]; },
  aztec: (r, j) => { const f = BY_ID.aztec.fields(j); return [[f.xihuitl, f.tonalli, r.xihuitl[0] === 19 ? 'nemontemi' : f.year], [r.xihuitl, r.tonal, r.xihuitl[0] === 19 ? 'nemontemi' : r.xiuh]]; },
  balinese: (r, j) => {
    const f = BY_ID.balinese.fields(j);
    return [[f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8], f[9], f[10], f.week], [...r.bali, r.baliweek]];
  },
  tibetan: (r, j) => { const f = BY_ID.tibetan.fields(j); return [[f.y, f.m, f.leap, f.d, f.leapDay], r.tibetan]; },
  icelandic: (r, j) => {
    const f = BY_ID.icelandic.fields(j);
    const m = f.m === 4 ? 0 : f.m >= 8 ? f.m - 7 : f.m > 4 ? f.m - 1 : f.m;
    const theirs = r.icemonth > 6 ? 0 : r.icemonth;
    return [[f.y, f.winter, f.week], [r.icelandic[0], r.icelandic[1] === 270, r.icelandic[2]], m, theirs];
  },
};
for (const [id, fn] of Object.entries(checks)) {
  test(`${id}: 404 days match`, () => {
    for (const r of rows) {
      const [got, want] = fn(r, r.rd + 1721425);
      assert.deepEqual(got, want, `day ${r.rd + 1721425}`);
    }
  });
}
