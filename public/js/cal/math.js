// Day arithmetic shared by every calendar.
//
// The common currency is the Julian day number (JDN): an integer that names one
// civil day, midnight to midnight UTC. Everything else is a way of writing it.
// Years are astronomical (0 = 1 BC, -1 = 2 BC) until the moment they are printed.

export const mod = (a, n) => ((a % n) + n) % n;
export const amod = (a, n) => mod(a - 1, n) + 1;
export const div = (a, n) => Math.floor(a / n);

/** The navigable range: JDN 0 (24 November 4714 BC) to 3 000 000 (15 August 3501). */
export const MIN_JDN = 0;
export const MAX_JDN = 3000000;
export const clampJdn = (n) => Math.min(MAX_JDN, Math.max(MIN_JDN, n));

/** Rata die, the day count used by Reingold and Dershowitz (1 = 1 January AD 1). */
export const RD0 = 1721425;

/** Monday = 0 … Sunday = 6. */
export const weekday = (jdn) => mod(jdn, 7);

export function gregorianToJdn(y, m, d) {
  const a = div(14 - m, 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + div(153 * mm + 2, 5) + 365 * yy + div(yy, 4) - div(yy, 100) + div(yy, 400) - 32045;
}

export function jdnToGregorian(jdn) {
  const a = jdn + 32044;
  const b = div(4 * a + 3, 146097);
  const c = a - div(146097 * b, 4);
  const d = div(4 * c + 3, 1461);
  const e = c - div(1461 * d, 4);
  const m = div(5 * e + 2, 153);
  return {
    y: 100 * b + d - 4800 + div(m, 10),
    m: m + 3 - 12 * div(m, 10),
    d: e - div(153 * m + 2, 5) + 1,
  };
}

export const gregorianLeap = (y) => mod(y, 4) === 0 && (mod(y, 100) !== 0 || mod(y, 400) === 0);

export function julianToJdn(y, m, d) {
  const a = div(14 - m, 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + div(153 * mm + 2, 5) + 365 * yy + div(yy, 4) - 32083;
}

export function jdnToJulian(jdn) {
  const c = jdn + 32082;
  const d = div(4 * c + 3, 1461);
  const e = c - div(1461 * d, 4);
  const m = div(5 * e + 2, 153);
  return {
    y: d - 4800 + div(m, 10),
    m: m + 3 - 12 * div(m, 10),
    d: e - div(153 * m + 2, 5) + 1,
  };
}

export const julianLeap = (y) => mod(y, 4) === 0;

/** Astronomical year → "AD 2026" or "46 BC". */
export const adbc = (y) => (y > 0 ? `AD ${y}` : `${1 - y} BC`);
/** Astronomical year → "2026 CE" or "46 BCE". */
export const cebce = (y) => (y > 0 ? `${y} CE` : `${1 - y} BCE`);

/** Memoise a function of one number. Bounded, so a long scrub cannot eat memory. */
export function memo(fn, limit = 4000) {
  const cache = new Map();
  return (k) => {
    let v = cache.get(k);
    if (v === undefined) {
      v = fn(k);
      if (cache.size >= limit) cache.clear();
      cache.set(k, v);
    }
    return v;
  };
}

/**
 * Given `keyOf(jdn)` (constant inside a month), find the first day of the month
 * that contains `jdn`. `hint` is how far back the start should be.
 */
export function walkBack(jdn, hint, keyOf) {
  const key = keyOf(jdn);
  let s = jdn - hint;
  while (keyOf(s) !== key) s += 1;
  while (keyOf(s - 1) === key) s -= 1;
  return s;
}
