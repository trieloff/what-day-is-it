// The sky, as far as calendars care about it.
//
// Precise answers (new moons, solstices, sunsets) come from Don Cross's
// astronomy-engine. Drawing needs hundreds of solar longitudes per frame, so it
// uses the short series from Meeus, good to about a hundredth of a degree.
//
// Every moment is a Julian date in Universal Time.

import {
  AstroTime, Observer, Body, DeltaT_EspenakMeeus,
  SunPosition, EclipticGeoMoon, MoonPhase, SearchMoonPhase, SearchSunLongitude,
  SearchRiseSet, HelioVector, RotateVector, Rotation_EQJ_ECT, Ecliptic, SiderealTime,
} from '../vendor/astronomy.js';
import { mod, memo } from './cal/math.js';

const J2000 = 2451545;
const DEG = Math.PI / 180;

export const SYNODIC_MONTH = 29.530588861;
export const TROPICAL_YEAR = 365.242189;
export const SIDEREAL_YEAR = 365.256363;

const at = (jd) => new AstroTime(jd - J2000);
const jdOf = (t) => t.ut + J2000;

// ---------------------------------------------------------------- precise

/** Apparent geocentric longitude of the Sun, true equinox of date, degrees. */
export const sunLongitude = (jd) => SunPosition(at(jd)).elon;

/** Elongation of the Moon from the Sun, 0 = new, 180 = full. */
export const moonPhase = (jd) => MoonPhase(at(jd));

/** Geocentric ecliptic longitude and latitude of the Moon, degrees. */
export function moonPosition(jd) {
  const m = EclipticGeoMoon(at(jd));
  return { lon: m.lon, lat: m.lat, dist: m.dist };
}

/** Mean new moon number k (Meeus), with the secular terms that matter in antiquity. */
function meanNewMoon(k) {
  const T = k / 1236.85;
  const tt = 2451550.09766 + SYNODIC_MONTH * k + (0.00015437 - 0.00000015 * T) * T * T;
  return tt - DeltaT_EspenakMeeus(tt - J2000) / 86400;
}

const phaseMoment = memo((key) => {
  // key = 4k + quarter
  const q = mod(key, 4);
  const guess = meanNewMoon((key - q) / 4) + (q * SYNODIC_MONTH) / 4;
  const t = SearchMoonPhase(q * 90, at(guess - 4), 12);
  return jdOf(t);
}, 20000);

/** Moment of new moon number k. */
export const newMoon = (k) => phaseMoment(4 * k);
export const fullMoon = (k) => phaseMoment(4 * k + 2);

/** Number of the last new moon at or before `jd`. */
export function lunationAt(jd) {
  let k = Math.floor((jd - 2451550.1) / SYNODIC_MONTH) + 1;
  while (newMoon(k) > jd) k -= 1;
  while (newMoon(k + 1) <= jd) k += 1;
  return k;
}
export const newMoonBefore = (jd) => newMoon(lunationAt(jd));
export const newMoonAfter = (jd) => newMoon(lunationAt(jd) + 1);

const termMoment = memo((key) => {
  // key = 24 * cycle + n: the n-th multiple of 15° in the tropical year that
  // begins near the March equinox of (astronomical) year `cycle`.
  const n = mod(key, 24);
  const year = (key - n) / 24;
  const guess = 2451623.8 + (year - 2000) * TROPICAL_YEAR + n * 15.2184;
  const lon = n * 15;
  // The mean guess can be days off in deep time: correct with the fast series.
  let g = guess;
  for (let i = 0; i < 3; i += 1) g += angleDiff(lon, sunLonFast(g)) * 1.0146;
  const t = SearchSunLongitude(lon, at(g - 3), 6);
  return jdOf(t);
}, 20000);

/** Moment the Sun reaches n × 15° in the year starting at the March equinox of `year`. */
export const solarTerm = (year, n) => termMoment(24 * year + n);

/** The four turning points of a Gregorian (astronomical) year. */
export const marchEquinox = (y) => solarTerm(y, 0);
export const juneSolstice = (y) => solarTerm(y, 6);
export const septemberEquinox = (y) => solarTerm(y, 12);
export const decemberSolstice = (y) => solarTerm(y, 18);

/** Sunset and moonset helpers for calendars that depend on seeing the crescent. */
export function sunsetAfter(jd, lat, lon, height = 0) {
  const t = SearchRiseSet(Body.Sun, new Observer(lat, lon, height), -1, at(jd), 2);
  return t ? jdOf(t) : null;
}
export function moonsetAfter(jd, lat, lon, height = 0) {
  const t = SearchRiseSet(Body.Moon, new Observer(lat, lon, height), -1, at(jd), 2);
  return t ? jdOf(t) : null;
}

/** Difference TT − UT in days. */
export const deltaT = (jd) => DeltaT_EspenakMeeus(jd - J2000) / 86400;

/** Equation of time in days (apparent − mean solar time). */
export function equationOfTime(jd) {
  const T = (jd + deltaT(jd) - J2000) / 36525;
  const L = mod(280.46645 + 36000.76983 * T + 0.0003032 * T * T, 360) * DEG;
  const M = mod(357.5291 + 35999.0503 * T - 0.0001559 * T * T, 360) * DEG;
  const e = 0.016708617 - 0.000042037 * T;
  const eps = (23.43929 - 0.0130042 * T) * DEG;
  const y = Math.tan(eps / 2) ** 2;
  return (
    (y * Math.sin(2 * L)
      - 2 * e * Math.sin(M)
      + 4 * e * y * Math.sin(M) * Math.cos(2 * L)
      - 0.5 * y * y * Math.sin(4 * L)
      - 1.25 * e * e * Math.sin(2 * M))
    / (2 * Math.PI)
  );
}

// ------------------------------------------------------------------ fast

/** Smallest signed difference a − b in degrees. */
export const angleDiff = (a, b) => mod(a - b + 180, 360) - 180;

/** Sun's apparent longitude from the short series, degrees. */
export function sunLonFast(jd) {
  const T = (jd + deltaT(jd) - J2000) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * DEG;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * M)
    + 0.000289 * Math.sin(3 * M);
  return mod(L0 + C - 0.00569, 360);
}

/** Heliocentric longitude of the Earth: where the hand points on every dial. */
export const earthLonFast = (jd) => mod(sunLonFast(jd) + 180, 360);

/** Accumulated precession in longitude since J2000, degrees (IAU 1976, short form). */
export function precession(jd) {
  const T = (jd - J2000) / 36525;
  return (5029.0966 * T + 1.11113 * T * T) / 3600;
}

export const PLANETS = [
  { id: 'mercury', name: 'Mercury', body: Body.Mercury, au: 0.387, days: 87.969 },
  { id: 'venus', name: 'Venus', body: Body.Venus, au: 0.723, days: 224.701 },
  { id: 'earth', name: 'Earth', body: Body.Earth, au: 1.0, days: 365.256 },
  { id: 'mars', name: 'Mars', body: Body.Mars, au: 1.524, days: 686.98 },
  { id: 'jupiter', name: 'Jupiter', body: Body.Jupiter, au: 5.203, days: 4332.59 },
  { id: 'saturn', name: 'Saturn', body: Body.Saturn, au: 9.537, days: 10759.22 },
];

/** Heliocentric ecliptic position of a planet, equinox of date: degrees and AU. */
export function planetPosition(planet, jd) {
  const t = at(jd);
  const v = RotateVector(Rotation_EQJ_ECT(t), HelioVector(planet.body, t));
  const r = Math.hypot(v.x, v.y, v.z);
  return {
    lon: mod(Math.atan2(v.y, v.x) / DEG, 360),
    lat: Math.asin(v.z / r) / DEG,
    r,
  };
}

/** Geocentric longitude of a planet, for zodiac signs and conjunctions. */
export function planetGeoLongitude(planet, jd) {
  const t = at(jd);
  const rot = Rotation_EQJ_ECT(t);
  const p = RotateVector(rot, HelioVector(planet.body, t));
  const e = RotateVector(rot, HelioVector(Body.Earth, t));
  return mod(Math.atan2(p.y - e.y, p.x - e.x) / DEG, 360);
}

/** Greenwich sidereal time in hours, for turning the Earth itself. */
export const siderealTime = (jd) => SiderealTime(at(jd));

export { Ecliptic };
