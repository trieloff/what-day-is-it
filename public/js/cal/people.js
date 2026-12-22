// What people ask of a calendar: what day of the month is it, and when is my birthday?

import { BY_ID, segments } from './index.js';
import { mod } from './math.js';

/** The number of the day in its month, or null for a calendar that has none. */
export function dayOfMonth(id, jdn) {
  const f = BY_ID[id].fields(jdn);
  if (id === 'hindu') return f.lunar.d;
  if (['roman', 'iso', 'eightday', 'balinese', 'akan', 'aztec', 'maya', 'jd'].includes(id)) return null;
  return f.d ?? null;
}

/** Calendars whose birthday is not a day of the year but a turn of the wheel. */
const ROUNDS = { balinese: 210, maya: 260, aztec: 260 };
const NONE = new Set(['jd', 'september', 'eightday', 'akan', 'soviet']);

/** The first birthday on or after `now` for somebody born on `born`, in one calendar. */
export function nextBirthday(cal, born, now) {
  if (NONE.has(cal.id)) return null;
  const turn = ROUNDS[cal.id];
  if (turn) return now + mod(born - now, turn);
  const b = cal.seg(born);
  const n = born - b.start;
  const list = segments(cal, now - 40, now + (cal.id === 'mars' ? 760 : 430));
  const leapYear = (s) => list.some((x) => x.y === s.y && x.name === 'Adar II');
  const same = (s) => {
    if (cal.id === 'hebrew' && b.name.startsWith('Adar')) { // a leap year has two of them, and the second is the real one
      if (!s.name.startsWith('Adar')) return false;
      return !leapYear(s) || s.name === (b.name === 'Adar I' ? 'Adar I' : 'Adar II');
    }
    return s.m === b.m && !s.leap;
  };
  for (const s of list) {
    if (!same(s)) continue;
    const day = Math.min(s.end - 1, s.start + n);
    if (day >= now) return day;
  }
  // a week 53, or a month that only leap years have: the end of the year will do
  return null;
}
