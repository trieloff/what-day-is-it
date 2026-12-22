// The registry of all thirty-eight calendars, and the generic questions one can
// ask any of them: which months surround this day, what is celebrated next.

import {
  gregorian, commonEra, iso, julian, roman, julianDay, coptic, ethiopian, egyptian, armenian,
  french, persian, bengaliCal, icelandic,
} from './solar.js';
import { islamic, hebrew, babylonian } from './lunar.js';
import { attic, macedonian } from './greek.js';
import { chinese, japanese, korean } from './eastasian.js';
import { hindu, tamil, tibetan, mongolian, balinese } from './indic.js';
import { maya, aztec, akan } from './counts.js';
import { swedish, fixed, soviet, pataphysical, cherokee, september, eightday, mars } from './odd.js';

/** Inner to outer on the dial. Relatives sit next to each other, so that shared
 *  month boundaries line up and kinship can be seen. */
export const ORDER = [
  egyptian, armenian, coptic, ethiopian, french, persian, bengaliCal, tamil,
  roman, julian, swedish, gregorian, commonEra, cherokee, fixed, pataphysical, soviet, iso, icelandic,
  islamic, attic, macedonian, babylonian, hebrew, hindu, tibetan, mongolian, chinese, korean, japanese,
  eightday, balinese, akan, aztec, maya, julianDay, september, mars,
];
export const BY_ID = Object.fromEntries(ORDER.map((c) => [c.id, c]));
/** Alphabetical, the way the list is read. */
const sortKey = (c) => c.name.replace(/^\W+/, '');
export const ALPHABETICAL = [...ORDER].sort((a, b) => sortKey(a).localeCompare(sortKey(b), 'en'));

/** All segments of a calendar that touch the open interval (from, to), in order. */
export function segments(cal, from, to) {
  const out = [];
  let s = cal.seg(Math.floor(from));
  while (s.start < to) {
    out.push(s);
    const next = cal.seg(s.end);
    if (next === s) break; // a month without end
    s = next;
  }
  return out;
}

/** Feasts of one calendar in [from, to), sorted by day. */
export function feastsBetween(cal, from, to) {
  const out = [];
  for (const s of segments(cal, from, to)) {
    for (const f of cal.feasts) {
      const day = f.at(s);
      if (day !== null && day !== undefined && day >= from && day < to) out.push({ day, cal, name: f.name, note: f.note, rank: f.rank });
    }
  }
  if (cal.between) for (const f of cal.between(from, to)) out.push({ ...f, cal });
  return out.sort((a, b) => a.day - b.day || a.rank - b.rank);
}

/** The next (dir = 1) or previous (dir = −1) feast strictly after or before a day. */
export function nextFeast(cal, jdn, dir = 1, maxRank = 3) {
  for (let i = 0; i < 80; i += 1) {
    const a = dir > 0 ? jdn + 1 + i * 400 : jdn - (i + 1) * 400;
    const list = feastsBetween(cal, a, a + 400).filter((f) => f.rank <= maxRank);
    if (list.length) return dir > 0 ? list[0] : list[list.length - 1];
  }
  return null;
}

/** First day of the calendar's year containing `jdn` (null where there are no years). */
export function yearStart(cal, jdn) {
  let s = cal.seg(jdn);
  for (let i = 0; i < 60; i += 1) {
    if (s.first) return s.start;
    s = cal.seg(s.start - 1);
  }
  return null;
}
/** First day of the following year. */
export function nextYearStart(cal, jdn) {
  let s = cal.seg(cal.seg(jdn).end);
  for (let i = 0; i < 60; i += 1) {
    if (s.first) return s.start;
    s = cal.seg(s.end);
  }
  return null;
}
/** Step by one unit of the calendar itself: its month, or its year. */
export function step(cal, jdn, unit, dir) {
  if (unit === 'day') return jdn + dir;
  const s = cal.seg(jdn);
  if (s.end - s.start > 1000) return jdn + (unit === 'month' ? 30 : 365) * dir; // inside a month without end
  if (unit === 'month') {
    const t = dir > 0 ? cal.seg(s.end) : cal.seg(s.start - 1);
    return Math.min(t.end - 1, t.start + (jdn - s.start));
  }
  const here = yearStart(cal, jdn);
  if (here === null) return jdn + dir * (s.end - s.start) * 9;
  const there = dir > 0 ? nextYearStart(cal, jdn) : yearStart(cal, here - 1);
  // Land on the same month and day of the neighbouring year; if that year has no
  // such month (a leap month, a week 53), take its nearest relative or its last one.
  let t = cal.seg(there);
  let twin = null;
  for (let i = 0; i < 60; i += 1) {
    if (t.m === s.m && !!t.leap === !!s.leap) { twin = t; break; }
    if (t.m === s.m && !twin) twin = t;
    const n = cal.seg(t.end);
    if (n.first) break;
    t = n;
  }
  const to = twin || t;
  return Math.min(to.end - 1, to.start + (jdn - s.start));
}
